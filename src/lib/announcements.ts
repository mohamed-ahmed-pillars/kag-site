// Shared by the server (layout) and the client (announcement card): no Node APIs here.

export type Announcement = {
  slug: string;
  title: string;
  excerpt: string;
  label: string;
  image: string;
  /** Article date, YYYY-MM-DD */
  date: string;
};

/** An article is announced from its date until one calendar month later. */
export function announcementWindow(date: string): { start: Date; end: Date } | null {
  const start = new Date(`${date}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(start);
  end.setMonth(end.getMonth() + 1);
  return { start, end };
}

export function isAnnouncementActive(date: string, now: Date): boolean {
  const w = announcementWindow(date);
  return !!w && now >= w.start && now < w.end;
}
