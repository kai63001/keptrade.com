import { randomUUID } from 'crypto';
import { inArray, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { files as filesTable, storageUsage, users } from '@/lib/db/schema';
import type { File as DbStoredFile } from '@/lib/db/schema';
import { deleteObjectFromR2, isR2Configured, uploadBufferToR2 } from './r2-client';
import { optimizeScreenshotImage } from './image-processor';
import { validateImageFiles } from '@/lib/utils/image-validation';

interface UploadScreenshotsOptions {
  userId: string;
  tradeId: string;
  files: File[];
}

export async function uploadTradeScreenshots({
  userId,
  tradeId,
  files,
}: UploadScreenshotsOptions) {
  if (files.length === 0) {
    return [];
  }

  if (!isR2Configured()) {
    throw new Error('Cloudflare R2 environment variables are not configured');
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: {
      id: true,
      storageUsed: true,
      storageLimit: true,
    },
  });

  if (!user) {
    throw new Error('User not found');
  }

  const planLimit = Number(user.storageLimit ?? 0);
  let currentUsage = Number(user.storageUsed ?? 0);

  if (planLimit === 0) {
    throw new Error('Your current plan does not support file uploads. Upgrade to STARTER (500MB) or PRO (2GB) to upload trade screenshots and documents.');
  }

  // Validate all files as a failsafe measure
  const validation = await validateImageFiles(files);
  if (!validation.isValid) {
    throw new Error(`Invalid image files: ${validation.errors.join(', ')}`);
  }

  const uploadedRecords: DbStoredFile[] = [];
  const insertedFileIds: string[] = [];

  try {
    for (const [index, file] of validation.validFiles.entries()) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const optimized = await optimizeScreenshotImage(buffer);

      if (planLimit > 0 && currentUsage + optimized.optimizedSize > planLimit) {
        const availableSpace = planLimit - currentUsage;
        const upgradeSuggestion = planLimit >= 524288000 // 500MB
          ? 'Upgrade to PRO for 2GB storage (4x more than STARTER)'
          : 'Upgrade to STARTER (500MB) or PRO (2GB) for more storage';
        throw new Error(`You need ${optimized.optimizedSize} bytes but only have ${availableSpace} bytes available. ${upgradeSuggestion}`);
      }

      const key = `users/${userId}/trades/${tradeId}/${Date.now()}-${index}-${randomUUID()}.${optimized.extension}`;
      const { url } = await uploadBufferToR2({
        key,
        buffer: optimized.buffer,
        contentType: optimized.contentType,
      });

      const [record] = await db.insert(filesTable).values({
        userId,
        tradeId,
        fileName: key,
        originalName: file.name,
        fileType: 'SCREENSHOT',
        mimeType: optimized.contentType,
        fileSize: optimized.optimizedSize,
        fileUrl: url,
        description: null,
        createdAt: new Date(),
      }).returning();

      await db.insert(storageUsage).values({
        userId,
        fileId: record.id,
        sizeBytes: optimized.optimizedSize,
        createdAt: new Date(),
      });

      insertedFileIds.push(record.id);
      currentUsage += optimized.optimizedSize;
      uploadedRecords.push(record);
    }
  } catch (error) {
    if (insertedFileIds.length > 0) {
      await deleteTradeFiles(insertedFileIds);
    }
    throw error;
  }

  const existingUsage = Number(user.storageUsed ?? 0);

  if (currentUsage !== existingUsage) {
    await db.update(users)
      .set({
        storageUsed: currentUsage,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  return uploadedRecords;
}

export async function deleteTradeFiles(fileIds: string[]) {
  if (fileIds.length === 0) {
    return;
  }

  const records = await db.query.files.findMany({
    where: inArray(filesTable.id, fileIds),
    columns: {
      id: true,
      userId: true,
      fileName: true,
      fileSize: true,
    },
  });

  if (records.length === 0) {
    return;
  }

  if (isR2Configured()) {
    await Promise.all(records.map(async (record) => {
      if (!record.fileName) return;
      try {
        await deleteObjectFromR2(record.fileName);
      } catch (error) {
        console.error('Failed to delete file from R2:', {
          fileId: record.id,
          key: record.fileName,
          error,
        });
      }
    }));
  }

  const groupedByUser = new Map<string, number>();
  records.forEach((record) => {
    const size = Number(record.fileSize ?? 0);
    const previous = groupedByUser.get(record.userId) ?? 0;
    groupedByUser.set(record.userId, previous + size);
  });

  await db.delete(storageUsage)
    .where(inArray(storageUsage.fileId, fileIds));

  await db.delete(filesTable)
    .where(inArray(filesTable.id, fileIds));

  for (const [userId, freedBytes] of groupedByUser) {
    if (freedBytes <= 0) continue;

    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
      columns: {
        storageUsed: true,
      },
    });

    if (!user) continue;

    const updatedUsage = Math.max(0, Number(user.storageUsed ?? 0) - freedBytes);

    await db.update(users)
      .set({
        storageUsed: updatedUsage,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }
}
