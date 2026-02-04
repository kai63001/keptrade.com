import Link from 'next/link';

/**
 * Renders a full-page 404 (Not Found) UI with a message and a link back to the dashboard.
 *
 * @returns A React element containing the 404 heading, explanatory text, and a navigation link to "/".
 */
export default function NotFound() {
  return (
    <html>
      <body className="min-h-screen bg-white dark:bg-neutral-950 flex items-center justify-center">
        <div className="text-center px-4">
          <div className="mb-8">
            <h1 className="text-9xl font-light text-neutral-900 dark:text-white mb-6">
              404
            </h1>
            <h2 className="text-2xl font-medium text-neutral-700 dark:text-neutral-300 mb-4">
              Page Not Found
            </h2>
            <p className="text-neutral-500 dark:text-neutral-400 text-lg max-w-md mx-auto leading-relaxed">
              The page you are looking for doesn&apos;t exist or has been moved.
            </p>
          </div>
          
          <Link 
            href="/"
            className="inline-flex items-center px-8 py-3 text-base font-medium border border-neutral-300 dark:border-neutral-700 rounded-md text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors"
          >
            Return to Dashboard
          </Link>
        </div>
      </body>
    </html>
  );
}