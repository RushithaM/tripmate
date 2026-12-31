"use client";

import type { Cover, Photo } from "@tripmate/shared";
import { useState } from "react";
import { useRemovePhoto } from "@/lib/api";
import { generalPhotos } from "@/lib/general-photos";
import { smallerPhoto } from "@/lib/wikipedia";
import { ErrorNote, icons } from "./ui";

export const coverNames: Record<Cover, string> = { beach: "Beach", palace: "City", hills: "Hills", forest: "Forest", mountains: "Mountains" };
export const coverIcons: Record<Cover, string> = { beach: icons.beach, palace: icons.city, hills: icons.hills, forest: icons.forest, mountains: icons.mountains };
const coverArt: Record<Cover, string> = { beach: "goa", palace: "jaipur", hills: "munnar", forest: "nature", mountains: "ladakh" };
export const artOfCover = (cover: Cover) => `/art/${coverArt[cover]}.svg`;

// Checked in order: "Breakfast and check out" is about the hotel, "Lunch by the beach" about food.
const kinds: [string, RegExp][] = [
  ["stay", /\b(check[ -]?(in|out)|hotel|hostel|resort|homestay|airbnb|villa|rest)\b/i],
  ["food", /\b(breakfast|brunch|lunch|dinner|caf[eé]|coffee|restaurant|food|eat|bar|drinks?|snacks?|thali|biryani|bakery)\b/i],
  ["travel", /\b(train|flight|fly|bus|drive|airport|railway|ferry|taxi|cab|road trip)\b/i],
  ["beach", /\b(beach|island|sea|surf|boat|cruise|snorkel\w*|scuba|dive)\b/i],
  ["nature", /\b(gardens?|lake|river|falls|waterfall|trek|hike|park|forest|valley|hills?|mountain|peak|dunes|dam|view ?point|point|sunset|sunrise|safari|camp\w*|la)\b/i],
];
const kindWords: Record<string, { word: string; icon: string }> = {
  stay: { word: "Stay", icon: icons.bed },
  food: { word: "Food", icon: icons.food },
  travel: { word: "Travel", icon: icons.train },
  beach: { word: "Beach", icon: icons.beach },
  nature: { word: "Outdoors", icon: icons.mountains },
  sight: { word: "Sightseeing", icon: icons.camera },
};
/** What kind of stop this is, guessed from its name. */
export const kindOfPlace = (name: string) => kindWords[kindOf(name)]!;

const search = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
export const mapOfPlace = (name: string, tripPlace: string) => search(`${name}, ${tripPlace}`);
/** One day's places as a route in Google Maps. Meals, hotels and journeys rarely name a real place, so they are left out. */
export function mapOfDay(names: string[], tripPlace: string): string {
  const real = names.filter((name) => ["beach", "nature", "sight"].includes(kindOf(name))).map((name) => `${name}, ${tripPlace}`);
  if (real.length === 0) return search(tripPlace);
  if (real.length === 1) return search(real[0]!);
  const between = real.slice(1, -1).slice(0, 9);
  const route = new URLSearchParams({ api: "1", origin: real[0]!, destination: real.at(-1)!, ...(between.length > 0 ? { waypoints: between.join("|") } : {}) });
  return `https://www.google.com/maps/dir/?${route}`;
}

const kindOf = (name: string) => kinds.find(([, words]) => words.test(name))?.[0] ?? "sight";
/** The drawing for a place without a photo, guessed from its name. */
export const artOfPlace = (name: string) => `/art/${kindOf(name)}.svg`;

/**
 * The photo to show for a place. Meals, hotels and journeys have no page of their own, so they get
 * a general photo. Anything else without a photo shows the trip's.
 */
export const photoOfPlace = (stop: { name: string; photo: Photo | null }, tripPhoto: Photo | null): Photo | null =>
  stop.photo ?? generalPhotos[kindOf(stop.name)] ?? tripPhoto;

/** A place's photo, or its drawing when there is no photo or it won't load. */
export function Picture({
  photo,
  art,
  small = false,
  first = false,
  className = "",
}: {
  photo: Photo | null;
  art: string;
  small?: boolean;
  /** The main picture on the screen, loaded before anything else. The rest wait until they are near. */
  first?: boolean;
  className?: string;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  const [ready, setReady] = useState<string | null>(null);
  const src = photo && broken !== photo.url ? (small ? smallerPhoto(photo.url) : photo.url) : art;
  return (
    <span className={`block shrink-0 overflow-hidden ${ready === src ? "" : "photo-waiting"} ${className}`}>
      <img
        key={src}
        // A kept copy can finish before React listens for it.
        ref={(img) => {
          if (img?.complete && img.naturalWidth > 0) setReady(src);
        }}
        src={src}
        alt=""
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : "auto"}
        decoding="async"
        onLoad={() => setReady(src)}
        onError={() => src !== art && setBroken(photo!.url)}
        className={`size-full object-cover transition-opacity duration-300 ${ready === src ? "opacity-100" : "opacity-0"}`}
      />
    </span>
  );
}

export function Credit({ photo }: { photo: Photo }) {
  const link = "font-semibold text-label underline hover:text-ink";
  return (
    <>
      <a href={photo.page} target="_blank" rel="noreferrer" className={link}>
        Photo
      </a>{" "}
      by {photo.author},{" "}
      {photo.licenseUrl ? (
        <a href={photo.licenseUrl} target="_blank" rel="noreferrer" className={link}>
          {photo.license}
        </a>
      ) : (
        photo.license
      )}
    </>
  );
}

/** The licences ask for credit wherever the photos are shown. */
export function PhotoCredits({ items }: { items: { name: string; photo: Photo | null }[] }) {
  const shown = items.filter((item, i) => item.photo && items.findIndex((other) => other.photo?.page === item.photo!.page) === i);
  if (shown.length === 0) return null;
  return (
    <details className="text-[13px] text-muted">
      <summary className="flex min-h-11 w-fit cursor-pointer items-center underline">Photo credits</summary>
      <ul className="flex flex-col gap-2 pb-2">
        {shown.map(({ name, photo }) => (
          <li key={photo!.page} className="break-words">
            {name}: <Credit photo={photo!} />
          </li>
        ))}
      </ul>
    </details>
  );
}

/** The photo at the top of an edit screen. The organiser can drop one that shows the wrong place. */
export function EditPhoto({ tripId, stopId, name, photo, shown, art, className }: { tripId: string; stopId: string | null; name: string; photo: Photo | null; shown: Photo | null; art: string; className: string }) {
  const remove = useRemovePhoto(tripId, stopId);
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Picture photo={shown} art={art} first className={`leaf w-full ${className}`} />
        {photo && (
          <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(name)} className="absolute top-0 right-0 min-h-11 cursor-pointer rounded-full bg-white px-4 text-[13px] font-semibold shadow-card hover:bg-soft disabled:opacity-60">
            Remove photo
          </button>
        )}
      </div>
      <ErrorNote error={remove.error} />
    </div>
  );
}
