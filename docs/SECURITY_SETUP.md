# Security Setup Guide

This guide explains how to securely set up automatic user registration with Clerk on first access.

## 🔐 User Database Schema

Your user table includes these security features:

- **Primary Key**: Uses Clerk's user ID (not auto-increment for security)
- **Email Normalization**: All emails are stored in lowercase
- **Plan-based Access**: FREE users have 0 storage limit by default
- **Cascade Deletion**: All user data is automatically cleaned up on deletion
- **Timestamps**: Proper audit trail with `createdAt` and `updatedAt`

## 🚀 Auto User Creation

### 1. Environment Variables Setup

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

**Critical Security Requirements:**
- `NEON_DATABASE_URL` - Contains database credentials
- `CLERK_SECRET_KEY` - Server-side authentication key

### 2. How It Works

Users are automatically created when they first access your app after signing up with Clerk:

1. User signs up via Clerk
2. User accesses your app
3. `UserProvider` detects new user
4. API call to `/api/user/sync` creates database record
5. Default demo portfolio created automatically
6. User sees welcome message

### 3. Security Features Implemented

#### ✅ Authentication Verification
- Server-side user verification with Clerk
- Only authenticated users can create accounts
- Prevents unauthorized account creation

#### ✅ Input Validation & Sanitization
- Email format validation with regex
- Required field validation
- Input trimming and normalization
- SQL injection prevention via Drizzle ORM

#### ✅ Database Transaction Safety
- User creation wrapped in transactions
- Automatic rollback on failures
- Prevents partial user creation

#### ✅ Duplicate Prevention
- Checks for existing users before creation
- Prevents race conditions with unique constraints
- Idempotent operations (safe to retry)

#### ✅ Error Handling & Retry Logic
- Comprehensive error catching
- User-friendly error messages
- Automatic retry mechanism
- Graceful failure handling

#### ✅ Access Control
- User can only access their own data
- Resource-level permission validation
- Plan-based feature restrictions

## 🚨 Security Best Practices

### Environment Security
```bash
# ❌ NEVER do this
git add .env.local

# ✅ Always ensure .env.local is in .gitignore
echo ".env.local" >> .gitignore
```

### Database Security
- Uses parameterized queries (Drizzle ORM)
- No raw SQL string concatenation
- Proper foreign key constraints
- Cascade deletion for data cleanup

### Input Validation
```typescript
// ✅ Always validate and sanitize
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const sanitizedEmail = email.toLowerCase().trim();
```

### Error Handling
```typescript
// ✅ Don't expose internal errors
catch (error) {
  console.error('Internal error:', error); // Log internally
  return new Response('User creation failed', { status: 500 }); // Generic message
}
```

## 🔧 Testing Auto User Creation

### 1. Test User Sync API
```bash
# Check if user is synced (requires authentication)
curl -X GET https://yourdomain.com/api/user/sync \
  -H "Authorization: Bearer your-clerk-token"

# Response: {"authenticated":true,"userExists":false,"userId":"user_xxx"}
```

### 2. Test Auto User Creation
1. Sign up a new user in Clerk
2. Navigate to your app
3. Watch the console for: "New user created on first access"
4. Verify user appears in database
5. Confirm default portfolio is created

### 3. Test Error Handling
1. Temporarily break database connection
2. Sign in as new user
3. Verify error message appears
4. Click "Try Again" button
5. Fix connection and verify retry works

## 🛡️ Security Monitoring

### Log Analysis
Monitor these patterns in your logs:
- Failed user sync attempts
- Invalid user data attempts
- Database connection errors
- Unusual user creation patterns
- Authentication failures

### Database Monitoring
- Monitor user creation rates
- Check for duplicate creation attempts
- Watch for storage usage anomalies
- Monitor failed transactions

## 📋 Security Checklist

- [ ] Environment variables not in git
- [ ] Database credentials secured
- [ ] Input validation implemented
- [ ] Error messages don't expose internals
- [ ] Transactions handle failures properly
- [ ] Logging captures security events
- [ ] Access controls validate permissions
- [ ] Plan limits properly enforced
- [ ] Auto user creation working properly
- [ ] Error handling with retry works

## 🚨 Incident Response

If you detect a security issue:

1. **Immediate**: Rotate Clerk secrets if needed
2. **Audit**: Check database for unauthorized changes
3. **Monitor**: Increase logging temporarily
4. **Fix**: Address the vulnerability
5. **Verify**: Test the fix thoroughly

## 📞 Support

For security concerns, review the implementation in:
- `/app/api/user/sync/route.ts` - User sync API
- `/components/auth/user-provider.tsx` - Auto user creation
- `/lib/services/user-service.ts` - User utilities
- `/lib/db/schema.ts` - Database schema