"use client";

import type { Category, Cover, Photo } from "@tripmate/shared";
import { useState } from "react";
import { useRemovePhoto } from "@/lib/api";
import { generalPhotos } from "@/lib/general-photos";
import { smallerPhoto, widerPhoto } from "@/lib/wikipedia";
import { ErrorNote, icons } from "./ui";

export const coverNames: Record<Cover, string> = { beach: "Beach", palace: "City", hills: "Hills", forest: "Forest", mountains: "Mountains" };
export const coverIcons: Record<Cover, string> = { beach: icons.beach, palace: icons.city, hills: icons.hills, forest: icons.forest, mountains: icons.mountains };
const coverArt: Record<Cover, string> = { beach: "goa", palace: "jaipur", hills: "munnar", forest: "nature", mountains: "ladakh" };
export const artOfCover = (cover: Cover) => `/art/${coverArt[cover]}.svg`;

// Checked in order: "Breakfast and check out" is about the hotel, "Lunch by the beach" about food.
const kinds: [Category, RegExp][] = [
  ["stay", /\b(check[ -]?(in|out)|hotel|hostel|resort|homestay|airbnb|villa|rest)\b/i],
  ["food", /\b(breakfast|brunch|lunch|dinner|caf[eé]|coffee|restaurant|food|eat|bar|drinks?|snacks?|thali|biryani|bakery)\b/i],
  ["travel", /\b(train|flight|fly|bus|drive|airport|scooter|bike|railway|ferry|taxi|cab|road trip)\b/i],
  ["beach", /\b(beach|island|sea|surf|boat|cruise|snorkel\w*|scuba|dive)\b/i],
  ["nature", /\b(gardens?|lake|river|falls|waterfall|trek|hike|park|forest|valley|hills?|mountain|peak|dunes|dam|view ?point|point|sunset|sunrise|safari|camp\w*|la)\b/i],
];
export const kindWords: Record<Category, { word: string; icon: string }> = {
  stay: { word: "Stay", icon: icons.bed },
  food: { word: "Food", icon: icons.food },
  travel: { word: "Travel", icon: icons.train },
  beach: { word: "Beach", icon: icons.beach },
  nature: { word: "Outdoors", icon: icons.mountains },
  sight: { word: "Sightseeing", icon: icons.camera },
};
type Place = { name: string; category?: Category | null };
/** What kind of stop this is: what the organiser picked, or a guess from its name. */
const kindOf = (place: Place): Category => place.category ?? kinds.find(([, words]) => words.test(place.name))?.[0] ?? "sight";

// Checked before the kinds above, because these say more than "Travel" or "Beach".
const exactIcons: [string, RegExp][] = [
  [icons.plane, /\b(flight|fly|plane|airport|arrive)\b/i],
  [icons.boat, /\b(boat|cruise|ferry|sail\w*|kayak\w*)\b/i],
  [icons.scooter, /\b(scooter|scooty|bike|motorbike)\b/i],
];
const exactIcon = (name: string) => exactIcons.find(([, words]) => words.test(name))?.[0];
/** The icon for a stop on the plan. */
export const iconOfPlace = (place: Place) => (place.category ? undefined : exactIcon(place.name)) ?? kindWords[kindOf(place)].icon;
/** The icon for a cost or a document, or `otherwise` when its name doesn't say what it is. */
export const iconOfThing = (name: string, otherwise: string) => exactIcon(name) ?? (kinds.some(([, words]) => words.test(name)) ? kindWords[kindOf({ name })].icon : otherwise);
export const wordOfPlace = (place: Place) => kindWords[kindOf(place)].word;

const search = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
export const mapOfPlace = (name: string, tripPlace: string) => search(`${name}, ${tripPlace}`);
/** One day's places as a route in Google Maps. Meals, hotels and journeys rarely name a real place, so they are left out. */
export function mapOfDay(places: Place[], tripPlace: string): string {
  const real = places.filter((place) => ["beach", "nature", "sight"].includes(kindOf(place))).map(({ name }) => `${name}, ${tripPlace}`);
  if (real.length === 0) return search(tripPlace);
  if (real.length === 1) return search(real[0]!);
  const between = real.slice(1, -1).slice(0, 9);
  const route = new URLSearchParams({ api: "1", origin: real[0]!, destination: real.at(-1)!, ...(between.length > 0 ? { waypoints: between.join("|") } : {}) });
  return `https://www.google.com/maps/dir/?${route}`;
}

/** The drawing for a place without a photo, by its kind. */
export const artOfPlace = (place: Place) => `/art/${kindOf(place)}.svg`;

/**
 * The photo to show for a place. Meals, hotels and journeys have no page of their own, so they get
 * a general photo. Anything else without a photo shows the trip's.
 */
export const photoOfPlace = (stop: Place & { photo: Photo | null }, tripPhoto: Photo | null): Photo | null =>
  stop.photo ?? generalPhotos[kindOf(stop)] ?? tripPhoto;

/** The licences ask for credit. It lives in the alt text, to keep the screens clean. */
const creditOf = (photo: Photo) => `Photo by ${photo.author}, ${photo.license}, Wikimedia Commons`;

/** A place's photo, or its drawing when there is no photo or it won't load. */
export function Picture({
  photo,
  art,
  small = false,
  wide = false,
  first = false,
  focus,
  className = "",
}: {
  photo: Photo | null;
  art: string;
  small?: boolean;
  /** Fills a wide screen, so it asks for a larger copy when there is one. */
  wide?: boolean;
  /** The main picture on the screen, loaded before anything else. The rest wait until they are near. */
  first?: boolean;
  /** The part to keep when the frame crops the photo, as a CSS position. */
  focus?: string;
  className?: string;
}) {
  const [broken, setBroken] = useState<string[]>([]);
  const [ready, setReady] = useState<string | null>(null);
  const copies = photo ? [small ? smallerPhoto(photo.url) : wide ? widerPhoto(photo.url) : photo.url, photo.url] : [];
  const src = copies.find((url) => !broken.includes(url)) ?? art;
  return (
    <span className={`block shrink-0 overflow-hidden ${ready === src ? "" : "photo-waiting"} ${className}`}>
      <img
        key={src}
        // A kept copy can finish before React listens for it.
        ref={(img) => {
          if (img?.complete && img.naturalWidth > 0) setReady(src);
        }}
        src={src}
        alt={src === art ? "" : creditOf(photo!)}
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : "auto"}
        decoding="async"
        style={{ objectPosition: focus }}
        onLoad={() => setReady(src)}
        onError={() => src !== art && setBroken((all) => [...all, src])}
        className={`size-full object-cover transition-opacity duration-300 ${ready === src ? "opacity-100" : "opacity-0"}`}
      />
    </span>
  );
}

/** The photo at the top of an edit screen. The organiser can drop one that shows the wrong place. */
export function EditPhoto({ tripId, stopId, name, photo, shown, art, className }: { tripId: string; stopId: string | null; name: string; photo: Photo | null; shown: Photo | null; art: string; className: string }) {
  const remove = useRemovePhoto(tripId, stopId);
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Picture photo={shown} art={art} first className={`w-full rounded-3xl ${className}`} />
        {photo && (
          <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(name)} className="absolute top-3 right-3 min-h-11 cursor-pointer rounded-full bg-white px-4 text-[13px] font-semibold shadow-card hover:bg-soft disabled:opacity-60">
            Remove photo
          </button>
        )}
      </div>
      <ErrorNote error={remove.error} />
    </div>
  );
}
