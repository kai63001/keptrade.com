import { currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { users, userPreferences } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { DEFAULT_BREAKEVEN_SETTINGS, isValidBreakevenType } from '@/lib/utils/breakeven';

// GET - Get user settings
export async function GET() {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Get user settings from database
    const user = await db.query.users.findFirst({
      where: eq(users.id, clerkUser.id),
      columns: {
        timezone: true,
        dateFormat: true,
        timeFormat: true,
        storageUsed: true,
        storageLimit: true,
        createdAt: true,
        updatedAt: true,
      },
      with: {
        preferences: true,
      }
    });

    if (!user) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    // Convert old timezone format (-5) to proper IANA timezone
    let timezone = user.timezone || 'UTC';
    if (timezone === '-5') {
      timezone = 'America/New_York'; // Convert old EST timezone to proper format
    }

    // Return user settings combining user table and preferences
    const settings = {
      timezone,
      dateFormat: user.dateFormat || 'MM/DD/YYYY',
      timeFormat: user.timeFormat || '12h',
      theme: user.preferences?.theme || 'system',
      emailNotifications: user.preferences?.emailNotifications ?? true,
      pushNotifications: user.preferences?.pushNotifications ?? true,
      tradeReminders: user.preferences?.tradeReminders ?? true,
      weekendMode: user.preferences?.weekendMode ?? false,
      autoBackup: user.preferences?.autoBackup ?? true,
      breakevenType: user.preferences?.breakevenType || DEFAULT_BREAKEVEN_SETTINGS.type,
      breakevenFrom: user.preferences?.breakevenFrom !== undefined && user.preferences?.breakevenFrom !== null
        ? Number(user.preferences.breakevenFrom)
        : DEFAULT_BREAKEVEN_SETTINGS.from,
      breakevenTo: user.preferences?.breakevenTo !== undefined && user.preferences?.breakevenTo !== null
        ? Number(user.preferences.breakevenTo)
        : DEFAULT_BREAKEVEN_SETTINGS.to,
      plan: undefined, // Plan is now managed via Clerk
      storageUsed: user.storageUsed,
      storageLimit: user.storageLimit,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    return Response.json({
      success: true,
      settings
    });

  } catch (error) {
    console.error('Error fetching user settings:', error);
    return Response.json({ 
      error: 'Failed to fetch settings' 
    }, { status: 500 });
  }
}

// PUT - Update user settings
export async function PUT(request: Request) {
  try {
    const clerkUser = await currentUser();

    if (!clerkUser) {
      return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await request.json();
    const {
      timezone,
      dateFormat,
      timeFormat,
      theme,
      emailNotifications,
      pushNotifications,
      tradeReminders,
      weekendMode,
      autoBackup,
      breakevenType,
      breakevenFrom,
      breakevenTo
    } = body;

    if (breakevenType !== undefined && !isValidBreakevenType(breakevenType)) {
      return Response.json({ error: 'Invalid breakeven type' }, { status: 400 });
    }

    // Validate timezone
    const validTimezones = [
      'UTC',
      'America/New_York',
      'America/Chicago', 
      'America/Denver',
      'America/Los_Angeles',
      'Europe/London',
      'Europe/Frankfurt',
      'Europe/Zurich',
      'Asia/Tokyo',
      'Asia/Hong_Kong',
      'Asia/Singapore',
      'Asia/Sydney',
      'Asia/Bangkok'
    ];

    if (timezone && !validTimezones.includes(timezone)) {
      return Response.json({ error: 'Invalid timezone' }, { status: 400 });
    }

    // Validate date format
    const validDateFormats = ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD', 'DD MMM YYYY'];
    if (dateFormat && !validDateFormats.includes(dateFormat)) {
      return Response.json({ error: 'Invalid date format' }, { status: 400 });
    }

    // Validate time format
    const validTimeFormats = ['12h', '24h'];
    if (timeFormat && !validTimeFormats.includes(timeFormat)) {
      return Response.json({ error: 'Invalid time format' }, { status: 400 });
    }

    // Check if user exists
    const existingUser = await db.query.users.findFirst({
      where: eq(users.id, clerkUser.id),
      with: {
        preferences: true,
      }
    });

    if (!existingUser) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    const currentPreferences = existingUser.preferences;

    const currentBreakevenFrom = currentPreferences?.breakevenFrom !== undefined && currentPreferences?.breakevenFrom !== null
      ? Number(currentPreferences.breakevenFrom)
      : DEFAULT_BREAKEVEN_SETTINGS.from;
    const currentBreakevenTo = currentPreferences?.breakevenTo !== undefined && currentPreferences?.breakevenTo !== null
      ? Number(currentPreferences.breakevenTo)
      : DEFAULT_BREAKEVEN_SETTINGS.to;

    let parsedBreakevenFrom: number | undefined;
    if (breakevenFrom !== undefined) {
      parsedBreakevenFrom = Number(breakevenFrom);
      if (!Number.isFinite(parsedBreakevenFrom)) {
        return Response.json({ error: 'Invalid breakeven from value' }, { status: 400 });
      }
    }

    let parsedBreakevenTo: number | undefined;
    if (breakevenTo !== undefined) {
      parsedBreakevenTo = Number(breakevenTo);
      if (!Number.isFinite(parsedBreakevenTo)) {
        return Response.json({ error: 'Invalid breakeven to value' }, { status: 400 });
      }
    }

    const finalBreakevenFrom = parsedBreakevenFrom ?? currentBreakevenFrom;
    const finalBreakevenTo = parsedBreakevenTo ?? currentBreakevenTo;

    if (finalBreakevenFrom > finalBreakevenTo) {
      return Response.json({ error: 'Breakeven from cannot be greater than breakeven to' }, { status: 400 });
    }

    // Build update object for user table with only provided fields
    const userUpdateData: {
      timezone?: string;
      dateFormat?: string;
      timeFormat?: string;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };

    if (timezone !== undefined) userUpdateData.timezone = timezone;
    if (dateFormat !== undefined) userUpdateData.dateFormat = dateFormat;
    if (timeFormat !== undefined) userUpdateData.timeFormat = timeFormat;

    // Build update object for preferences table
    const preferencesUpdateData: {
      theme?: string;
      emailNotifications?: boolean;
      pushNotifications?: boolean;
      tradeReminders?: boolean;
      weekendMode?: boolean;
      autoBackup?: boolean;
      breakevenType?: string;
      breakevenFrom?: string;
      breakevenTo?: string;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };

    if (theme !== undefined) preferencesUpdateData.theme = theme;
    if (emailNotifications !== undefined) preferencesUpdateData.emailNotifications = emailNotifications;
    if (pushNotifications !== undefined) preferencesUpdateData.pushNotifications = pushNotifications;
    if (tradeReminders !== undefined) preferencesUpdateData.tradeReminders = tradeReminders;
    if (weekendMode !== undefined) preferencesUpdateData.weekendMode = weekendMode;
    if (autoBackup !== undefined) preferencesUpdateData.autoBackup = autoBackup;
    if (breakevenType !== undefined) preferencesUpdateData.breakevenType = breakevenType;
    if (parsedBreakevenFrom !== undefined) preferencesUpdateData.breakevenFrom = parsedBreakevenFrom.toFixed(2);
    if (parsedBreakevenTo !== undefined) preferencesUpdateData.breakevenTo = parsedBreakevenTo.toFixed(2);

    // Update user settings in database
    const [updatedUser] = await db
      .update(users)
      .set(userUpdateData)
      .where(eq(users.id, clerkUser.id))
      .returning();

    // Update or create user preferences
    let updatedPreferences;
    if (existingUser.preferences) {
      // Update existing preferences
      [updatedPreferences] = await db
        .update(userPreferences)
        .set(preferencesUpdateData)
        .where(eq(userPreferences.userId, clerkUser.id))
        .returning();
    } else {
      // Create new preferences record
      [updatedPreferences] = await db
        .insert(userPreferences)
        .values({
          userId: clerkUser.id,
          ...preferencesUpdateData,
        })
        .returning();
    }

    console.log('User settings updated:', {
      userId: clerkUser.id,
      userUpdates: Object.keys(userUpdateData).filter(key => key !== 'updatedAt'),
      preferencesUpdates: Object.keys(preferencesUpdateData).filter(key => key !== 'updatedAt'),
    });

    return Response.json({
      success: true,
      message: 'Settings updated successfully',
      settings: {
        timezone: updatedUser.timezone,
        dateFormat: updatedUser.dateFormat,
        timeFormat: updatedUser.timeFormat,
        theme: updatedPreferences.theme,
        emailNotifications: updatedPreferences.emailNotifications,
        pushNotifications: updatedPreferences.pushNotifications,
        tradeReminders: updatedPreferences.tradeReminders,
        weekendMode: updatedPreferences.weekendMode,
        autoBackup: updatedPreferences.autoBackup,
        breakevenType: updatedPreferences.breakevenType,
        breakevenFrom: Number(updatedPreferences.breakevenFrom),
        breakevenTo: Number(updatedPreferences.breakevenTo),
      }
    });

  } catch (error) {
    console.error('Error updating user settings:', error);
    return Response.json({ 
      error: 'Failed to update settings' 
    }, { status: 500 });
  }
}
