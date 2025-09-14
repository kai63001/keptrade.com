import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { playbooks } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const playbookId = params.id;

    const playbook = await db.query.playbooks.findFirst({
      where: and(
        eq(playbooks.id, playbookId),
        eq(playbooks.userId, userId)
      ),
    });

    if (!playbook) {
      return NextResponse.json({ error: 'Playbook not found' }, { status: 404 });
    }

    return NextResponse.json({
      playbook,
    });
  } catch (error) {
    console.error('Error fetching playbook:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const playbookId = params.id;

    // Check if playbook exists and belongs to user
    const existingPlaybook = await db.query.playbooks.findFirst({
      where: and(
        eq(playbooks.id, playbookId),
        eq(playbooks.userId, userId)
      ),
    });

    if (!existingPlaybook) {
      return NextResponse.json({ error: 'Playbook not found' }, { status: 404 });
    }

    const body = await request.json();
    const { 
      name, 
      description, 
      setup, 
      entryRules, 
      exitRules, 
      riskManagement, 
      notes, 
      isActive 
    } = body;

    // Validate required fields
    if (!name || !name.trim()) {
      return NextResponse.json({ 
        error: 'Playbook name is required' 
      }, { status: 400 });
    }

    if (name.trim().length > 100) {
      return NextResponse.json({ 
        error: 'Playbook name must be 100 characters or less' 
      }, { status: 400 });
    }

    // Check if playbook name already exists for this user (excluding current playbook)
    const duplicatePlaybook = await db.query.playbooks.findFirst({
      where: and(
        eq(playbooks.userId, userId),
        eq(playbooks.name, name.trim())
      ),
    });

    if (duplicatePlaybook && duplicatePlaybook.id !== playbookId) {
      return NextResponse.json({ 
        error: 'A playbook with this name already exists' 
      }, { status: 400 });
    }

    // Update playbook
    const [updatedPlaybook] = await db.update(playbooks)
      .set({
        name: name.trim(),
        description: description?.trim() || null,
        setup: setup?.trim() || null,
        entryRules: entryRules?.trim() || null,
        exitRules: exitRules?.trim() || null,
        riskManagement: riskManagement?.trim() || null,
        notes: notes?.trim() || null,
        isActive: isActive ?? true,
        updatedAt: new Date(),
      })
      .where(eq(playbooks.id, playbookId))
      .returning();

    return NextResponse.json({
      success: true,
      playbook: updatedPlaybook,
    });
  } catch (error) {
    console.error('Error updating playbook:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const playbookId = params.id;

    // Check if playbook exists and belongs to user
    const existingPlaybook = await db.query.playbooks.findFirst({
      where: and(
        eq(playbooks.id, playbookId),
        eq(playbooks.userId, userId)
      ),
    });

    if (!existingPlaybook) {
      return NextResponse.json({ error: 'Playbook not found' }, { status: 404 });
    }

    // Delete playbook
    await db.delete(playbooks).where(eq(playbooks.id, playbookId));

    return NextResponse.json({
      success: true,
      message: 'Playbook deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting playbook:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}