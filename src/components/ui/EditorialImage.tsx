'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { MediaAsset } from '@/types/editorial';

interface EditorialImageProps {
  asset: MediaAsset;
  sizes: string;
  priority?: boolean;
  className?: string;
  fill?: boolean;
}

export function EditorialImage({
  asset,
  sizes,
  priority = false,
  className = 'object-cover',
  fill = true,
}: EditorialImageProps) {
  const [src, setSrc] = useState(asset.url);

  const handleError = () => {
    if (src !== asset.fallbackUrl) {
      setSrc(asset.fallbackUrl);
    }
  };

  if (fill) {
    return (
      <Image
        src={src}
        alt={asset.alt}
        fill
        sizes={sizes}
        priority={priority}
        loading={priority ? undefined : 'lazy'}
        onError={handleError}
        className={className}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={asset.alt}
      width={asset.width}
      height={asset.height}
      sizes={sizes}
      priority={priority}
      loading={priority ? undefined : 'lazy'}
      onError={handleError}
      className={className}
    />
  );
}
