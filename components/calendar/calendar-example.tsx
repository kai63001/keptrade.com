'use client';

import * as React from 'react';
import { EnhancedEarningsCalendar } from './enhanced-earnings-calendar';
import { addDays } from 'date-fns';

// Example data generator for demonstration
const generateSampleData = () => {
  const data = [];
  const today = new Date();

  for (let i = -30; i <= 30; i++) {
    const date = addDays(today, i);
    const shouldHaveData = Math.random() > 0.3; // 70% chance of having trades

    if (shouldHaveData) {
      const tradesCount = Math.floor(Math.random() * 8) + 1;
      const baseProfit = (Math.random() - 0.3) * 2000; // More bias towards profit
      const netPnL = Math.round(baseProfit * 100) / 100;

      data.push({
        date,
        profit: Math.max(0, netPnL),
        loss: Math.min(0, netPnL),
        netPnL,
        tradesCount
      });
    }
  }

  return data;
};

export function CalendarExample() {
  const [sampleData] = React.useState(generateSampleData);
  const [selectedDate, setSelectedDate] = React.useState<Date>();

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Enhanced Earnings Calendar</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          View your daily trading performance with weekly summaries
        </p>
        <EnhancedEarningsCalendar
          data={sampleData}
          selectedDate={selectedDate}
          onDateSelect={setSelectedDate}
          showWeeklySummary={true}
          className="max-w-6xl"
        />
      </div>

      {selectedDate && (
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700">
          <h4 className="font-medium text-blue-900 dark:text-blue-100">
            Selected: {selectedDate.toLocaleDateString()}
          </h4>
          <p className="text-sm text-blue-700 dark:text-blue-300">
            Click on calendar days to see daily details
          </p>
        </div>
      )}
    </div>
  );
}