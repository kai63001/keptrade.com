# Database Migration Guide

## 🚀 Quick Migration Steps

### 1. **Environment Setup** ✅ 
Your environment is already configured with:
- ✅ `NEON_DATABASE_URL` in `.env.local`
- ✅ Drizzle config with dotenv loading
- ✅ All migration scripts in `package.json`

### 2. **Run Migration** 
```bash
npm run db:push
```

When prompted with:
```
❯ No, abort
  Yes, I want to execute all statements
```

**Type exactly:** `Yes, I want to execute all statements`

### 3. **What Gets Created**
The migration creates 13 tables:
- `users` - User accounts (Clerk integration)
- `portfolios` - Trading portfolios  
- `trades` - Main trading positions
- `trade_entries` - Entry/exit records
- `trade_psychology` - Emotional tracking
- `take_profit_levels` - TP levels
- `manual_closes` - Manual exits
- `files` - File storage
- `subscriptions` - User plans
- Plus supporting tables...

### 4. **Verify Migration**
Check if tables exist:
```bash
npm run db:studio
```

This opens Drizzle Studio at `http://localhost:4983` to view your database.

## 🔧 Alternative Methods

### Method 1: Manual Confirmation
```bash
npm run db:push
# When prompted, type: Yes, I want to execute all statements
```

### Method 2: Using Drizzle Studio
```bash
npm run db:studio
# Opens GUI at localhost:4983
# You can see tables and run queries
```

### Method 3: Direct Database Access
Use your Neon database console:
1. Go to [Neon Console](https://console.neon.tech)
2. Navigate to your project
3. Use the SQL editor to verify tables exist

## 🎯 After Migration

Once migration completes successfully:

1. **Test Auto User Creation:**
   - Start dev server: `npm run dev`
   - Sign up a new user with Clerk
   - Visit your app - user should be created automatically
   - Check console for: "New user created on first access"

2. **Verify Database:**
   - Check `users` table has the new user
   - Check `portfolios` table has default portfolio
   - Balance should be $10,000 demo money

## 🚨 Troubleshooting

**If migration hangs:**
- Press `Ctrl+C` to cancel
- Run `npm run db:push` again
- The migration is idempotent (safe to retry)

**If tables already exist:**
- Migration will detect existing schema
- No changes will be applied
- ✅ You're all set!

**Database connection issues:**
- Verify `NEON_DATABASE_URL` in `.env.local`
- Check Neon database is running
- Ensure network connectivity

## ✅ Success Indicators

You'll know migration succeeded when:
- ✅ Command completes without errors
- ✅ `npm run db:studio` shows all tables
- ✅ Auto user creation works in your app
- ✅ API route `/api/user/sync` works for authenticated users

## 📞 Next Steps

After successful migration:
1. Test user registration flow
2. Try creating a trade in the modal
3. Verify data appears in database
4. Your trading journal is ready! 🎉