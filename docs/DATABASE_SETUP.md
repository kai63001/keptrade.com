# Pure Drizzle ORM with Neon Database Setup for KepTrade

This document explains how to set up and use the Neon database with **pure Drizzle ORM** for the KepTrade trading journal application. We use Drizzle for everything - migrations, queries, and database operations.

## 🚀 Quick Setup

### 1. Install Dependencies

```bash
npm install drizzle-orm drizzle-kit @neondatabase/serverless tsx
```

### 2. Create a Neon Database

1. Go to [Neon Console](https://console.neon.tech/)
2. Sign up or log in
3. Create a new project
4. Copy the connection string from the dashboard

### 2. Configure Environment Variables

1. Copy `.env.local` to your local environment
2. Replace `DATABASE_URL` with your actual Neon connection string:

```bash
DATABASE_URL="postgresql://username:password@ep-xxx-xxx.region.aws.neon.tech/dbname?sslmode=require"
```

### 3. Drizzle Database Workflow

The application uses **pure Drizzle ORM** for all database operations:

```bash
# 1. Generate migration files from schema
npm run db:generate

# 2. Run migrations (production-safe)
npm run db:migrate

# 3. Push schema directly to database (development only)
npm run db:push

# 4. Open Drizzle Studio (visual database browser)
npm run db:studio

# 5. Seed database with sample data
npm run db:seed

# Additional Drizzle commands:
npm run db:check   # Check migration conflicts
npm run db:drop    # Drop database schema
npm run db:up      # Apply specific migration
```

### 4. Development Workflow

**For Development:**
```bash
# Quick setup - push schema directly
npm run db:push
npm run db:seed
npm run db:studio
```

**For Production:**
```bash
# Safe migration workflow
npm run db:generate
npm run db:check
npm run db:migrate
```

### 4. Initialize via API (Alternative)

You can also initialize through the API endpoints:

```bash
# Test connection
curl http://localhost:3000/api/db?action=test

# Check health
curl http://localhost:3000/api/db?action=health

# Run migrations via API
curl http://localhost:3000/api/db?action=init
```

## 📊 Database Schema

### Tables Created

1. **users** - User accounts linked to Clerk authentication
2. **portfolios** - Trading portfolios for each user
3. **trades** - Individual trades within portfolios

### Relationships

```
users (1) → (many) portfolios (1) → (many) trades
```

## 🔧 Usage Examples

### Import the Database

```typescript
import { sql, userQueries, portfolioQueries } from '@/libs/db';
import { User, Portfolio, Trade } from '@/libs/db-types';
```

### Basic Queries

```typescript
// Test connection
const connection = await testConnection();

// Create a user
const user = await userQueries.createUser('clerk_123', 'user@example.com', 'John Doe');

// Get user portfolios
const portfolios = await portfolioQueries.getUserPortfolios(userId);

// Direct SQL queries
const result = await sql`SELECT * FROM trades WHERE symbol = ${symbol}`;
```

### Error Handling

All queries use the `safeQuery` wrapper that returns:

```typescript
{
  data?: T;
  error?: string;
  success: boolean;
}
```

Example usage:

```typescript
const result = await userQueries.createUser(clerkId, email, name);
if (result.success) {
  console.log('User created:', result.data);
} else {
  console.error('Failed to create user:', result.error);
}
```

## 🛠 API Endpoints

### Database Health Check
- **GET** `/api/db?action=health` - Check database health and latency
- **GET** `/api/db?action=test` - Test database connection
- **GET** `/api/db?action=init` - Initialize database tables

### Response Format

```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "latency": "45ms",
  "database": {
    "health": 1,
    "server_time": "2024-01-01 00:00:00",
    "pg_version": "PostgreSQL 15.3"
  }
}
```

## 📈 Trading Journal Features

### User Management
- Create/update users linked to Clerk authentication
- Automatic user synchronization

### Portfolio Management
- Multiple portfolios per user
- Currency support (USD, EUR, GBP, etc.)
- Balance tracking and P&L calculation

### Trade Tracking
- Buy/sell trades with entry/exit prices
- Fee tracking and P&L calculation
- Trade status management (open/closed/cancelled)
- Performance analytics

### Statistics & Analytics
- Win rate calculation
- Profit factor analysis
- Average win/loss tracking
- Portfolio performance summaries

## 🔒 Security Features

- SSL/TLS encryption with Neon
- Environment variable protection
- SQL injection prevention with parameterized queries
- Connection pooling and timeout management

## 🚨 Troubleshooting

### Common Issues

1. **Connection Failed**
   - Check DATABASE_URL format
   - Verify Neon database is active
   - Check network connectivity

2. **Authentication Error**
   - Verify username/password in connection string
   - Check database permissions

3. **SSL Error**
   - Ensure `sslmode=require` in connection string
   - Update Neon connection settings

### Debugging

Enable debug logging by setting:

```bash
NODE_ENV=development
```

Check database logs in the console for detailed error messages.

## 📚 Additional Resources

- [Neon Documentation](https://neon.tech/docs)
- [Neon Serverless Driver](https://github.com/neondatabase/serverless)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

## 🔄 Database Migrations

For schema changes, modify the `initializeDatabase()` function in `/libs/db.ts` and run:

```bash
curl -X POST http://localhost:3000/api/db -d '{"action":"init"}' -H "Content-Type: application/json"
```

## 🎯 Performance Tips

1. Use connection pooling (configured automatically)
2. Create indexes for frequently queried columns
3. Use prepared statements via template literals
4. Monitor query performance in Neon dashboard
5. Use read replicas for analytics queries (Neon Pro)

---

**Note**: Always test database changes in development before deploying to production!