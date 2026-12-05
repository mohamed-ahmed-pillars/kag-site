"use client";

import * as React from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Newspaper, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { isAnnouncementActive, type Announcement } from "@/lib/announcements";

const ROTATE_MS = 6000;
const SHOW_DELAY_MS = 1500;
const SWIPE_PX = 50;

const noSubscribe = () => () => {};

/**
 * Floating "What's new" card in the bottom corner. Shows news articles for one
 * month after their date, rotates through them automatically (pauses on hover/focus)
 * and by arrows, dots or swipe. Closing hides it while browsing the site; it comes
 * back on the next page load. Renders nothing when there is nothing to show.
 */
export function NewsAnnouncements({ posts }: { posts: Announcement[] }) {
  const t = useTranslations("announcement");
  const rtl = useLocale() === "ar";
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();

  // false on the server and during hydration: the card depends on today's date, so it renders in the browser only
  const isClient = React.useSyncExternalStore(noSubscribe, () => true, () => false);
  // Kept while navigating inside the site (the layout stays mounted); a page refresh resets it
  const [closed, setClosed] = React.useState(false);

  // Keep form pages (quote requests, contact) free of the floating card: it could cover their buttons
  const onFormPage = pathname.startsWith("/rfq") || pathname.startsWith("/contact");

  const items = React.useMemo(() => {
    if (!isClient || closed || onFormPage) return [];
    const now = new Date();
    return posts.filter(
      (p) =>
        isAnnouncementActive(p.date, now) &&
        pathname !== `/news/${p.slug}`, // no need to announce the article being read
    );
  }, [isClient, closed, onFormPage, posts, pathname]);

  const [ready, setReady] = React.useState(false);
  const [index, setIndex] = React.useState(0);
  const [direction, setDirection] = React.useState(1);
  const [paused, setPaused] = React.useState(false);
  const dragged = React.useRef(false);

  React.useEffect(() => {
    const id = setTimeout(() => setReady(true), SHOW_DELAY_MS);
    return () => clearTimeout(id);
  }, []);

  const count = items.length;
  const current = count ? items[index % count] : undefined;

  const go = React.useCallback(
    (step: number) => {
      if (count < 2) return;
      setDirection(step);
      setIndex((i) => (((i + step) % count) + count) % count);
    },
    [count],
  );

  // Automatic rotation (off for reduced-motion users; paused on hover / keyboard focus)
  React.useEffect(() => {
    if (!ready || paused || reducedMotion || count < 2) return;
    const id = setInterval(() => go(1), ROTATE_MS);
    return () => clearInterval(id);
  }, [ready, paused, reducedMotion, count, go]);

  const close = () => setClosed(true);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const dx = info.offset.x * (rtl ? -1 : 1);
    if (dx < -SWIPE_PX) go(1);
    else if (dx > SWIPE_PX) go(-1);
    dragged.current = Math.abs(info.offset.x) > 5;
  };

  // Slide direction follows reading direction
  const slide = direction * (rtl ? -1 : 1);
  const offset = reducedMotion ? 0 : 40;
  const isHome = pathname === "/";

  return (
    <AnimatePresence>
      {ready && current && (
        <motion.aside
          aria-label={t("heading")}
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.98 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
          className={cn(
            "fixed end-4 z-40 w-[calc(100vw-2rem)] max-w-[400px] overflow-hidden rounded-2xl",
            "border border-primary/10 bg-card/95 shadow-2xl shadow-primary/20 backdrop-blur-md",
            "lg:end-6 lg:w-[380px]",
            // the home page has a floating pill at the bottom centre: sit above it until the screen is wide enough
            isHome ? "bottom-[104px] xl:bottom-6" : "bottom-4 lg:bottom-6",
          )}
        >
          <div className="flex items-center justify-between gap-2 border-b border-primary/10 px-4 py-2">
            <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <Newspaper className="size-4" aria-hidden="true" />
              {t("heading")}
              {count > 1 && (
                <span className="font-normal normal-case tracking-normal text-foreground/50">
                  {(index % count) + 1}/{count}
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={close}
              aria-label={t("close")}
              className="-me-1.5 rounded-full p-1.5 text-foreground/60 transition-colors hover:bg-primary/10 hover:text-primary"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="relative overflow-hidden" aria-live={paused ? "polite" : "off"}>
            <AnimatePresence mode="wait" initial={false} custom={slide}>
              <motion.div
                key={current.slug}
                custom={slide}
                variants={{
                  enter: (d: number) => ({ x: offset * d, opacity: 0 }),
                  center: { x: 0, opacity: 1 },
                  exit: (d: number) => ({ x: -offset * d, opacity: 0 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.25, ease: "easeOut" }}
                drag={count > 1 ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.25}
                onDragStart={() => {
                  dragged.current = true;
                  setPaused(true);
                }}
                onDragEnd={onDragEnd}
                className="touch-pan-y"
              >
                <Link
                  href={`/news/${current.slug}`}
                  draggable={false}
                  onClickCapture={(e) => {
                    // a swipe should change the slide, not open the article
                    if (dragged.current) e.preventDefault();
                    dragged.current = false;
                  }}
                  className="group flex gap-3 p-3 sm:block sm:p-0"
                >
                  {current.image && (
                    <div className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-xl sm:aspect-video sm:w-full sm:rounded-none">
                      <Image
                        src={current.image}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 380px, (min-width: 640px) 400px, 112px"
                        draggable={false}
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="min-w-0 sm:px-5 sm:py-4">
                    {current.label && (
                      <Badge variant="secondary" className="w-fit">
                        {current.label}
                      </Badge>
                    )}
                    <h3 className="mt-2 line-clamp-2 font-heading text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-lg">
                      {current.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-foreground/70 max-sm:hidden">
                      {current.excerpt}
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary">
                      {t("read")}
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>

          {count > 1 && (
            <div className="flex items-center justify-between border-t border-primary/10 px-2 py-1.5">
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label={t("prev")}
                className="rounded-full p-1.5 text-foreground/60 transition-colors hover:bg-primary/10 hover:text-primary"
              >
                <ChevronLeft className="size-4 rtl:rotate-180" />
              </button>
              <div className="flex items-center gap-1.5">
                {items.map((p, i) => {
                  const active = i === index % count;
                  return (
                    <button
                      key={p.slug}
                      type="button"
                      onClick={() => {
                        setDirection(i > index % count ? 1 : -1);
                        setIndex(i);
                      }}
                      aria-label={t("goTo", { n: i + 1 })}
                      aria-current={active}
                      className={cn(
                        "h-1.5 rounded-full transition-all duration-300",
                        active ? "w-5 bg-primary" : "w-1.5 bg-primary/25 hover:bg-primary/50",
                      )}
                    />
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label={t("next")}
                className="rounded-full p-1.5 text-foreground/60 transition-colors hover:bg-primary/10 hover:text-primary"
              >
                <ChevronRight className="size-4 rtl:rotate-180" />
              </button>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
