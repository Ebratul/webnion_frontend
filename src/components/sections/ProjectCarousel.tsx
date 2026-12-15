'use client';

import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, type PointerEvent, type MouseEvent } from 'react';
import type { Locale } from '@/i18n/config';
import { useOffscreen } from '@/lib/useOffscreen';
import type { Dictionary } from '@/i18n';
import type { Project } from '@/lib/types';
import { ProjectCard } from '../ui/ProjectCard';
import { RichText, plainText } from '../ui/RichText';

// One card every two seconds, sliding for part of that time so each card rests before the next move
const AUTOPLAY_MS = 4500;
const SLIDE_MS = 1100;
// The most cards visible at once. With more projects than this the row loops, using a second copy of the cards.
const MAX_VISIBLE = 3;

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

interface ProjectCarouselProps {
  locale: Locale;
  projects: Project[];
  viewLabel: string;
  exploreLabel: string;
  a11y: Dictionary['a11y'];
}

export const ProjectCarousel = ({ locale, projects, viewLabel, exploreLabel, a11y }: ProjectCarouselProps) => {
  const count = projects.length;
  const loops = count > MAX_VISIBLE;
  const scroller = useRef<HTMLUListElement>(null);
  const frame = useRef<number | null>(null);
  // Where the running animation will land, so quick repeated clicks add up instead of restarting from the same card
  const landing = useRef<number | null>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drag = useRef<{ x: number; left: number; pointer: number } | null>(null);
  const dragged = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [position, setPosition] = useState(0);
  const [maxPosition, setMaxPosition] = useState(Math.max(count - MAX_VISIBLE, 0));
  // Rows run on their own unless the visitor asks for reduced motion. There is no pause button, by the owner's choice:
  // the row also stops under the mouse and while a card has keyboard focus.
  const [still, setStill] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  // Sliding the row costs work on every frame, so it waits while the row is off screen
  const [offscreen, setOffscreen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useOffscreen(box, setOffscreen);

  const slideWidth = () => {
    const list = scroller.current;
    const first = list?.children[0];
    const second = list?.children[1];
    if (!list || !first || !second) return 0;
    // Measured between cards and converted out of the page zoom. offsetWidth rounds, and the error would add up along the row.
    const zoom = list.getBoundingClientRect().width / list.clientWidth || 1;
    return (second.getBoundingClientRect().left - first.getBoundingClientRect().left) / zoom;
  };

  useEffect(() => {
    const list = scroller.current;
    if (!list) return;
    const measure = () => {
      const width = slideWidth();
      if (width > 0) setMaxPosition(Math.round((list.scrollWidth - list.clientWidth) / width));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setStill(true);
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      if (settle.current) clearTimeout(settle.current);
    };
  }, []);

  // Native smooth scrolling has a fixed, quick speed, so the slide is timed here.
  // Scroll snapping would fight every frame and is switched off until the slide lands.
  const slideTo = (target: number, from: number) => {
    const list = scroller.current;
    if (!list) return;
    if (frame.current !== null) cancelAnimationFrame(frame.current);

    const width = slideWidth();
    const end = target * width;
    list.style.scrollSnapType = 'none';
    list.scrollLeft = from;
    landing.current = target;

    const finish = () => {
      list.scrollLeft = end;
      list.style.scrollSnapType = '';
      frame.current = null;
      landing.current = null;
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }

    let startTime: number | null = null;
    const step = (now: number) => {
      startTime ??= now;
      const progress = Math.min((now - startTime) / SLIDE_MS, 1);
      list.scrollLeft = from + (end - from) * easeInOutCubic(progress);
      if (progress < 1) frame.current = requestAnimationFrame(step);
      else finish();
    };
    frame.current = requestAnimationFrame(step);
  };

  const move = (delta: number) => {
    const list = scroller.current;
    const width = slideWidth();
    if (!list || !width) return;

    const last = Math.round((list.scrollWidth - list.clientWidth) / width);
    let from = list.scrollLeft;
    let target = (landing.current ?? Math.round(from / width)) + delta;

    if (loops) {
      // Both copies look identical, so stepping to the other copy at an edge cannot be seen
      if (target < 0) {
        target += count;
        from += count * width;
      } else if (target > last) {
        target -= count;
        from -= count * width;
      }
    } else {
      target = Math.min(Math.max(target, 0), last);
    }
    slideTo(target, from);
  };

  useEffect(() => {
    if (still || hovering || focused || dragging || offscreen || maxPosition === 0) return;
    const timer = setInterval(() => {
      // Cards travel right to left, which means scrolling forward through the row
      if (!document.hidden) move(1);
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
    // move only reads refs and values that are also dependencies here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still, hovering, focused, dragging, offscreen, maxPosition, count]);

  const onScroll = () => {
    const list = scroller.current;
    const width = slideWidth();
    if (!list || !width) return;
    const current = Math.round(list.scrollLeft / width);
    setPosition(loops ? current % count : current);

    // After a manual swipe to either end, step to the other copy so the row can keep going that way
    if (settle.current) clearTimeout(settle.current);
    if (!loops || frame.current !== null || drag.current) return;
    settle.current = setTimeout(() => {
      if (frame.current !== null) return;
      const at = Math.round(list.scrollLeft / width);
      if (at === 0) list.scrollLeft += count * width;
      else if (at >= count) list.scrollLeft -= count * width;
    }, 200);
  };

  const startDrag = (event: PointerEvent<HTMLUListElement>) => {
    dragged.current = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const list = event.currentTarget;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    landing.current = null;
    if (settle.current) clearTimeout(settle.current);
    list.style.scrollSnapType = 'none';
    drag.current = { x: event.clientX, left: list.scrollLeft, pointer: event.pointerId };
  };
  const moveDrag = (event: PointerEvent<HTMLUListElement>) => {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    if (!event.buttons) { endDrag(event); return; }
    const distance = event.clientX - current.x;
    if (!dragged.current && Math.abs(distance) < 5) return;
    if (!dragged.current) {
      dragged.current = true;
      setDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const list = event.currentTarget;
    const zoom = list.getBoundingClientRect().width / list.clientWidth || 1;
    list.scrollLeft = current.left - distance / zoom;
  };
  const endDrag = (event: PointerEvent<HTMLUListElement>) => {
    if (!drag.current) return;
    drag.current = null;
    setDragging(false);
    const list = event.currentTarget;
    const width = slideWidth();
    if (dragged.current && width) slideTo(Math.round(list.scrollLeft / width), list.scrollLeft);
    else list.style.scrollSnapType = '';
  };
  const suppressDragClick = (event: MouseEvent<HTMLUListElement>) => {
    if (!dragged.current) return;
    dragged.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  // The copy is decoration for the loop, so it is hidden from screen readers and the keyboard
  const cards = loops ? [...projects.map((project) => ({ project, copy: false })), ...projects.map((project) => ({ project, copy: true }))] : projects.map((project) => ({ project, copy: false }));

  return (
    <div
      ref={box}
      onPointerEnter={() => setHovering(true)}
      onPointerLeave={() => setHovering(false)}
      onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
    >
      <ul
        ref={scroller}
        onScroll={onScroll}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onPointerLeave={(event) => { if (!dragged.current) endDrag(event); }}
        onClickCapture={suppressDragClick}
        onDragStart={(event) => event.preventDefault()}
        className={`no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain select-none ${dragging ? "cursor-grabbing [&_a]:cursor-grabbing" : "cursor-grab"}`}
      >
        {cards.map(({ project, copy }) => (
          <li
            key={`${project.id}-${copy}`}
            aria-hidden={copy || undefined}
            className="w-[88%] shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
          >
            <ProjectCard
              project={project}
              href={`/${locale}/project/${project.slug}`}
              viewLabel={viewLabel}
              sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 82vw"
              heading="h3"
              skipFocus={copy}
            />
          </li>
        ))}
      </ul>

      {/* A link to every project on the left and the arrows on the right, on one line under the cards */}
      <div className="mt-6 flex items-center justify-between gap-2 sm:mt-10 sm:gap-4 border-t border-white/10 pt-6">
        <Link
          href={`/${locale}/project`}
          className="group inline-flex min-h-11 items-center gap-3 text-[0.9375rem] font-medium text-white transition-colors duration-200 hover:text-accent"
        >
          <RichText text={exploreLabel} />
          <span aria-hidden className="grid size-9 place-items-center rounded-full border border-white/20 transition-[background-color,border-color,transform] duration-300 group-hover:translate-x-1 group-hover:border-primary group-hover:bg-primary group-hover:text-white motion-reduce:group-hover:translate-x-0">
            <ArrowRight className="size-4" />
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => move(-1)}
            disabled={!loops && position === 0}
            aria-label={plainText(a11y.previous)}
            className="grid size-11 place-items-center rounded-full bg-primary text-white transition-colors duration-200 hover:bg-primary-hover disabled:opacity-40"
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            disabled={!loops && position >= maxPosition}
            aria-label={plainText(a11y.next)}
            className="grid size-11 place-items-center rounded-full bg-primary text-white transition-colors duration-200 hover:bg-primary-hover disabled:opacity-40"
          >
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
