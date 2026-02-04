import { NextRequest, NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { files as filesTable } from '@/lib/db/schema';
import { eq, and, inArray, desc, count } from 'drizzle-orm';
import { deleteTradeFiles } from '@/lib/storage/trade-files';
import { checkRateLimit } from '@/lib/utils/rate-limit';

/**
 * List files belonging to the authenticated user with pagination and optional trade filtering.
 *
 * @param request - Incoming request whose query parameters may include `limit` (max 100, default 50), `offset` (default 0), and optional `tradeId` to filter files by trade.
 * @returns A JSON HTTP response containing:
 * - `files`: an array of file records (id, fileName, originalName, fileSize, fileType, tradeId, createdAt)
 * - `pagination`: an object with `total`, `limit`, `offset`, and `hasMore` (true if more results exist)
 * Returns a 401 JSON response when the user is not authenticated and a 500 JSON response on server errors.
 */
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

    const [{ total }] = await db
      .select({ total: count() })
      .from(filesTable)
      .where(whereCondition);

    return NextResponse.json({
      files: userFiles,
      pagination: {
        total,
        limit,
        offset,
        hasMore: total > offset + limit,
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

/**
 * Handle DELETE requests to remove authenticated user's files.
 *
 * Verifies the requester is authenticated, enforces a per-user rate limit for file deletions,
 * validates the provided file ID list, confirms ownership of each file, and deletes them.
 * Deletion includes removing database records, deleting objects from cloud storage, and
 * decrementing the user's storage usage.
 *
 * @param request - The incoming Next.js request containing a JSON body with `fileIds: string[]`
 * @returns A JSON response: on success, contains `success`, `message`, and `deletedFiles` (number);
 *          on error, contains an `error` message and an appropriate HTTP status code.
 */
export async function DELETE(request: NextRequest) {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const RATE_LIMIT_WINDOW = 60_000;
    const RATE_LIMIT_MAX = 20;
    if (!checkRateLimit(clerkUser.id, 'files:delete', RATE_LIMIT_MAX, RATE_LIMIT_WINDOW)) {
      return NextResponse.json({
        error: 'Too many delete requests. Please wait and try again.',
      }, { status: 429 });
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