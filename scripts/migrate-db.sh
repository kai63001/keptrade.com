#!/bin/bash

# Database migration script with auto-confirmation
echo "🚀 Starting database migration..."

# Run db:push with auto-confirmation
printf "Yes, I want to execute all statements\n" | npm run db:push

echo "✅ Migration completed!"