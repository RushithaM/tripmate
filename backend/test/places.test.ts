import { kilometres, looksLikePhoto, pageTitles } from "@tripmate/shared";
import { expect, it } from "vitest";

it.each([
  ["Fort Aguada", "Goa", "Fort Aguada"],
  ["Sunset at Candolim beach", "Goa", "Candolim"],
  ["fontainhas walk, panaji", "Goa", "Fontainhas"],
  ["Basilica of Bom Jesus", "Goa", "Basilica of Bom Jesus"],
  ["City Palace", "Jaipur", "City Palace, Jaipur"],
  ["Nahargarh Fort sunset", "Jaipur", "Nahargarh Fort"],
  ["Drive over Khardung La to Nubra", "Ladakh", "Khardung La"],
  ["Rest in Leh to get used to the height", "Ladakh", "Leh"],
  ["Hunder sand dunes", "Ladakh", "Hunder"],
])("finds the place in “%s”", (name, trip, title) => {
  expect(pageTitles(name, trip)).toContain(title);
});

it("doesn't trust a vague name without the trip's place", () => {
  for (const name of ["Lunch by the beach", "City Palace", "Check in", "Tea garden walk"]) {
    const loose = pageTitles(name, "Goa").filter((t) => !t.endsWith(", Goa") && t !== name && t.toLowerCase() !== name.toLowerCase());
    expect(loose).toEqual([]);
  }
  expect(pageTitles("Check in", "Goa")).toEqual([]);
});

it("tells photos from maps and measures distance", () => {
  expect(looksLikePhoto("Fort_Aguada_lighthouse.jpg")).toBe(true);
  for (const file of ["Goa_map.jpg", "Seal_of_Goa.jpg", "Goa.svg", "Goa montage.jpg"]) expect(looksLikePhoto(file)).toBe(false);
  expect(kilometres({ lat: 15.49, lon: 73.83 }, { lat: 28.61, lon: 77.21 })).toBeCloseTo(1500, -2);
});
