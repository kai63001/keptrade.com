/**
 * Test script for API routes
 * Run with: bun run scripts/test-api.ts
 */

const BASE_URL = 'http://localhost:3000';

async function testUserSyncAPI() {
  try {
    console.log('🧪 Testing User Sync API...');
    
    // Test GET endpoint (health check)
    console.log('\n📋 Testing GET /api/user/sync');
    const getResponse = await fetch(`${BASE_URL}/api/user/sync`, {
      method: 'GET',
    });
    
    const getData = await getResponse.json();
    
    console.log('📊 GET Response:', {
      status: getResponse.status,
      statusText: getResponse.statusText,
      data: getData,
    });
    
    if (getResponse.status === 200) {
      console.log('✅ GET endpoint working correctly!');
      if (getData.authenticated) {
        console.log('🔐 User is authenticated');
      } else {
        console.log('🔓 User not authenticated (expected without auth)');
      }
    }
    
    // Test POST endpoint (should require auth)
    console.log('\n📋 Testing POST /api/user/sync');
    const postResponse = await fetch(`${BASE_URL}/api/user/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    const postData = await postResponse.json();
    
    console.log('📊 POST Response:', {
      status: postResponse.status,
      statusText: postResponse.statusText,
      data: postData,
    });
    
    if (postResponse.status === 401) {
      console.log('✅ POST endpoint correctly requires authentication!');
    } else if (postResponse.status === 200) {
      console.log('✅ POST endpoint working (user was authenticated)');
    } else {
      console.log('❌ Unexpected POST response');
    }
    
    // Test i18n redirect (should NOT redirect API routes)
    console.log('\n📋 Testing i18n behavior');
    const i18nResponse = await fetch(`${BASE_URL}/api/user/sync`, {
      method: 'GET',
      redirect: 'manual', // Don't follow redirects
    });
    
    if (i18nResponse.status === 200) {
      console.log('✅ API routes bypass i18n redirects correctly!');
    } else if (i18nResponse.status >= 300 && i18nResponse.status < 400) {
      console.log('❌ API route is being redirected by i18n middleware');
      console.log('📍 Redirect location:', i18nResponse.headers.get('location'));
    }
    
    console.log('\n🎉 API testing complete!');
    
  } catch (error) {
    console.error('💥 Failed to connect to API:', error);
    console.log('\n💡 Make sure your dev server is running: npm run dev');
  }
}

// Run the test
testUserSyncAPI();