import type { Photo } from "@tripmate/shared";

/** A photo on Wikimedia Commons, from its path there. */
function commons(path: string, author: string, license: string): Photo {
  const file = path.split("/").at(-1)!;
  const [kind, version] = license.replace("CC ", "").toLowerCase().split(" ");
  return {
    url: `https://thumb.wikimedia.org/wikipedia/commons/thumb/${path}/960px-${file}`,
    page: `https://commons.wikimedia.org/wiki/File:${decodeURIComponent(file)}`,
    author,
    license,
    licenseUrl: `https://creativecommons.org/licenses/${kind}/${version}`,
  };
}

/** Photos for things that have no page of their own, by the kinds in picture.tsx. */
export const generalPhotos: Partial<Record<string, Photo>> = {
  food: commons("5/5b/Goan_Fish_Curry_Rice.jpg", "Joegoaukfishcurry2", "CC BY-SA 2.0"),
  stay: commons("6/65/Modern_double_bed_in_a_decorated_hotel_room.jpg", "Shixart1985", "CC BY 2.0"),
  travel: commons("8/8d/Road_Padum_Zanskar_Range_Jun24_A7CR_00818.jpg", "Timothy A. Gonsalves", "CC BY-SA 4.0"),
};

/** The photo behind the website and the login screen. */
export const goaBeach = commons("f/fc/BeachFun.jpg", "Sam 8393", "CC BY-SA 4.0");
export const anjunaBeach = commons("c/cf/Anjuna_Beach%2C_Goa%2C_India%2C_Legendary_Curlies_beach_shack.jpg", "Vyacheslav Argenberg", "CC BY 4.0");
