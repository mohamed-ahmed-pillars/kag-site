import { promises as fs } from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { routing, type Locale } from '@/i18n/routing';

export type NewsPost = {
  slug: string;
  title: string;
  date: string;
  /** Optional "HH:MM" (quoted in frontmatter) to order articles published on the same date. */
  time?: string;
  excerpt: string;
  label: string;
  image: string;
  author?: string;
  /** Show in the floating "What's new" card for a month after `date`. Set `announce: false` in frontmatter to opt out. */
  announce: boolean;
};

export async function listNewsPosts(locale: Locale): Promise<NewsPost[]> {
  const safeLocale = (routing.locales as readonly string[]).includes(locale)
    ? locale
    : routing.defaultLocale;
  const dir = path.join(process.cwd(), 'src', 'content', 'news', safeLocale);
  let files: string[];
  try {
    files = await fs.readdir(dir);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw err;
  }
  const posts: NewsPost[] = [];
  for (const name of files) {
    if (!name.endsWith('.mdx')) continue;
    const raw = await fs.readFile(path.join(dir, name), 'utf-8');
    const { data } = matter(raw);
    posts.push({
      slug: name.replace(/\.mdx$/, ''),
      title: String(data.title ?? ''),
      date: typeof data.date === 'string' ? data.date : '',
      time: typeof data.time === 'string' && /^\d{1,2}:\d{2}$/.test(data.time) ? data.time.padStart(5, '0') : undefined,
      excerpt: String(data.excerpt ?? ''),
      label: String(data.label ?? ''),
      image: String(data.image ?? ''),
      author: data.author ? String(data.author) : undefined,
      announce: data.announce !== false,
    });
  }
  // Newest first: by date, then time; slug as a final tie-break so the order never depends on the file system
  const key = (p: NewsPost) => `${p.date}T${p.time ?? '00:00'}`;
  return posts.sort((a, b) => key(b).localeCompare(key(a)) || a.slug.localeCompare(b.slug));
}
