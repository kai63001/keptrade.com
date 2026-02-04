import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';
 
const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // Image optimization for Cloudflare
  images: {
    // For Cloudflare Pages, we can use unoptimized mode
    // or configure Cloudflare Image Resizing
    unoptimized: false,
    formats: ['image/webp', 'image/avif'],
  },
  
  // // Output configuration for Workers
  // output: 'standalone', // Enable standalone output for better Workers compatibility
  
  // Compression settings
  compress: true,
};

export default withNextIntl(nextConfig);
