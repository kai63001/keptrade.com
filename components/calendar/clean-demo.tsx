'use client';

import * as React from 'react';
import { CleanEarningsCalendar } from './clean-earnings-calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { addDays } from 'date-fns';

// Generate demo data that matches your design aesthetic
const generateCleanDemoData = () => {
  const data = [];
  const today = new Date();

  for (let i = -45; i <= 15; i++) {
    const date = addDays(today, i);
    const shouldHaveData = Math.random() > 0.35; // 65% chance of having trades

    if (shouldHaveData) {
      const tradesCount = Math.floor(Math.random() * 10) + 1;
      const baseProfit = (Math.random() - 0.3) * 2500; // Slight bias towards profit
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

export function CleanDemo() {
  const [demoData] = React.useState(generateCleanDemoData);
  const [selectedDate, setSelectedDate] = React.useState<Date>();

  const selectedDayData = selectedDate
    ? demoData.find(d => d.date.toDateString() === selectedDate.toDateString())
    : null;

  return (
    <div className="space-y-6 p-6 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-foreground">Trading Calendar</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Clean, modern earnings calendar that matches your design system
          </p>
        </div>

        <div className="grid gap-6">
          {/* Calendar */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Monthly Performance</span>
                {selectedDate && (
                  <div className="text-sm text-muted-foreground font-normal">
                    {selectedDate.toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </div>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <CleanEarningsCalendar
                data={demoData}
                selectedDate={selectedDate}
                onDateSelect={setSelectedDate}
                showWeeklySummary={true}
              />
            </CardContent>
          </Card>

          {/* Selected Date Details */}
          {selectedDayData && (
            <Card>
              <CardHeader>
                <CardTitle>Day Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Trades</p>
                    <p className="text-2xl font-bold text-foreground">{selectedDayData.tradesCount}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Net P&L</p>
                    <p className={`text-2xl font-bold ${
                      selectedDayData.netPnL > 0
                        ? 'text-green-700 dark:text-green-400'
                        : 'text-red-700 dark:text-red-400'
                    }`}>
                      {selectedDayData.netPnL > 0 ? '+' : ''}
                      {selectedDayData.netPnL.toLocaleString('en-US', {
                        style: 'currency',
                        currency: 'USD'
                      })}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Win Rate</p>
                    <p className="text-2xl font-bold text-foreground">
                      {selectedDayData.netPnL > 0 ? '100%' : '0%'}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground">Avg Per Trade</p>
                    <p className="text-2xl font-bold text-foreground">
                      {(selectedDayData.netPnL / selectedDayData.tradesCount).toLocaleString('en-US', {
                        style: 'currency',
                        currency: 'USD'
                      })}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}