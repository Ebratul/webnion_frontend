'use client';

import NextImage, { type ImageProps } from 'next/image';
import { useState } from 'react';

type Props = ImageProps & { fallbackSrc?: string };

// Use the optimizer only for the configured hosts. Other public image URLs can still be
// displayed directly, rather than crashing the entire page because of a hostname mismatch.
const optimizable = (src: ImageProps['src']) => {
  if (typeof src !== 'string') return true;
  if (src.startsWith('/') && !src.startsWith('//')) return !/\.svg(?:[?#]|$)/i.test(src);
  try {
    const url = new URL(src);
    return url.protocol === 'https:' && !url.port &&
      (url.hostname === 'res.cloudinary.com' || url.hostname.endsWith('.public.blob.vercel-storage.com') ||
        (url.hostname === 'webnion.com' && url.pathname.startsWith('/public/uploads/')));
  } catch { return false; }
};

const allowedSource = (src: ImageProps['src']) => {
  if (typeof src !== 'string') return true;
  return /^\/(?![\/\\])/.test(src) || /^https?:\/\//i.test(src) || /^data:image\//i.test(src);
};

// Preserve previously cached optimized images; if that request fails, try the original URL,
// then the appropriate bundled default (if supplied). Never substitute a different client's work.
const SafeImageAttempt = ({ fallbackSrc, src, unoptimized, onError, ...props }: Props) => {
  const [attempt, setAttempt] = useState(0);
  const candidates: { src: ImageProps['src']; direct: boolean }[] = [];
  if (src && allowedSource(src)) {
    const direct = Boolean(unoptimized) || !optimizable(src);
    candidates.push({ src, direct });
    if (!direct) candidates.push({ src, direct: true });
  }
  if (fallbackSrc && fallbackSrc !== src && allowedSource(fallbackSrc)) candidates.push({ src: fallbackSrc, direct: true });
  const selected = candidates[attempt];

  if (!selected) {
    // Keep the actual image element and its responsive dimensions; no fake client/project
    // photos. The single transparent pixel never needs a network request.
    return <NextImage
      {...props}
      src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
      unoptimized
      alt={props.alt ? `${props.alt} (image unavailable)` : ''}
      data-media-unavailable
      style={{ ...props.style, backgroundColor: 'var(--surface-2, #e5e7eb)' }}
    />;
  }

  return <NextImage
    {...props}
    key={attempt}
    src={selected.src}
    unoptimized={selected.direct}
    onError={(event) => {
      onError?.(event);
      setAttempt((current) => current === attempt ? current + 1 : current);
    }}
  />;
};

export default function SafeImage(props: Props) {
  const key = typeof props.src === 'string' ? props.src : props.src && ('src' in props.src ? props.src.src : props.src.default.src);
  return <SafeImageAttempt key={String(key) + '|' + (props.fallbackSrc ?? '')} {...props} />;
}
