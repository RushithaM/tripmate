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

/** The places on the login screen, left to right. Phones show the first three. `focus` is the part of the photo to keep. */
export const welcomePlaces: { name: string; art: string; focus: string; photo: Photo }[] = [
  {
    name: "Jaipur",
    art: "/art/jaipur.svg",
    focus: "50% 50%",
    photo: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/East_facade_Hawa_Mahal_Jaipur_from_ground_level_%28July_2022%29_-_img_01.jpg/1280px-East_facade_Hawa_Mahal_Jaipur_from_ground_level_%28July_2022%29_-_img_01.jpg",
      page: "https://commons.wikimedia.org/wiki/File:East_facade_Hawa_Mahal_Jaipur_from_ground_level_(July_2022)_-_img_01.jpg",
      author: "Chainwit.",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    },
  },
  {
    name: "Goa",
    art: "/art/goa.svg",
    focus: "84% 50%",
    photo: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fc/BeachFun.jpg/1280px-BeachFun.jpg",
      page: "https://commons.wikimedia.org/wiki/File:BeachFun.jpg",
      author: "Sam 8393",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    },
  },
  {
    name: "Ladakh",
    art: "/art/ladakh.svg",
    focus: "57% 50%",
    photo: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Road_Padum_Zanskar_Range_Jun24_A7CR_00818.jpg/1280px-Road_Padum_Zanskar_Range_Jun24_A7CR_00818.jpg",
      page: "https://commons.wikimedia.org/wiki/File:Road_Padum_Zanskar_Range_Jun24_A7CR_00818.jpg",
      author: "Timothy A. Gonsalves",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    },
  },
  {
    name: "Munnar",
    art: "/art/munnar.svg",
    focus: "70% 50%",
    photo: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/Munnar_-_Tea_Plantations.jpg/1920px-Munnar_-_Tea_Plantations.jpg",
      page: "https://commons.wikimedia.org/wiki/File:Munnar_-_Tea_Plantations.jpg",
      author: "Ingo Mehling",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    },
  },
];

/** Photos for the example day on the website. */
export const exampleDay: { time: string; name: string; kind: string; art: string; visited: boolean; photo: Photo }[] = [
  {
    time: "10:00",
    name: "Fort Aguada",
    kind: "Sightseeing",
    art: "/art/sight.svg",
    visited: true,
    photo: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ad/Fort_aguada.jpg/960px-Fort_aguada.jpg",
      page: "https://commons.wikimedia.org/wiki/File:Fort_aguada.jpg",
      author: "Nanasur at English Wikipedia",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    },
  },
  {
    time: "13:00",
    name: "Lunch by the beach",
    kind: "Food",
    art: "/art/food.svg",
    visited: true,
    photo: generalPhotos.food!,
  },
  {
    time: "16:30",
    name: "Anjuna Beach",
    kind: "Beach",
    art: "/art/beach.svg",
    visited: false,
    photo: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cf/Anjuna_Beach%2C_Goa%2C_India%2C_Legendary_Curlies_beach_shack.jpg/960px-Anjuna_Beach%2C_Goa%2C_India%2C_Legendary_Curlies_beach_shack.jpg",
      page: "https://commons.wikimedia.org/wiki/File:Anjuna_Beach,_Goa,_India,_Legendary_Curlies_beach_shack.jpg",
      author: "Vyacheslav Argenberg",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0",
    },
  },
  {
    time: "18:15",
    name: "Sunset on the Mandovi",
    kind: "Outdoors",
    art: "/art/nature.svg",
    visited: false,
    photo: {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/10/Panaji%2C_Goa%2C_India%2C_Sunset%2C_Mandovi_River.jpg/960px-Panaji%2C_Goa%2C_India%2C_Sunset%2C_Mandovi_River.jpg",
      page: "https://commons.wikimedia.org/wiki/File:Panaji,_Goa,_India,_Sunset,_Mandovi_River.jpg",
      author: "Vyacheslav Argenberg",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0",
    },
  },
];
