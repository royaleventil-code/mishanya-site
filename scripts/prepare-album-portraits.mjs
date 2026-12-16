/** Produce small web renditions of the supplied costume photos, never upscaling.
 *  Run in the site root with Node 24: node scripts/prepare-album-portraits.mjs [path-to-original-sonic-png]
 */
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { HEROES, getHeroImage } from "../data/heroes.ts";
import { ADDONS } from "../data/addons.ts";

const directory = "public/album/characters";
await mkdir(directory, { recursive: true });

if (process.argv[2]) {
  await sharp(process.argv[2]).autoOrient().resize({ height: 1300, withoutEnlargement: true })
    .webp({ quality: 94, effort: 5 }).toFile("public/heroes/sonic-costume.webp");
}
const heroes = HEROES.filter(hero => hero.segments.length && hero.languages.length && getHeroImage(hero.id));
let bytes = 0;
for (const hero of heroes) {
  const source = sharp("public" + getHeroImage(hero.id)).autoOrient();
  // Frame Pikachu exactly as in the site's original portrait component.
  if (hero.id === "pikachu-mascot") source.extract({ left: 632, top: 0, width: 640, height: 1080 });
  for (const height of [216, 660]) {
    const result = await source.clone().resize({ height, width: Math.round(height * 1.22), fit: "inside", withoutEnlargement: true })
      .webp({ quality: height === 216 ? 83 : 86, alphaQuality: 93, effort: 4 })
      .toFile(`${directory}/${hero.id}-${height}.webp`);
    if (height === 216) bytes += result.size;
  }
}
for (const { id, icon } of ADDONS) {
  if (!icon) continue;
  await sharp("public" + icon).resize({ height: 168, width: 200, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84 }).toFile(`${directory}/extra-${id}.webp`);
}
console.log(heroes.length, "costumes and mascots. All small portraits together:", bytes, "bytes.");
