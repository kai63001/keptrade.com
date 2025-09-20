'use server';

import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users, portfolios } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function ensureUserExists() {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      throw new Error('Not authenticated');
    }

    // Check if user exists
    const existingUser = await db.query.users.findFirst({
      where: eq(users.id, clerkUser.id),
    });

    if (existingUser) {
      return { success: true, isNew: false, user: existingUser };
    }

    // Create new user
    const primaryEmail = clerkUser.emailAddresses.find(
      email => email.id === clerkUser.primaryEmailAddressId
    );

    if (!primaryEmail) {
      throw new Error('No primary email found');
    }

    const newUser = await db.transaction(async (tx) => {
      // Insert user
      const [user] = await tx.insert(users).values({
        id: clerkUser.id,
        email: primaryEmail.emailAddress.toLowerCase(),
        firstName: clerkUser.firstName,
        lastName: clerkUser.lastName,
        imageUrl: clerkUser.imageUrl,
        plan: 'FREE',
        storageUsed: 0,
        storageLimit: 0,
        timezone: '-5',
        dateFormat: 'MM/DD/YYYY',
        timeFormat: '12h',
        createdAt: new Date(clerkUser.createdAt),
        updatedAt: new Date(),
      }).returning();

      // Create default portfolio
      await tx.insert(portfolios).values({
        userId: clerkUser.id,
        name: 'My Trading Portfolio',
        description: 'Default portfolio created on signup',
        accountType: 'DEMO',
        balance: '10000.00',
        currency: 'USD',
        color: 'blue',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      return user;
    });

    revalidatePath('/dashboard');
    return { success: true, isNew: true, user: newUser };

  } catch (error) {
    console.error('Error ensuring user exists:', error);
    return { success: false, error: 'Failed to create user' };
  }
}
