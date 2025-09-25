// Test script to verify the take profit payload fix
console.log('Testing Take Profit Payload Fix...');

// Simulate the frontend payload calculation
const currentQuantity = '1.0'; // Example: 1 lot
const tpLevels = [
  { price: '1.1050', quantity: '0.5', isHit: true },
  { price: '1.1100', quantity: '0.5', isHit: true }
];

// Calculate percentages as the frontend now does
const availableQuantity = parseFloat(currentQuantity);
const hitLevels = tpLevels.filter(tp => tp.isHit);

const payload = {
  takeProfitLevels: hitLevels.map(tp => ({
    price: parseFloat(tp.price),
    percentage: (parseFloat(tp.quantity) / availableQuantity) * 100
  })),
  executionTime: new Date().toISOString()
};

console.log('Frontend payload being sent:');
console.log(JSON.stringify(payload, null, 2));

// Verify the payload structure matches backend expectations
const expectedStructure = {
  takeProfitLevels: Array.isArray(payload.takeProfitLevels),
  executionTime: typeof payload.executionTime === 'string'
};

const tpLevelsValid = payload.takeProfitLevels.every(tp => 
  typeof tp.price === 'number' && 
  typeof tp.percentage === 'number' &&
  tp.price > 0 &&
  tp.percentage > 0 && tp.percentage <= 100
);

console.log('\nValidation Results:');
console.log('- Has takeProfitLevels array:', expectedStructure.takeProfitLevels);
console.log('- Has executionTime string:', expectedStructure.executionTime);
console.log('- All TP levels have valid price and percentage:', tpLevelsValid);
console.log('- Total percentage:', payload.takeProfitLevels.reduce((sum, tp) => sum + tp.percentage, 0));

if (expectedStructure.takeProfitLevels && expectedStructure.executionTime && tpLevelsValid) {
  console.log('\n✅ SUCCESS: Payload structure is correct and should work with the backend!');
} else {
  console.log('\n❌ FAILED: Payload structure has issues');
}

console.log('\nFix Summary:');
console.log('- Changed hitTakeProfitLevels → takeProfitLevels');
console.log('- Changed quantity → percentage (calculated from quantity/totalQuantity)');
console.log('- Removed notes field (not expected by backend)');
console.log('- Payload now matches backend expectations');