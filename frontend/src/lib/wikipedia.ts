import { isWikimediaImage, kilometres, looksLikePhoto, pageTitles, type Photo, type Point } from "@tripmate/shared";

const API = "https://en.wikipedia.org/w/api.php";
/** A place further than this from the trip is a different place with the same name. */
const NEARBY_KM = 400;

type Page = { pageid?: number; title: string; pageimage?: string; coordinates?: Point[] };
type Rename = { from: string; to: string };
type Extra = Record<string, { value?: string } | undefined>;

async function ask<T>(params: Record<string, string>): Promise<T | undefined> {
  const query = new URLSearchParams({ action: "query", format: "json", formatversion: "2", origin: "*", ...params });
  const res = await fetch(`${API}?${query}`, { credentials: "omit", signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`Wikipedia answered ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error.info);
  return data.query;
}

const chunks = <T,>(all: T[], size: number) =>
  Array.from({ length: Math.ceil(all.length / size) }, (_, i) => all.slice(i * size, (i + 1) * size));

/** Looks up exact page titles, following Wikipedia's own renames. */
async function findPages(titles: string[]) {
  const found = new Map<string, Page>();
  for (const batch of chunks([...new Set(titles)], 50)) {
    const query = await ask<{ pages?: Page[]; normalized?: Rename[]; redirects?: Rename[] }>({
      titles: batch.join("|"),
      redirects: "1",
      prop: "pageimages|coordinates",
      piprop: "name",
      pilicense: "free",
      pilimit: "50",
      colimit: "50",
    });
    const renames = new Map([...(query?.normalized ?? []), ...(query?.redirects ?? [])].map((r) => [r.from, r.to]));
    const pages = new Map(query?.pages?.filter((p) => p.pageid).map((p) => [p.title, p]));
    for (const title of batch) {
      let target = title;
      for (let i = 0; i < 4 && renames.has(target); i++) target = renames.get(target)!;
      const page = pages.get(target);
      if (page) found.set(title, page);
    }
  }
  return found;
}

/** Credits come as HTML written by strangers, so keep only the text. */
const plainText = (html = "") =>
  (new DOMParser().parseFromString(html, "text/html").body.textContent ?? "").replace(/\s+/g, " ").trim();

async function findPhotos(files: string[]) {
  const found = new Map<string, Photo>();
  for (const batch of chunks([...new Set(files)], 50)) {
    const query = await ask<{
      pages?: { title: string; imageinfo?: { thumburl?: string; url?: string; descriptionurl?: string; extmetadata?: Extra }[] }[];
      normalized?: Rename[];
    }>({
      titles: batch.map((file) => `File:${file}`).join("|"),
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiurlwidth: "960",
      iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl",
    });
    const plain = (title: string) => title.replace(/^File:/, "").replace(/_/g, " ");
    for (const { title, imageinfo } of query?.pages ?? []) {
      const info = imageinfo?.[0];
      const url = (info?.thumburl ?? info?.url)?.split("?")[0]; // drop tracking details
      const license = plainText(info?.extmetadata?.LicenseShortName?.value).slice(0, 100);
      if (!url || !isWikimediaImage(url) || !info?.descriptionurl?.startsWith("https://commons.wikimedia.org/") || !license) continue;
      const licenseUrl = info.extmetadata?.LicenseUrl?.value?.replace(/^(http:)?\/\//, "https://");
      found.set(plain(title), {
        url,
        page: info.descriptionurl,
        author: plainText(info.extmetadata?.Artist?.value).slice(0, 200).trim() || "Unknown",
        license,
        licenseUrl: licenseUrl?.startsWith("https://") ? licenseUrl.slice(0, 500) : null,
      });
    }
  }
  return (file: string) => found.get(file.replace(/_/g, " ")) ?? null;
}

/**
 * Finds photos for a trip and its places on Wikipedia. A place only gets one when a page has its
 * name, is somewhere on the map, and is near the trip. Throws if Wikipedia can't be reached.
 */
export async function lookUpPhotos(place: string, stops: string[]) {
  const covers = [...pageTitles(place, ""), place];
  const extra = `Tourism in ${place.split(",")[0]!.trim()}`;
  const wanted = stops.map((name) => pageTitles(name, place));
  const pages = await findPages([...covers, extra, ...wanted.flat()]);

  const onMap = (title: string) => pages.get(title)?.coordinates?.[0];
  const home = covers.find(onMap);
  const centre = home ? onMap(home) : undefined;
  const picture = (title: string | undefined) => {
    const file = title && pages.get(title)?.pageimage;
    return file && looksLikePhoto(file) ? file : undefined;
  };
  const cover = picture(home) ?? picture(extra);
  const files = wanted.map((titles) =>
    titles
      .filter((title) => {
        const at = onMap(title);
        const isTrip = home && pages.get(title)?.pageid === pages.get(home)?.pageid;
        return at && !isTrip && (!centre || kilometres(centre, at) < NEARBY_KM);
      })
      .map(picture)
      .find(Boolean),
  );

  const photoOf = await findPhotos([cover, ...files].filter((file) => file !== undefined));
  return { cover: cover ? photoOf(cover) : null, stops: files.map((file) => (file ? photoOf(file) : null)) };
}

/** Wikimedia keeps ready-made copies at fixed widths. Small pictures don't need the big one. */
export const smallerPhoto = (url: string) => url.replace(/\/960px-(?=[^/]+$)/, "/330px-");
/** A copy for wide screens. Older photos may not have one, so be ready to use the normal copy. */
export const widerPhoto = (url: string) => url.replace(/\/960px-(?=[^/]+$)/, "/1920px-");
