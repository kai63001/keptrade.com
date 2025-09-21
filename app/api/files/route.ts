import { NextRequest, NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { files as filesTable } from '@/lib/db/schema';
import { eq, and, inArray, desc } from 'drizzle-orm';
import { deleteTradeFiles } from '@/lib/storage/trade-files';

// GET - List user's files
export async function GET(request: NextRequest) {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const url = new URL(request.url);
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '50'), 100);
    const offset = Math.max(parseInt(url.searchParams.get('offset') || '0'), 0);
    const tradeId = url.searchParams.get('tradeId');

    const whereCondition = tradeId 
      ? and(
          eq(filesTable.userId, clerkUser.id),
          eq(filesTable.tradeId, tradeId)
        )
      : eq(filesTable.userId, clerkUser.id);

    const userFiles = await db.query.files.findMany({
      where: whereCondition,
      orderBy: [desc(filesTable.createdAt)],
      limit,
      offset,
      columns: {
        id: true,
        fileName: true,
        originalName: true,
        fileSize: true,
        fileType: true,
        tradeId: true,
        createdAt: true,
      },
    });

    // Get total count for pagination
    const totalFiles = await db.query.files.findMany({
      where: whereCondition,
      columns: { id: true },
    });

    return NextResponse.json({
      files: userFiles,
      pagination: {
        total: totalFiles.length,
        limit,
        offset,
        hasMore: totalFiles.length > offset + limit,
      },
    });

  } catch (error) {
    console.error('Error fetching files:', error);
    return NextResponse.json(
      { error: 'Failed to fetch files' },
      { status: 500 }
    );
  }
}

// DELETE - Delete files
export async function DELETE(request: NextRequest) {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await request.json();
    const { fileIds } = body;

    if (!Array.isArray(fileIds) || fileIds.length === 0) {
      return NextResponse.json({ error: 'File IDs are required' }, { status: 400 });
    }

    // Verify all files belong to the authenticated user
    const userFiles = await db.query.files.findMany({
      where: and(
        inArray(filesTable.id, fileIds),
        eq(filesTable.userId, clerkUser.id)
      ),
      columns: {
        id: true,
        fileName: true,
        fileSize: true,
      },
    });

    if (userFiles.length === 0) {
      return NextResponse.json({ error: 'No files found or access denied' }, { status: 404 });
    }

    // Use the existing deleteTradeFiles function which handles:
    // - Database file deletion
    // - Cloudflare R2 removal
    // - Storage usage decrease in user table
    await deleteTradeFiles(userFiles.map(file => file.id));

    console.log('Files deleted:', {
      userId: clerkUser.id,
      fileIds: userFiles.map(file => file.id),
      totalFiles: userFiles.length,
      totalSize: userFiles.reduce((sum, file) => sum + Number(file.fileSize || 0), 0),
    });

    return NextResponse.json({
      success: true,
      message: `${userFiles.length} file(s) deleted successfully`,
      deletedFiles: userFiles.length,
    });

  } catch (error) {
    console.error('Error deleting files:', error);
    return NextResponse.json(
      { error: 'Failed to delete files' },
      { status: 500 }
    );
  }
}