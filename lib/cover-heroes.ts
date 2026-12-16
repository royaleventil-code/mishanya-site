import type { Hero, HeroKind } from "./types";

// Keyed by the actual photo. A fallback or a different age can have a different cast.
export const coverHeroes: Readonly<Record<string, { costume: string; mascot?: string }>> = {
  "/programs/covers/start.webp": { costume: "racer" },
  "/programs/covers/standard.webp": { costume: "elsa" },
  "/programs/covers/all-heroes.webp": { costume: "sonic-costume", mascot: "pikachu-mascot" },
  "/programs/covers/ages/boy-1/start.webp": { costume: "racer" },
  "/programs/covers/ages/boy-1/standard.webp": { costume: "mickey-mouse" },
  "/programs/covers/ages/boy-1/all-heroes.webp": { costume: "stitch", mascot: "bunny" },
  "/programs/covers/ages/boy-2/start.webp": { costume: "fixiki-boy" },
  "/programs/covers/ages/boy-2/standard.webp": { costume: "sonic-costume" },
  "/programs/covers/ages/boy-2/all-heroes.webp": { costume: "mickey-mouse", mascot: "pikachu-mascot" },
  "/programs/covers/ages/boy-3/start.webp": { costume: "sky" },
  "/programs/covers/ages/boy-3/standard.webp": { costume: "sonic-costume" },
  "/programs/covers/ages/boy-3/all-heroes.webp": { costume: "racer", mascot: "marshall-mascot" },
  "/programs/covers/ages/boy-4/start.webp": { costume: "spiderman" },
  "/programs/covers/ages/boy-4/standard.webp": { costume: "racer" },
  "/programs/covers/ages/boy-4/all-heroes.webp": { costume: "captain-america", mascot: "sonic-mascot" },
  "/programs/covers/ages/boy-5/start.webp": { costume: "pj-catboy" },
  "/programs/covers/ages/boy-5/standard.webp": { costume: "sonic-costume" },
  "/programs/covers/ages/boy-5/all-heroes.webp": { costume: "bumblebee", mascot: "ninja-turtle" },
  "/programs/covers/ages/boy-6/standard.webp": { costume: "captain-america" },
  "/programs/covers/ages/boy-6/all-heroes.webp": { costume: "spiderman", mascot: "pikachu-mascot" },
  "/programs/covers/ages/boy-7/standard.webp": { costume: "pirate" },
  "/programs/covers/ages/boy-7/all-heroes.webp": { costume: "superman", mascot: "hulk-mascot" },
  "/programs/covers/ages/boy-8/standard.webp": { costume: "leon-brawl" },
  "/programs/covers/ages/boy-8/all-heroes.webp": { costume: "spiderman", mascot: "batman-mascot" },
  "/programs/covers/ages/boy-9/standard.webp": { costume: "minecraft-boy" },
  "/programs/covers/ages/boy-9/all-heroes.webp": { costume: "tiktoker-boy", mascot: "among-us-mascot" },
  "/programs/covers/ages/boy-10/standard.webp": { costume: "tiktoker-boy" },
  "/programs/covers/ages/boy-10/all-heroes.webp": { costume: "harry-potter", mascot: "labubu" },
  "/programs/covers/ages/girl-1/start.webp": { costume: "lol-unicorn" },
  "/programs/covers/ages/girl-1/standard.webp": { costume: "elsa" },
  "/programs/covers/ages/girl-1/all-heroes.webp": { costume: "minnie-mouse", mascot: "mickey-mouse-mascot" },
  "/programs/covers/ages/girl-2/start.webp": { costume: "anna" },
  "/programs/covers/ages/girl-2/standard.webp": { costume: "lol-unicorn" },
  "/programs/covers/ages/girl-2/all-heroes.webp": { costume: "mashenka", mascot: "masha-bear-inflatable" },
  "/programs/covers/ages/girl-3/start.webp": { costume: "elsa" },
  "/programs/covers/ages/girl-3/standard.webp": { costume: "sky" },
  "/programs/covers/ages/girl-3/all-heroes.webp": { costume: "unicorn", mascot: "unicorn-mascot" },
  "/programs/covers/ages/girl-4/start.webp": { costume: "rapunzel" },
  "/programs/covers/ages/girl-4/standard.webp": { costume: "sonic-costume" },
  "/programs/covers/ages/girl-4/all-heroes.webp": { costume: "elsa", mascot: "olaf" },
  "/programs/covers/ages/girl-5/start.webp": { costume: "unicorn" },
  "/programs/covers/ages/girl-5/standard.webp": { costume: "ladybug" },
  "/programs/covers/ages/girl-5/all-heroes.webp": { costume: "lol-unicorn", mascot: "lol-unicorn-mascot" },
  "/programs/covers/ages/girl-6/start.webp": { costume: "tinker-bell" },
  "/programs/covers/ages/girl-6/standard.webp": { costume: "barbie" },
  "/programs/covers/ages/girl-6/all-heroes.webp": { costume: "kpop-rumi", mascot: "stitch-mascot" },
  "/programs/covers/ages/girl-7/standard.webp": { costume: "kpop-zoey" },
  "/programs/covers/ages/girl-7/all-heroes.webp": { costume: "wednesday", mascot: "labubu" },
  "/programs/covers/ages/girl-8/standard.webp": { costume: "kpop-mira" },
  "/programs/covers/ages/girl-8/all-heroes.webp": { costume: "kpop-zoey", mascot: "pikachu-mascot" },
  "/programs/covers/ages/girl-9/standard.webp": { costume: "kpop-rumi" },
  "/programs/covers/ages/girl-9/all-heroes.webp": { costume: "hermione", mascot: "bunny" },
  "/programs/covers/ages/girl-10/standard.webp": { costume: "wednesday" },
  "/programs/covers/ages/girl-10/all-heroes.webp": { costume: "tiktoker-girl", mascot: "dj-marshmello" },
};

// Apply after all eligibility checks. This changes the display order only, never the selection.
export function withCoverHeroFirst(options: Hero[], cover: string | undefined, kind: HeroKind) {
  const id = cover && coverHeroes[cover]?.[kind];
  if (!id) return options;
  const index = options.findIndex(hero => hero.id === id);
  if (index <= 0) return options;
  return [options[index], ...options.slice(0, index), ...options.slice(index + 1)];
}
