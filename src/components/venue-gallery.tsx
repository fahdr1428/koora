"use client";

import { useState } from "react";
import type { Venue } from "@/lib/types";
import { VenueScene } from "./venue-scene";

export function VenueGallery({ venue }: { venue: Venue }) {
  const [active, setActive] = useState(0);
  const image = venue.images[active];

  return (
    <div className="relative">
      <div className="relative h-56 overflow-hidden sm:h-80 lg:h-96">
        <VenueScene
          key={active}
          scene={image.scene}
          hue={venue.hue}
          uid={`hero-${venue.id}-${active}`}
          alt={image.alt}
          className="animate-rise h-full w-full"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--ink)] via-transparent to-transparent" />
      </div>

      {venue.images.length > 1 && (
        <div
          className="absolute bottom-3 right-3 flex gap-2 sm:bottom-4 sm:right-4"
          role="group"
          aria-label="Venue photos"
        >
          {venue.images.map((img, i) => {
            const current = i === active;
            return (
              <button
                key={img.scene + i}
                type="button"
                onClick={() => setActive(i)}
                aria-label={img.alt}
                aria-current={current ? "true" : undefined}
                className={`h-12 w-16 overflow-hidden rounded-lg border-2 transition-[border-color,transform] duration-200 sm:h-14 sm:w-20 ${
                  current
                    ? "border-brand"
                    : "border-white/45 opacity-75 hover:opacity-100 active:scale-95"
                }`}
              >
                <VenueScene
                  scene={img.scene}
                  hue={venue.hue}
                  uid={`thumb-${venue.id}-${i}`}
                  className="h-full w-full"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
