/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
  transpilePackages: [
    'react-leaflet-cluster',
    'react-leaflet',
    '@react-leaflet/core',
  ],
  experimental: {
    esmExternals: 'loose',
  },
  async headers() {
    return [
      {
        source: '/embed/mapa',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'ALLOWALL',
          },
          {
            key: 'Content-Security-Policy',
            value: 'frame-ancestors *',
          },
        ],
      },
    ]
  },
}

export default nextConfig
