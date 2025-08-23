"use client";

import { SignedIn, SignedOut, useUser } from "@clerk/nextjs";
import Image from "next/image";

function UserWelcome() {
  const { user } = useUser();
  
  return (
    <div className="rounded-lg border p-6 bg-green-50">
      <h2 className="text-2xl font-bold mb-4">Welcome to KepTrade!</h2>
      <p className="mb-2">
        Hello, <strong>{user?.firstName || user?.emailAddresses[0]?.emailAddress}</strong>!
      </p>
      <p className="text-gray-600">
        You are successfully authenticated and can access protected content.
      </p>
    </div>
  );
}

export default function Home() {
  return (
    <div className="container mx-auto p-8 max-w-4xl">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">Welcome to KepTrade</h1>
        <p className="text-xl text-gray-600">
          Your secure trading platform powered by Clerk authentication
        </p>
      </div>

      <SignedOut>
        <div className="text-center py-12">
          <div className="rounded-lg border-2 border-dashed border-gray-300 p-12">
            <h2 className="text-2xl font-semibold mb-4">Get Started</h2>
            <p className="text-gray-600 mb-6">
              Sign in or create an account to access your trading dashboard and start using KepTrade.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <div className="text-sm text-gray-500">
                Use the Sign In or Sign Up buttons in the header above
              </div>
            </div>
          </div>
        </div>
      </SignedOut>

      <SignedIn>
        <div className="space-y-8">
          <UserWelcome />
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="rounded-lg border p-6">
              <h3 className="text-lg font-semibold mb-2">Trading Dashboard</h3>
              <p className="text-gray-600 mb-4">
                Access your personalized trading interface with real-time data.
              </p>
              <button className="w-full bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600">
                Open Dashboard
              </button>
            </div>
            
            <div className="rounded-lg border p-6">
              <h3 className="text-lg font-semibold mb-2">Portfolio</h3>
              <p className="text-gray-600 mb-4">
                View and manage your investment portfolio and holdings.
              </p>
              <button className="w-full bg-green-500 text-white py-2 px-4 rounded hover:bg-green-600">
                View Portfolio
              </button>
            </div>
            
            <div className="rounded-lg border p-6">
              <h3 className="text-lg font-semibold mb-2">Account Settings</h3>
              <p className="text-gray-600 mb-4">
                Manage your account preferences and security settings.
              </p>
              <button className="w-full bg-gray-500 text-white py-2 px-4 rounded hover:bg-gray-600">
                Settings
              </button>
            </div>
          </div>
          
          <div className="rounded-lg border p-6 bg-blue-50">
            <h3 className="text-lg font-semibold mb-2">🔐 Authentication Status</h3>
            <p className="text-gray-700">
              You are successfully authenticated with Clerk! This content is only visible to signed-in users.
            </p>
          </div>
        </div>
      </SignedIn>
    </div>
  );
}
