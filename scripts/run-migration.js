/* eslint-disable @typescript-eslint/no-require-imports */
const { exec } = require('child_process');
const { config } = require('dotenv');

// Load environment variables
config({ path: '.env.local' });

console.log('🚀 Running database migration...');

// Use child process to run the migration and auto-confirm
const child = exec('npm run db:push');

// Auto-confirm when prompted
child.stdout.on('data', (data) => {
  console.log(data);
  if (data.includes('Yes, I want to execute all statements')) {
    child.stdin.write('Yes, I want to execute all statements\n');
  }
});

child.stderr.on('data', (data) => {
  console.error('Error:', data);
});

child.on('close', (code) => {
  if (code === 0) {
    console.log('✅ Migration completed successfully!');
  } else {
    console.error('❌ Migration failed with code:', code);
  }
});
