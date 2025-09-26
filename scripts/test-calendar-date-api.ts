

// Test the calendar date API endpoint
async function testCalendarDateAPI() {
  try {
    // Test with today's date
    const today = new Date().toISOString().split('T')[0];
    const response = await fetch(`http://localhost:3001/api/calendar/${today}`);
    
    console.log('Testing calendar date API...');
    console.log('Date:', today);
    console.log('Response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error response:', errorText);
      return;
    }
    
    const data = await response.json();
    console.log('API Response:', JSON.stringify(data, null, 2));
    
    if (data.success) {
      console.log('\n✅ API test successful!');
      console.log('Trades found:', data.data.trades.length);
      console.log('Summary:', data.data.summary);
    } else {
      console.error('❌ API returned error:', data.error);
    }
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testCalendarDateAPI();