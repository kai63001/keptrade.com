import { defineConfig } from 'drizzle-kit';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env.local' });

if (!process.env.NEON_DATABASE_URL) {
  throw new Error(
    'NEON_DATABASE_URL is not set. Please copy .env.example to .env.local and add your database URL.'
  );
}

export default defineConfig({
  schema: './lib/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.NEON_DATABASE_URL,
  },
  verbose: true,
  strict: true,
});