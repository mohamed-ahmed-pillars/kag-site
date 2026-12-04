"use client";

import * as React from "react";

type LazyVideoProps = Omit<
  React.ComponentPropsWithoutRef<"video">,
  "src" | "autoPlay" | "preload"
> & {
  src: string;
  /** Start downloading once the video is this close to the viewport. */
  rootMargin?: string;
};

/**
 * Muted, looping background video that downloads only when it nears the
 * viewport, plays while visible and pauses when scrolled away.
 * For videos below the fold; above-the-fold heroes use <video> directly.
 */
export function LazyVideo({ src, rootMargin = "200px", ...props }: LazyVideoProps) {
  const ref = React.useRef<HTMLVideoElement>(null);
  const [inView, setInView] = React.useState(false);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setLoaded(true);
      },
      { rootMargin },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [rootMargin]);

  React.useEffect(() => {
    const v = ref.current;
    if (!v || !loaded) return;
    if (inView) v.play().catch(() => {});
    else v.pause();
  }, [inView, loaded]);

  return (
    <video
      ref={ref}
      src={loaded ? src : undefined}
      preload={loaded ? "auto" : "none"}
      muted
      loop
      playsInline
      {...props}
    />
  );
}
