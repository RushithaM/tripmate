/**
 * Works out which Wikipedia page titles could be about a place in a plan. "Sunset at Candolim
 * beach" gives "Candolim Beach" and "Candolim", while "Lunch by the beach" gives nothing we
 * would trust on its own. A plain search isn't used, because it returns films and people too.
 */

/** Words that split a name into parts, because no place is called this. */
const breaks = new Set(
  ("a an the in at to from by on for with near over via and or then our my get used " +
    "check checkin checkout out breakfast brunch lunch dinner snacks coffee drinks walk stroll visit see explore " +
    "sunset sunrise drive ride fly flight train bus taxi cab ferry cruise boat trek hike rest relax stop stay back " +
    "home return arrive leave depart buy shop shopping morning evening night day time free optional").split(" "),
);
/** Words that name a kind of place, and need the trip's place beside them to mean one. */
const kinds = new Set(
  ("beach fort palace market bazaar temple church cathedral mosque museum lake river falls waterfall dam " +
    "garden gardens park hill hills viewpoint point island city old new town village road street square station " +
    "airport hotel hostel resort cafe restaurant bar tea sand dunes camp zoo gate tower bridge monastery " +
    "main local famous big small").split(" "),
);
const small = new Set(["of", "de", "da", "do"]);

const lower = (word: string) => word.toLowerCase();
const capital = (words: string[]) =>
  words.map((w, i) => (i > 0 && small.has(lower(w)) ? lower(w) : w[0]!.toUpperCase() + w.slice(1))).join(" ");

/** Possible page titles for a place, most exact first. */
export function pageTitles(name: string, tripPlace: string): string[] {
  const clean = (text: string) => text.replace(/[|#<>[\]{}_]/g, " ").replace(/\s+/g, " ").trim();
  const place = clean(tripPlace);
  const titles: string[] = [];
  const add = (words: string[]) => {
    const title = capital(words);
    if (place) titles.push(`${title}, ${place}`);
    if (words.some((w) => !kinds.has(lower(w)) && !small.has(lower(w)) && !/^\d+$/.test(w))) {
      titles.push(words.join(" "), title);
    }
  };

  const parts: string[][] = [];
  for (const piece of clean(name).split(/[,;:()/&+–—]|\s-\s/)) {
    let part: string[] = [];
    for (const word of piece.replace(/[.!?"]/g, "").split(" ").filter(Boolean)) {
      if (breaks.has(lower(word))) {
        parts.push(part);
        part = [];
      } else part.push(word);
    }
    parts.push(part);
  }
  for (const part of parts) {
    while (part.length && small.has(lower(part[0]!))) part.shift();
    while (part.length && small.has(lower(part.at(-1)!))) part.pop();
  }

  const whole = clean(name).split(" ").filter(Boolean);
  if (whole.length && !whole.every((w) => breaks.has(lower(w)))) add(whole);
  // Longer parts say more, so try them first.
  for (const part of parts.filter((p) => p.length).sort((a, b) => b.length - a.length)) {
    add(part);
    const shorter = [...part];
    while (shorter.length > 1 && kinds.has(lower(shorter.at(-1)!))) {
      shorter.pop();
      if (shorter.some((w) => !kinds.has(lower(w)))) add(shorter);
    }
  }
  return [...new Set(titles)].filter((t) => t.length <= 200);
}

export type Point = { lat: number; lon: number };

export function kilometres(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(h));
}

/** Maps, flags, logos, collages and pictures from space make poor pictures of a place. */
export const looksLikePhoto = (file: string) =>
  /\.jpe?g$/i.test(file) && !/(^|[^a-z])(maps?|flag|logo|seal|emblem|coat of arms|locator|montage|collage|satellite|view of earth)([^a-z]|$)/i.test(file.replace(/_/g, " "));
