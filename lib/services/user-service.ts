import { db } from '@/lib/db';
import { users, portfolios, subscriptions } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import type { User, NewUser, NewPortfolio } from '@/lib/db/schema';

/**
 * Secure user service with validation and error handling
 * Implements security best practices for user management
 */
export class UserService {
  
  /**
   * Create a new user with security validation
   */
  static async createUser(userData: {
    id: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    imageUrl?: string | null;
  }): Promise<User> {
    // Input validation
    if (!userData.id || !userData.email) {
      throw new Error('User ID and email are required');
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userData.email)) {
      throw new Error('Invalid email format');
    }

    // Sanitize inputs
    const sanitizedData: NewUser = {
      id: userData.id.trim(),
      email: userData.email.toLowerCase().trim(),
      firstName: userData.firstName?.trim() || null,
      lastName: userData.lastName?.trim() || null,
      imageUrl: userData.imageUrl?.trim() || null,
      plan: 'FREE',
      storageUsed: 0,
      storageLimit: 0, // No storage for free users
      timezone: '-5',
      dateFormat: 'MM/DD/YYYY',
      timeFormat: '12h',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    try {
      // Use transaction for data consistency
      const result = await db.transaction(async (tx) => {
        // Check if user already exists
        const existingUser = await tx.query.users.findFirst({
          where: eq(users.id, sanitizedData.id),
        });

        if (existingUser) {
          throw new Error('User already exists');
        }

        // Create user
        const [newUser] = await tx.insert(users).values(sanitizedData).returning();

        // Create default portfolio
        const defaultPortfolio: NewPortfolio = {
          userId: newUser.id,
          name: 'My Trading Portfolio',
          description: 'Default portfolio created on signup',
          accountType: 'DEMO',
          balance: '10000.00',
          currency: 'USD',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        await tx.insert(portfolios).values(defaultPortfolio);

        return newUser;
      });

      return result;
    } catch (error) {
      console.error('Error creating user:', error);
      throw new Error('Failed to create user');
    }
  }

  /**
   * Update user with security validation
   */
  static async updateUser(
    userId: string,
    updateData: Partial<{
      email: string;
      firstName: string | null;
      lastName: string | null;
      imageUrl: string | null;
    }>
  ): Promise<User | null> {
    // Input validation
    if (!userId) {
      throw new Error('User ID is required');
    }

    // Email validation if provided
    if (updateData.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(updateData.email)) {
        throw new Error('Invalid email format');
      }
      updateData.email = updateData.email.toLowerCase().trim();
    }

    // Sanitize string inputs
    if (updateData.firstName !== undefined) {
      updateData.firstName = updateData.firstName?.trim() || null;
    }
    if (updateData.lastName !== undefined) {
      updateData.lastName = updateData.lastName?.trim() || null;
    }
    if (updateData.imageUrl !== undefined) {
      updateData.imageUrl = updateData.imageUrl?.trim() || null;
    }

    try {
      const [updatedUser] = await db
        .update(users)
        .set({
          ...updateData,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning();

      return updatedUser || null;
    } catch (error) {
      console.error('Error updating user:', error);
      throw new Error('Failed to update user');
    }
  }

  /**
   * Get user by ID with security checks
   */
  static async getUserById(userId: string): Promise<User | null> {
    if (!userId) {
      throw new Error('User ID is required');
    }

    try {
      const user = await db.query.users.findFirst({
        where: eq(users.id, userId),
      });

      return user || null;
    } catch (error) {
      console.error('Error fetching user:', error);
      throw new Error('Failed to fetch user');
    }
  }

  /**
   * Get user with their active subscription
   */
  static async getUserWithSubscription(userId: string) {
    if (!userId) {
      throw new Error('User ID is required');
    }

    try {
      const user = await db.query.users.findFirst({
        where: eq(users.id, userId),
        with: {
          subscription: {
            where: eq(subscriptions.status, 'active'),
          },
        },
      });

      return user || null;
    } catch (error) {
      console.error('Error fetching user with subscription:', error);
      throw new Error('Failed to fetch user data');
    }
  }

  /**
   * Delete user and all related data (GDPR compliance)
   */
  static async deleteUser(userId: string): Promise<boolean> {
    if (!userId) {
      throw new Error('User ID is required');
    }

    try {
      // Delete user (cascade will handle related records via schema)
      const result = await db.delete(users).where(eq(users.id, userId));
      
      return result.count > 0;
    } catch (error) {
      console.error('Error deleting user:', error);
      throw new Error('Failed to delete user');
    }
  }

  /**
   * Check if user exists
   */
  static async userExists(userId: string): Promise<boolean> {
    if (!userId) {
      return false;
    }

    try {
      const user = await db.query.users.findFirst({
        where: eq(users.id, userId),
        columns: { id: true },
      });

      return !!user;
    } catch (error) {
      console.error('Error checking user existence:', error);
      return false;
    }
  }

  /**
   * Validate user permissions for resource access
   */
  static async validateUserAccess(userId: string, resourceUserId: string): Promise<boolean> {
    if (!userId || !resourceUserId) {
      return false;
    }

    // User can only access their own resources
    return userId === resourceUserId;
  }
}

// Export singleton instance
export const userService = new UserService();