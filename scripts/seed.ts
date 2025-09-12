import { db } from '@/lib/db';
import { users, portfolios } from '@/lib/db/schema';

async function seed() {
  try {
    console.log('🌱 Seeding database...');
    
    // This is just a placeholder - actual users are created via Clerk
    // You can add test data here if needed
    
    console.log('✅ Database seeded successfully');
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

// Only run if called directly
if (require.main === module) {
  seed();
}

export { seed };