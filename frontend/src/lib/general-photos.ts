import type { Photo } from "@tripmate/shared";

/** A photo on Wikimedia Commons, from its path there. Ready-made copies exist at 960, 1280 and 1920 pixels wide. */
function commons(path: string, author: string, license: string, width: 960 | 1280 | 1920 = 960): Photo {
  const file = path.split("/").at(-1)!;
  const [kind, version] = license.replace("CC ", "").toLowerCase().split(" ");
  return {
    url: `https://thumb.wikimedia.org/wikipedia/commons/thumb/${path}/${width}px-${file}`,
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

/** The places on the login screen, left to right. Phones show the first three. `focus` is the part of the photo to keep. */
export const welcomePlaces: { name: string; art: string; focus: string; photo: Photo }[] = [
  {
    name: "Jaipur",
    art: "/art/jaipur.svg",
    focus: "50% 50%",
    photo: commons("4/41/East_facade_Hawa_Mahal_Jaipur_from_ground_level_%28July_2022%29_-_img_01.jpg", "Chainwit.", "CC BY-SA 4.0", 1280),
  },
  {
    name: "Goa",
    art: "/art/goa.svg",
    focus: "84% 50%",
    photo: commons("f/fc/BeachFun.jpg", "Sam 8393", "CC BY-SA 4.0", 1280),
  },
  {
    name: "Ladakh",
    art: "/art/ladakh.svg",
    focus: "57% 50%",
    photo: commons("8/8d/Road_Padum_Zanskar_Range_Jun24_A7CR_00818.jpg", "Timothy A. Gonsalves", "CC BY-SA 4.0", 1280),
  },
  {
    name: "Munnar",
    art: "/art/munnar.svg",
    focus: "70% 50%",
    photo: commons("0/09/Munnar_-_Tea_Plantations.jpg", "Ingo Mehling", "CC BY-SA 4.0", 1920),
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
    photo: commons("a/ad/Fort_aguada.jpg", "Nanasur at English Wikipedia", "CC BY-SA 3.0"),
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
    photo: commons("c/cf/Anjuna_Beach%2C_Goa%2C_India%2C_Legendary_Curlies_beach_shack.jpg", "Vyacheslav Argenberg", "CC BY 4.0"),
  },
  {
    time: "18:15",
    name: "Sunset on the Mandovi",
    kind: "Outdoors",
    art: "/art/nature.svg",
    visited: false,
    photo: commons("1/10/Panaji%2C_Goa%2C_India%2C_Sunset%2C_Mandovi_River.jpg", "Vyacheslav Argenberg", "CC BY 4.0"),
  },
];
