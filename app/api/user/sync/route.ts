import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users, portfolios, User } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function POST() {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Check if user exists
    const existingUser = await db.query.users.findFirst({
      where: eq(users.id, clerkUser.id),
    });

    if (existingUser) {
      // Update existing user info if needed
      const primaryEmail = clerkUser.emailAddresses.find(
        email => email.id === clerkUser.primaryEmailAddressId
      );

      if (primaryEmail) {
        const updateData: Partial<User> = {
          updatedAt: new Date(),
        };

        // Only update if values have changed
        if (primaryEmail.emailAddress.toLowerCase() !== existingUser.email) {
          updateData.email = primaryEmail.emailAddress.toLowerCase();
        }
        if (clerkUser.firstName !== existingUser.firstName) {
          updateData.firstName = clerkUser.firstName;
        }
        if (clerkUser.lastName !== existingUser.lastName) {
          updateData.lastName = clerkUser.lastName;
        }
        if (clerkUser.imageUrl !== existingUser.imageUrl) {
          updateData.imageUrl = clerkUser.imageUrl;
        }

        // Only update if there are actual changes
        if (Object.keys(updateData).length > 1) {
          await db
            .update(users)
            .set(updateData)
            .where(eq(users.id, clerkUser.id));
        }
      }

      // Check if user has any portfolios, if not create one
      const hasPortfolio = await db.query.portfolios.findFirst({
        where: eq(portfolios.userId, clerkUser.id),
        columns: { id: true }
      });

      if (!hasPortfolio) {
        // Create default portfolio for existing user
        await db.insert(portfolios).values({
          userId: clerkUser.id,
          name: 'My Trading Portfolio',
          description: 'Default portfolio created automatically',
          accountType: 'DEMO',
          balance: '10000.00',
          currency: 'USD',
          color: 'blue',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        console.log('Default portfolio created for existing user:', {
          id: clerkUser.id,
          email: existingUser.email,
        });
      }

      return Response.json({ 
        success: true,
        message: 'User synced',
        userId: clerkUser.id,
        isNew: false,
        portfolioCreated: !hasPortfolio
      });
    }

    // Create new user
    const primaryEmail = clerkUser.emailAddresses.find(
      email => email.id === clerkUser.primaryEmailAddressId
    );

    if (!primaryEmail?.emailAddress) {
      return Response.json({ error: 'No primary email found' }, { status: 400 });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(primaryEmail.emailAddress)) {
      return Response.json({ error: 'Invalid email format' }, { status: 400 });
    }

    // Insert user with security defaults
    await db.insert(users).values({
      id: clerkUser.id,
      email: primaryEmail.emailAddress.toLowerCase().trim(),
      firstName: clerkUser.firstName?.trim() || null,
      lastName: clerkUser.lastName?.trim() || null,
      imageUrl: clerkUser.imageUrl?.trim() || null,
      plan: 'FREE',
      storageUsed: 0,
      storageLimit: 0, // No storage for free users
      timezone: '-5',
      dateFormat: 'MM/DD/YYYY',
      timeFormat: '12h',
      createdAt: new Date(clerkUser.createdAt),
      updatedAt: new Date(),
    });

    // Create default portfolio
    await db.insert(portfolios).values({
      userId: clerkUser.id,
      name: 'My Trading Portfolio',
      description: 'Default portfolio created automatically',
      accountType: 'DEMO',
      balance: '10000.00',
      currency: 'USD',
      color: 'blue',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('New user created on first access:', {
      id: clerkUser.id,
      email: primaryEmail.emailAddress,
    });

    return Response.json({ 
      success: true,
      message: 'User created successfully',
      userId: clerkUser.id,
      isNew: true 
    });

  } catch (error) {
    console.error('Error syncing user:', error);
    
    // Check if it's a unique constraint violation (user already exists)
    if (error instanceof Error && error.message.includes('unique')) {
      return Response.json({ 
        success: true,
        message: 'User already exists',
        userId: null,
        isNew: false 
      });
    }

    return Response.json({ 
      success: false,
      error: 'Internal server error' 
    }, { status: 500 });
  }
}

// Health check endpoint
export async function GET() {
  try {
    const clerkUser = await currentUser();
    
    if (!clerkUser) {
      return Response.json({ authenticated: false });
    }

    const existingUser = await db.query.users.findFirst({
      where: eq(users.id, clerkUser.id),
      columns: { id: true, email: true, plan: true },
    });

    return Response.json({ 
      authenticated: true,
      userExists: !!existingUser,
      userId: clerkUser.id,
      user: existingUser 
    });
  } catch {
    return Response.json({ error: 'Failed to check user status' }, { status: 500 });
  }
}
