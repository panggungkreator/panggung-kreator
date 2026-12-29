import type { NextConfig } from "next";
import { DEFAULT_ADMIN_URL, PUBLIC_ROOT_DOMAIN } from "./lib/utils/url";

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [65, 75],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 420, 480],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },
  env: {
    USERNAME_ADMIN: process.env.USERNAME_ADMIN || process.env.NEXT_PUBLIC_USERNAME_ADMIN || "adminpangkreas",
    NEXT_PUBLIC_USERNAME_ADMIN: process.env.NEXT_PUBLIC_USERNAME_ADMIN || process.env.USERNAME_ADMIN || "adminpangkreas",
  },
  async headers() {
    return [
      {
        source: "/:section(admin|myprofile|absensi|form|login|register|forgot-password|reset-password|registration|preview-email)/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/akademi/dashboard/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/admin/:path*',
        has: [{ type: 'host', value: `(?:www\\.)?${PUBLIC_ROOT_DOMAIN.replaceAll('.', '\\.')}` }],
        destination: `${DEFAULT_ADMIN_URL}/:path*`,
        permanent: false,
      },
      {
        source: '/checkout',
        destination: '/registration',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

