'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CATEGORY_THUMB_HEIGHT,
  CATEGORY_THUMB_WIDTH,
  DEFAULT_CATEGORY_CARD_IMAGE,
  resolveCategoryDisplayImage,
} from '@/lib/category-display-image';
import type { RecordRow } from '@/lib/types';

type CategoryThumbnailProps = {
  category?: RecordRow;
  alt: string;
  className?: string;
  srcOverride?: string;
};

export default function CategoryThumbnail({ category, alt, className = '', srcOverride }: CategoryThumbnailProps) {
  const initial = srcOverride?.trim() || (category ? resolveCategoryDisplayImage(category) : '');
  const [src, setSrc] = useState(initial);

  useEffect(() => {
    setSrc(initial);
  }, [initial]);

  const onError = useCallback(() => {
    try {
      if (src !== DEFAULT_CATEGORY_CARD_IMAGE) {
        setSrc(DEFAULT_CATEGORY_CARD_IMAGE);
      }
    } catch {
      // never throw into error boundary
    }
  }, [src]);

  if (!src) {
    return <div className={`h-full w-full bg-gray-100 ${className}`.trim()} aria-hidden />;
  }

  return (
    <img
      src={src}
      alt={alt}
      width={CATEGORY_THUMB_WIDTH}
      height={CATEGORY_THUMB_HEIGHT}
      loading="lazy"
      className={`h-full w-full object-cover ${className}`.trim()}
      onError={onError}
    />
  );
}
