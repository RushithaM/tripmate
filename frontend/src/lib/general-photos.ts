import type { Photo } from "@tripmate/shared";

/** Photos for things that have no page of their own, by the kinds in picture.tsx. */
export const generalPhotos: Partial<Record<string, Photo>> = {
  food: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/Goan_Fish_Curry_Rice.jpg/960px-Goan_Fish_Curry_Rice.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Goan_Fish_Curry_Rice.jpg",
    author: "Joegoaukfishcurry2",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0"
  },
  stay: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Modern_double_bed_in_a_decorated_hotel_room.jpg/960px-Modern_double_bed_in_a_decorated_hotel_room.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Modern_double_bed_in_a_decorated_hotel_room.jpg",
    author: "Shixart1985",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0"
  },
  travel: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Road_Padum_Zanskar_Range_Jun24_A7CR_00818.jpg/960px-Road_Padum_Zanskar_Range_Jun24_A7CR_00818.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Road_Padum_Zanskar_Range_Jun24_A7CR_00818.jpg",
    author: "Timothy A. Gonsalves",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0"
  },
};

/** The photo on the login screen. */
export const welcomePhoto: Photo = {
  url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/BeachFun.jpg/960px-BeachFun.jpg",
  page: "https://commons.wikimedia.org/wiki/File:BeachFun.jpg",
  author: "Sam 8393",
  license: "CC BY-SA 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0"
};
