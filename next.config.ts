import type { NextConfig } from 'next';
import createMDX from '@next/mdx';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const withMDX = createMDX({
  extension: /\.mdx?$/,
  options: {
    remarkPlugins: [['remark-frontmatter', { type: 'yaml', marker: '-' }], ['remark-gfm', {}]],
    rehypePlugins: [],
  },
});

// Browser cache for media in /public (Next serves them with max-age=0 by default).
// When you replace a file, give it a new name or visitors may see the old one for up to 7 days.
const MEDIA_CACHE = 'public, max-age=604800, stale-while-revalidate=86400';

const nextConfig: NextConfig = {
  output: 'standalone',
  pageExtensions: ['ts', 'tsx', 'md', 'mdx'],
  allowedDevOrigins: ['192.168.1.101', '192.168.1.*'],
  images: {
    // Keep optimized (resized/WebP) images for 7 days instead of the 4-hour default
    minimumCacheTTL: 604800,
  },
  async headers() {
    return [
      {
        source: '/:all*.(mp4|webm|png|jpg|jpeg|webp|avif|gif|svg|ico)',
        headers: [{ key: 'Cache-Control', value: MEDIA_CACHE }],
      },
    ];
  },
};

export default withNextIntl(withMDX(nextConfig));
