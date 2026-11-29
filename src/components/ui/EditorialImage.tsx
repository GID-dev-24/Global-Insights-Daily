'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { MediaAsset } from '@/types/editorial';

interface EditorialImageProps {
  asset: MediaAsset;
  sizes: string;
  priority?: boolean;
  eager?: boolean;
  className?: string;
  fill?: boolean;
}

export function EditorialImage({
  asset,
  sizes,
  priority = false,
  eager = false,
  className = 'object-cover',
  fill = true,
}: EditorialImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = failedSrc === asset.url ? asset.fallbackUrl : asset.url;
  const loadMode = priority || eager ? 'eager' : 'lazy';

  const handleError = () => {
    if (src !== asset.fallbackUrl) {
      setFailedSrc(asset.url);
    }
  };

  if (fill) {
    return (
      <Image
        src={src}
        alt={asset.alt}
        fill
        sizes={sizes}
        preload={priority}
        loading={loadMode}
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
      preload={priority}
      loading={loadMode}
      onError={handleError}
      className={className}
    />
  );
}
