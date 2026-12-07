"use client";

import Image from "next/image";
import { useState } from "react";
import { getOptimizedStorageUrl } from "@/lib/imageTransform";
import type { ListingImage } from "@/lib/types";

export function ListingGallery({
  images,
  judul,
}: {
  images: ListingImage[];
  judul: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="aspect-[4/3] rounded-[20px] bg-surface border border-line flex items-center justify-center text-muted">
        <i className="bi bi-image text-4xl" aria-hidden="true" />
      </div>
    );
  }

  const activeImage = images[activeIndex] ?? images[0];
  const isFirstImage = activeIndex === 0;
  const activeUrl = getOptimizedStorageUrl(activeImage.url, {
    width: 1080,
    quality: 80,
  });

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] rounded-[20px] overflow-hidden bg-surface border border-line">
        <Image
          key={activeUrl}
          src={activeUrl}
          alt={`${judul} - foto ${activeIndex + 1}`}
          fill
          quality={80}
          sizes="(max-width: 1024px) 100vw, 1080px"
          priority={isFirstImage}
          loading={isFirstImage ? undefined : "lazy"}
          className="object-contain bg-page"
        />
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
          {images.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Lihat foto ${idx + 1}`}
              className={`relative aspect-[4/3] rounded-[10px] overflow-hidden border-2 cursor-pointer transition-opacity duration-150 ${
                idx === activeIndex
                  ? "border-brand-600 opacity-100"
                  : "border-line opacity-80 hover:opacity-100"
              }`}
            >
              <Image
                src={getOptimizedStorageUrl(img.url, {
                  width: 320,
                  quality: 65,
                })}
                alt={`${judul} thumbnail ${idx + 1}`}
                fill
                quality={65}
                sizes="(max-width: 640px) 24vw, 160px"
                loading="lazy"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
