# Cloudflare Workers Deployment Guide

## Overview
This project has been configured for deployment to Cloudflare Workers using OpenNext. The setup provides full SSR support, API routes, and optimized performance for edge computing.

## Prerequisites

1. **Cloudflare Account**: Create a Cloudflare account at [cloudflare.com](https://cloudflare.com)
2. **Cloudflare Workers**: Enable Workers in your Cloudflare dashboard
3. **Database**: PostgreSQL database (Neon recommended for Cloudflare compatibility)
4. **Clerk Authentication**: Set up Clerk for authentication

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables

Update `wrangler.toml` with your actual values:

#### Database Configuration
Replace the placeholder `DATABASE_URL` with your actual PostgreSQL connection string:
```toml
DATABASE_URL = "postgresql://user:password@your-db-host.neon.tech:5432/database?sslmode=require&pgbouncer=true"
```

#### Clerk Authentication
Get your keys from the Clerk dashboard:
```toml
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test_..."
CLERK_SECRET_KEY = "sk_test_..."
```

#### R2 Storage (Optional)
If using file uploads:
```toml
R2_BUCKET_NAME = "your-bucket-name"
R2_ACCOUNT_ID = "your-cloudflare-account-id"
```

### 3. Authenticate with Cloudflare
```bash
npx wrangler login
```

### 4. Create Workers Project
```bash
npx wrangler init
```

### 5. Deploy to Preview Environment
```bash
npm run deploy:preview
```

### 6. Deploy to Production
```bash
npm run deploy:prod
```

## Development

### Local Development
```bash
npm run dev:workers
```

This runs the Workers development server on port 3000.

### Build Process
```bash
npm run build:workers
```

This builds the application using OpenNext for Cloudflare Workers.

## Configuration Files

### `wrangler.toml`
Main Workers configuration with environment variables and build settings.

### `open-next.config.ts`
OpenNext configuration for Cloudflare Workers, includes R2 incremental cache setup.

### `next.config.ts`
Next.js configuration optimized for Workers deployment.

### `lib/db/index.ts`
Database connection configured for Workers with connection pooling.

## Database Considerations

### Connection Pooling
The database is configured with Workers-specific settings:
- `max: 1` - One connection per Workers instance
- `idle_timeout: 20` - Close idle connections after 20 seconds
- `ssl: { rejectUnauthorized: false }` - Always use SSL

### Recommended Database Providers
- **Neon**: Serverless PostgreSQL optimized for edge computing
- **Supabase**: PostgreSQL with edge functions
- **PlanetScale**: MySQL-compatible (requires adapter changes)

## Features Supported

✅ **Full SSR Support**: Server-side rendering works seamlessly
✅ **API Routes**: All API endpoints are functional
✅ **Static Assets**: Optimized for edge delivery
✅ **Image Optimization**: Cloudflare Image Resizing integration
✅ **Database Connectivity**: PostgreSQL with connection pooling
✅ **Authentication**: Clerk integration
✅ **File Storage**: R2 bucket support for uploads

## Troubleshooting

### Build Issues
```bash
# Clean build
rm -rf .open-next .next
npm run build:workers
```

### Database Connection Issues
- Ensure `DATABASE_URL` includes `?sslmode=require&pgbouncer=true`
- Verify database allows connections from Cloudflare IPs
- Check connection pooling settings

### Deployment Issues
```bash
# Check Workers status
npx wrangler deployments list

# View logs
npx wrangler tail
```

## Performance Optimization

The deployment is optimized for:
- **Edge Computing**: Automatic caching and CDN distribution
- **Cold Starts**: Minimized through Workers optimization
- **Database Queries**: Connection pooling reduces latency
- **Static Assets**: Served from Cloudflare CDN

## Security Considerations

- All database connections use SSL
- Environment variables are encrypted at rest
- Workers run in isolated environments
- Automatic DDoS protection from Cloudflare

## Monitoring

### Workers Dashboard
Monitor your deployment at [Cloudflare Workers Dashboard](https://dash.cloudflare.com/workers)

### Analytics
Built-in Workers analytics for:
- Request counts
- Error rates
- Response times
- CPU usage

## Rollback

To rollback to a previous deployment:
```bash
npx wrangler deployments list
npx wrangler rollback <deployment-id>
```

## Support

For issues related to:
- **Cloudflare Workers**: [Cloudflare Docs](https://developers.cloudflare.com/workers/)
- **OpenNext**: [OpenNext GitHub](https://github.com/opennextjs/opennextjs-cloudflare)
- **Project-specific**: Create an issue in this repository