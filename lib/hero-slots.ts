import type { AudienceContext, Hero, HeroSlot, Program, SegmentId } from "./types";
import type { CatalogQuery } from "./catalog-search";
import { filterHeroes } from "./filtering";
import { sortHeroes } from "./heroOrder";
import { girlHeroIdsForSlot } from "./hero-pools";

// The general catalog alternates two audiences. Show every theme priority plus another row.
export function slotPreviewSize(slot: HeroSlot) {
  const priorityCount = slot.priorityHeroIds?.length ?? 0;
  return Math.max(6, Math.ceil(priorityCount * 2 / 3) * 3 + 3);
}

// Keep the catalog filter and the actual presenter/mascot picker on the same rules.
export function heroesForSlot(
  slot: HeroSlot, heroes: Hero[], segment: SegmentId, audience: AudienceContext | undefined,
  spoken: CatalogQuery["spoken"],
) {
  const hasSlotOnlyHeroIds = Boolean(slot.onlyHeroIds?.length);
  const useUniversalHeroPool =
    segment === "all" && !audience?.gender && !slot.onlyHeroIds?.length;
  const girlHeroIds = useUniversalHeroPool ? null : girlHeroIdsForSlot(audience, slot.kind);
  const priorityHeroIds = slot.priorityHeroIds ?? [];
  const includedHeroIds = girlHeroIds ? [] : slot.includedHeroIds;
  const explicitHeroIds = new Set([
    ...(includedHeroIds ?? []),
    ...(slot.onlyHeroIds ?? []),
  ]);
  const onlyHeroIds = hasSlotOnlyHeroIds ? slot.onlyHeroIds : girlHeroIds ?? slot.onlyHeroIds;
  const orderedHeroIds = hasSlotOnlyHeroIds
    ? [...priorityHeroIds, ...(slot.orderedHeroIds ?? []), ...(girlHeroIds ?? [])]
    : [...priorityHeroIds, ...(girlHeroIds ?? []), ...(slot.orderedHeroIds ?? [])];
  const excludedHeroIds = new Set(
    girlHeroIds || useUniversalHeroPool ? [] : slot.excludedHeroIds ?? [],
  );
  return sortHeroes(
    filterHeroes(
      heroes.filter((h) =>
        (h.kind === slot.kind || explicitHeroIds.has(h.id))
        && !excludedHeroIds.has(h.id)
        && (!spoken || h.languages.includes(spoken)),
      ),
      segment,
      null,
      includedHeroIds,
      audience,
      onlyHeroIds,
    ),
    segment,
    orderedHeroIds,
  );
}

// These roles are already part of the event, not a selectable extra.
export const fixedProgramHero: Partial<Record<string, string>> = { barbie: "barbie", wednesday: "wednesday", "squid-game": "squid-soldier" };

export function heroProgramRank(program: Program, heroId: string) {
  if (fixedProgramHero[program.id] === heroId) return 0;
  // Some mascot lists recommend guests for a party without defining its theme.
  const featured = program.heroSlots.some(slot => {
    if (!slot.priorityHeroIds?.includes(heroId)) return false;
    if (slot.kind === "mascot" && (program.id === "princesses" || program.id === "pirates")) return false;
    return program.id !== "leon-dj-marshmello" || heroId !== "among-us-mascot";
  });
  if (featured) return 0;
  if (program.id === "mishanya") return 3;
  return program.heroSlots.some(slot => slot.priorityHeroIds?.length) ? 2 : 1;
}

export function programsForHero(
  programs: Program[], heroId: string, heroes: Hero[], segment: SegmentId,
  audience: AudienceContext | undefined, spoken: CatalogQuery["spoken"],
) {
  const candidate = heroes.filter(hero => hero.id === heroId && (!spoken || hero.languages.includes(spoken)));
  if (!candidate.length) return [];
  // Prefer a dedicated theme to one with a larger cast.
  const priorityCount = (p: Program) => p.heroSlots.find(slot =>
    slot.priorityHeroIds?.includes(heroId))?.priorityHeroIds?.length ?? 0;
  return programs.filter(program =>
    (fixedProgramHero[program.id] === heroId && filterHeroes(candidate, segment, null, [], audience).length > 0)
    || program.heroSlots.some(slot => heroesForSlot(slot, candidate, segment, audience, spoken).length > 0)
  ).sort((a, b) => heroProgramRank(a, heroId) - heroProgramRank(b, heroId)
    || priorityCount(a) - priorityCount(b));
}
