import { NextRequest, NextResponse } from 'next/server';
import { testConnection, healthCheck, db } from '@/libs/db';
import { migrate } from 'drizzle-orm/neon-http/migrator';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action') || 'health';

  try {
    switch (action) {
      case 'health':
        const health = await healthCheck();
        return NextResponse.json(health, { 
          status: health.status === 'healthy' ? 200 : 500 
        });

      case 'test':
        const connectionResult = await testConnection();
        return NextResponse.json({
          message: connectionResult.success ? 'Connection successful' : 'Connection failed',
          ...connectionResult
        }, { 
          status: connectionResult.success ? 200 : 500 
        });

      case 'init':
        try {
          console.log('🔄 Running Drizzle migrations...');
          await migrate(db, { migrationsFolder: './drizzle' });
          
          return NextResponse.json({
            message: 'Database initialized successfully with Drizzle migrations',
            success: true
          }, { status: 200 });
        } catch (error) {
          console.error('Migration error:', error);
          return NextResponse.json({
            message: 'Database initialization failed',
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
          }, { status: 500 });
        }

      default:
        return NextResponse.json(
          { error: 'Invalid action. Use: health, test, or init' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Database API error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === 'init') {
      try {
        console.log('🔄 Running Drizzle migrations via POST...');
        await migrate(db, { migrationsFolder: './drizzle' });
        
        return NextResponse.json({
          message: 'Database initialized successfully with Drizzle migrations',
          success: true
        }, { status: 200 });
      } catch (error) {
        console.error('Migration error:', error);
        return NextResponse.json({
          message: 'Database initialization failed',
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        }, { status: 500 });
      }
    }

    return NextResponse.json(
      { error: 'Invalid action for POST request' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Database API POST error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}