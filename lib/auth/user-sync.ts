import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users, portfolios } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import type { User } from '@clerk/nextjs/server';

/**
 * Sync user from Clerk to database
 * Call this on app entry points (layout, dashboard, etc.)
 */
export async function syncUserToDatabase(): Promise<boolean> {
  try {
    const clerkUser = await currentUser();
    
    if (!clerkUser) {
      return false;
    }

    // Check if user exists in database
    const existingUser = await db.query.users.findFirst({
      where: eq(users.id, clerkUser.id),
    });

    if (existingUser) {
      // User exists, optionally update their info
      await updateUserInfo(clerkUser);
      return true;
    }

    // Create new user
    await createUserFromClerk(clerkUser);
    return true;
  } catch (error) {
    console.error('Error syncing user:', error);
    return false;
  }
}

async function createUserFromClerk(clerkUser: User) {
  const primaryEmail = clerkUser.emailAddresses.find(
    email => email.id === clerkUser.primaryEmailAddressId
  );

  if (!primaryEmail) {
    throw new Error('No primary email found');
  }

  await db.transaction(async (tx) => {
    // Create user
    await tx.insert(users).values({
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
    });

    // Create default portfolio
    await tx.insert(portfolios).values({
      userId: clerkUser.id,
      name: 'My Trading Portfolio',
      description: 'Default portfolio created on first login',
      accountType: 'DEMO',
      balance: '10000.00',
      currency: 'USD',
      color: 'blue',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  console.log('User created on first login:', clerkUser.id);
}

async function updateUserInfo(clerkUser: User) {
  const primaryEmail = clerkUser.emailAddresses.find(
    email => email.id === clerkUser.primaryEmailAddressId
  );

  if (!primaryEmail) return;

  await db
    .update(users)
    .set({
      email: primaryEmail.emailAddress.toLowerCase(),
      firstName: clerkUser.firstName,
      lastName: clerkUser.lastName,
      imageUrl: clerkUser.imageUrl,
      updatedAt: new Date(),
    })
    .where(eq(users.id, clerkUser.id));
}
