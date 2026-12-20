import { PERIODS, type Period } from "../time/period";

export type SetId = "seattle" | "goldengate" | "hongkong";
/** "<set>/<period>" or "static/<name>" */
export type PictureId = string;

export interface Picture {
  id: PictureId;
  /** Relative to the extension root */
  url: string;
  author?: string;
  authorUrl?: string;
  photoUrl?: string;
}

interface BackgroundSet {
  name: string;
  frames: Partial<Record<Period, Picture>>;
}

const frame = (id: PictureId, author: string, username: string, photoId: string): Picture => ({
  id,
  url: `backgrounds/${id}.webp`,
  author,
  authorUrl: `https://unsplash.com/@${username}`,
  photoUrl: `https://unsplash.com/photos/${photoId}`,
});

export const BACKGROUND_SETS: Record<SetId, BackgroundSet> = {
  seattle: {
    name: "Seattle",
    frames: {
      morning: frame("seattle/morning", "Julian Falk", "julianfalk", "q762deczExA"),
      day: frame("seattle/day", "Brian Zhu", "dogrod", "-0ns9jRJPCc"),
      sunset: frame("seattle/sunset", "Gantavya Bhatt", "gbhatt_2", "q3pHhJugHJE"),
      dusk: frame("seattle/dusk", "German Rivera De La Torre", "potato_traveler", "ck5S2jUSchQ"),
      night: frame("seattle/night", "Wei Liang", "whopperlover", "0-_DBzrhqEg"),
    },
  },
  goldengate: {
    name: "Golden Gate",
    frames: {
      morning: frame("goldengate/morning", "Leo_Visions", "leo_visions_", "wOnafg9FIXE"),
      day: frame("goldengate/day", "Jeremy Goldsztejn", "goldiggy", "_AHdXGFYcTM"),
      sunset: frame("goldengate/sunset", "Leo_Visions", "leo_visions_", "iWeF1HXcs9w"),
      dusk: frame("goldengate/dusk", "Leo_Visions", "leo_visions_", "uap5aWtKVOw"),
      night: frame("goldengate/night", "ana arroyo", "_ananab", "1b4CvZdZcns"),
    },
  },
  hongkong: {
    name: "Hong Kong",
    frames: {
      morning: frame("hongkong/morning", "Andreas M", "nextvoyage_pl", "S0aG6E0Jmhs"),
      day: frame("hongkong/day", "Raphael MANSUY", "raphaelmansuy", "1eOy_rfJ4us"),
      sunset: frame("hongkong/sunset", "Ryan Le", "ryan_le", "dhyxyWxkHGs"),
      night: frame("hongkong/night", "力力摄影日记", "nevergg", "-d4bYQn5DXU"),
    },
  },
};

export const STATIC_PICTURES: Picture[] = ["mountain", "forest", "sunset", "japan"].map((name) => ({
  id: `static/${name}`,
  url: `backgrounds/static/${name}.webp`,
}));

// Missing dusk looks closest to night; anything else falls back to the nearest period
const FALLBACK: Record<Period, Period[]> = {
  morning: ["day", "sunset", "night", "dusk"],
  day: ["morning", "sunset", "dusk", "night"],
  sunset: ["dusk", "day", "morning", "night"],
  dusk: ["night", "sunset", "day", "morning"],
  night: ["dusk", "sunset", "morning", "day"],
};

export const frameFor = (set: SetId, period: Period): Picture => {
  const { frames } = BACKGROUND_SETS[set];
  const found = [period, ...FALLBACK[period]].map((p) => frames[p]).find(Boolean);
  return found!;
};

export const allPictures = (): Picture[] => [
  ...Object.values(BACKGROUND_SETS).flatMap(({ frames }) =>
    PERIODS.map((p) => frames[p]).filter((pic): pic is Picture => !!pic)),
  ...STATIC_PICTURES,
];

export const pictureById = (id: PictureId): Picture | undefined =>
  allPictures().find((pic) => pic.id === id);
