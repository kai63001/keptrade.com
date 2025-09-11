import Link from 'next/link'

export default function NotFound() {
  return (
    <html>
      <body className="min-h-screen overflow-hidden bg-black text-gray-100 font-mono relative">
        {/* Grid lines background */}
        <div className="absolute inset-0 z-0 opacity-10">
          {Array.from({ length: 50 }).map((_, i) => (
            <div key={`h-${i}`} className="absolute h-px w-full bg-green-500" style={{ top: `${i * 2}%` }}></div>
          ))}
          {Array.from({ length: 50 }).map((_, i) => (
            <div key={`v-${i}`} className="absolute w-px h-full bg-green-500" style={{ left: `${i * 2}%` }}></div>
          ))}
        </div>

        {/* Glitch effect for 404 */}
        <div className="absolute top-1/4 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10">
          <div className="text-[15rem] font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-red-500 to-red-800 relative animate-pulse">
            404
            <div className="absolute inset-0 text-[15rem] font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-red-600 to-red-900 animate-pulse" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 33%, 0 33%)', transform: 'translateX(-5px)' }}>
              404
            </div>
            <div className="absolute inset-0 text-[15rem] font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-red-400 to-red-700 animate-pulse" style={{ clipPath: 'polygon(0 66%, 100% 66%, 100% 100%, 0 100%)', transform: 'translateX(5px)' }}>
              404
            </div>
          </div>
        </div>

        {/* Status bar at top */}
        <div className="fixed top-0 left-0 right-0 bg-[#111] border-b border-green-900 p-2 flex justify-between items-center z-20">
          <div className="flex items-center">
            <div className="h-3 w-3 rounded-full bg-red-500 mr-1.5 animate-pulse"></div>
            <span className="text-red-400 text-xs uppercase tracking-widest">SYSTEM OFFLINE</span>
          </div>
          <div className="text-xs text-gray-500">
            Session ID: {Math.random().toString(36).substring(2, 10).toUpperCase()} | 
            Last Trade: {new Date().toISOString()}
          </div>
        </div>

        {/* Terminal window */}
        <div className="fixed bottom-10 left-1/2 transform -translate-x-1/2 w-[90%] max-w-3xl bg-black border border-green-900 rounded-md overflow-hidden z-20">
          <div className="bg-[#111] px-4 py-2 border-b border-green-900 flex justify-between items-center">
            <div className="text-green-500 text-sm">KEPTRADE TERMINAL</div>
            <div className="flex space-x-2">
              <div className="h-3 w-3 rounded-full bg-red-500"></div>
              <div className="h-3 w-3 rounded-full bg-yellow-500"></div>
              <div className="h-3 w-3 rounded-full bg-green-900"></div>
            </div>
          </div>
          <div className="p-4 font-mono text-sm">
            <div className="flex items-start">
              <span className="text-green-500 mr-2 font-bold">$</span>
              <span className="text-gray-300">locate_page <span className="text-yellow-500">--path</span> <span className="text-blue-400">&quot;  /current/url&quot;</span></span>
            </div>
            <div className="mt-2 text-red-400">
              ERROR: The page you are looking for doesn&apos;t exist or has been moved.
            </div>
            <div className="mt-3 flex items-start">
              <span className="text-green-500 mr-2 font-bold">$</span>
              <span className="text-gray-300">market_status <span className="text-yellow-500">--check</span></span>
            </div>
            <div className="mt-2 pl-4">
              <div className="grid grid-cols-4 gap-x-4 gap-y-2">
                <div className="text-gray-500">BTC/USD:</div>
                <div className="text-red-400">OFFLINE</div>
                <div className="text-gray-500">ETH/USD:</div>
                <div className="text-red-400">OFFLINE</div>
                <div className="text-gray-500">XRP/USD:</div>
                <div className="text-red-400">OFFLINE</div>
                <div className="text-gray-500">SOL/USD:</div>
                <div className="text-red-400">OFFLINE</div>
                <div className="text-gray-500">System:</div>
                <div className="text-red-400 col-span-3">MAINTENANCE MODE ACTIVE</div>
              </div>
            </div>
            <div className="mt-3 flex items-start">
              <span className="text-green-500 mr-2 font-bold">$</span>
              <span className="text-gray-300 animate-pulse">_</span>
            </div>
          </div>
        </div>

        {/* Return button */}
        <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-30">
          <Link 
            href="/"
            className="rounded-md bg-green-600 px-5 py-2 text-white hover:bg-green-500 transition-colors font-medium tracking-wide shadow-lg shadow-green-900/20 flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
            </svg>
            Return to Dashboard
          </Link>
        </div>

        {/* Floating market tickers */}
        <div className="fixed top-12 right-4 bg-black border border-green-900 p-3 rounded-md z-20 opacity-80">
          <div className="text-xs text-green-500 mb-2">MARKET SNAPSHOT</div>
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="text-gray-400 mr-4">BTC/USD</span>
              <span className="text-red-500">ERROR</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400 mr-4">ETH/USD</span>
              <span className="text-red-500">ERROR</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400 mr-4">XRP/USD</span>
              <span className="text-red-500">ERROR</span>
            </div>
          </div>
        </div>
      </body>
    </html>
  )
}