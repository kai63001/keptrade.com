import { defineConfig } from 'drizzle-kit';
import { config } from 'dotenv';
import { existsSync } from 'fs';

// Load environment variables from multiple possible locations
function loadEnvFile() {
  const envFiles = ['.env.local', '.env.development', '.env'];
  
  for (const envFile of envFiles) {
    if (existsSync(envFile)) {
      config({ path: envFile });
      break;
    }
  }
}

loadEnvFile();

export default defineConfig({
  schema: './libs/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: true,
});