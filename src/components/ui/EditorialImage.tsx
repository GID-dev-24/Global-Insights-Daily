'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { MediaAsset } from '@/types/editorial';

export type EditorialImageVariant = 'thumbnail' | 'card' | 'body' | 'hero' | 'original';

interface EditorialImageProps {
  asset: MediaAsset;
  sizes: string;
  priority?: boolean;
  eager?: boolean;
  className?: string;
  fill?: boolean;
  variant?: EditorialImageVariant;
  quality?: number;
}

function selectPreferredAssetUrl(asset: MediaAsset, variant: EditorialImageVariant): string {
  const v = asset.variants;
  if (!v) return asset.url;

  if (variant === 'thumbnail') {
    return v.card || v.thumbnail || v.medium || v.mediumLarge || asset.url;
  }
  if (variant === 'card') {
    return v.card || v.mediumLarge || v.medium || v.large || asset.url;
  }
  if (variant === 'body') {
    return v.body || v.large || v.mediumLarge || asset.url;
  }
  if (variant === 'hero') {
    return v.featured || v.large || asset.url;
  }
  return asset.url;
}

export function EditorialImage({
  asset,
  sizes,
  priority = false,
  eager = false,
  className = 'object-cover',
  fill = true,
  variant = 'original',
  quality = 75,
}: EditorialImageProps) {
  const preferredUrl = selectPreferredAssetUrl(asset, variant);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src =
    failedSrc === preferredUrl
      ? preferredUrl !== asset.url
        ? asset.url
        : asset.fallbackUrl
      : failedSrc === asset.url
        ? asset.fallbackUrl
        : preferredUrl;
  const loadMode = priority || eager ? 'eager' : 'lazy';

  const handleError = () => {
    if (src === preferredUrl && preferredUrl !== asset.url) {
      setFailedSrc(preferredUrl);
    } else if (src !== asset.fallbackUrl) {
      setFailedSrc(asset.url);
    }
  };

  if (fill) {
    return (
      <Image
        src={src}
        alt={asset.alt}
        fill
        quality={quality}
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
      quality={quality}
      sizes={sizes}
      preload={priority}
      loading={loadMode}
      onError={handleError}
      className={className}
    />
  );
}
