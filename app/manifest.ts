import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'OmniX',
    short_name: 'OmniX',
    description: 'PDF, video, image and face tools in one place.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f3f4ec',
    theme_color: '#f3f4ec',
    icons: [
      { src: '/brand/icon-192.png', type: 'image/png', sizes: '192x192' },
      { src: '/brand/icon-512.png', type: 'image/png', sizes: '512x512' },
      { src: '/brand/icon-mask.png', type: 'image/png', sizes: '512x512', purpose: 'maskable' },
    ],
  };
}
