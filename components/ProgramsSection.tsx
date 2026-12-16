"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, MotionConfig, useMotionValue } from "framer-motion";
import { ProgramSummary } from "@/components/album/ProgramSummary";
import { CatalogTools } from "@/components/album/CatalogTools";
import { motionAllowed, useMotionAllowed, useResultMotion } from "@/components/album/useAlbumMotion";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { getQuestsForAge } from "@/data/quests";
import { catalogMatches, catalogPreferences, findSlotHeroes, emptyCatalog, readCatalogQuery, searchKey, writeCatalogQuery, type CatalogQuery } from "@/lib/catalog-search";
import a from "./album/album.module.css";
import s from "./album/catalog.module.css";
import { ArrowUp, Plus, Search, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Users, X } from "lucide-react";
import { BidiText } from "@/components/BidiText";
import { ProgramCoverImage } from "@/components/ProgramCoverImage";
import { ProgramDiscount } from "@/components/ProgramDiscount";
import type { Addon, AudienceContext, Hero, HeroSlot, Program, SegmentId } from "@/lib/types";
import { filterPrograms, getProgramCover } from "@/lib/filtering";
import { heroesForSlot, slotPreviewSize, heroProgramRank, programsForHero, fixedProgramHero } from "@/lib/hero-slots";
import { withCoverHeroFirst } from "@/lib/cover-heroes";
import { getDictionary } from "@/lib/dictionaries";
import type { Locale } from "@/lib/i18n";
import { getLocalizedAddons, getLocalizedHeroes, getLocalizedPrograms } from "@/lib/localized-data";
import { getWhatsAppMessages, whatsappLink } from "@/lib/whatsapp";
import { formatProgramPriceLabel, formatShekelPrice, hasStartingPrice } from "@/lib/prices";
import { getHeroEmoji, getHeroImage } from "@/data/heroes";
import { QuestCatalogEntry } from "@/components/quests/QuestCatalogEntry";

type Props = {
  title: string;
  locale?: Locale;
  segment: SegmentId;
  accent: string;
  programs: Program[];
  heroes: Hero[];
  audience?: AudienceContext;
};

// Fill complete rows in each of the 2, 3 and 4 column layouts.
const pageSize = 12;
type AddonItem = Addon;
type HeroChoice = {
  label: string;
  hero: Hero;
};

function formatPrice(price: number, locale: Locale): string {
  return formatShekelPrice(price, locale);
}

function programPriceDisplayParts(programId: string, amount: number, locale: Locale, addonCount = 0): { prefix: string; price: string } {
  const price = formatPrice(amount, locale);
  return {
    prefix: hasStartingPrice(programId, addonCount) ? (locale === "he" ? "החל מ־" : "от ") : "",
    price,
  };
}

function programPriceCtaParts(program: Program, amount: number, locale: Locale, addonCount: number): { prefix: string; price: string } {
  const price = formatPrice(amount, locale);
  if (locale === "he") {
    return {
      prefix: hasStartingPrice(program.id, addonCount) ? "החל מ־" : "ב־",
      price,
    };
  }
  return {
    prefix: hasStartingPrice(program.id, addonCount) ? "от " : "за ",
    price,
  };
}

function ageLabel(age: number, locale: Locale): string {
  if (locale === "he") return String(age);
  if (age === 1) return "1 год";
  if (age >= 2 && age <= 4) return `${age} года`;
  return `${age} лет`;
}

type AudienceIntro = {
  lead: string;
  body: string;
};

function audienceMessageValue(locale: Locale, audience?: AudienceContext): string | undefined {
  if (!audience?.age || !audience.gender) return undefined;
  const labels = getDictionary(locale).catalog.labels;
  return `${audience.gender === "boy" ? labels.boyAudience : labels.girlAudience} ${ageLabel(audience.age, locale)}`;
}

function audienceIntroText(locale: Locale, audience?: AudienceContext): AudienceIntro {
  const catalog = getDictionary(locale).catalog;
  if (audience?.age && audience.gender) {
    const copy = catalog.ageIntros[audience.gender][audience.age];
    if (copy) return copy;
  }

  return catalog.fallbackIntro;
}

function subscribeToCatalog(notify: () => void) {
  window.addEventListener("popstate", notify);
  window.addEventListener("catalogchange", notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener("catalogchange", notify);
  };
}

function syncProgramIdToUrl(programId: string | null, mode: "push" | "replace") {
  if (typeof window === "undefined") return;

  const url = new URL(window.location.href);
  url.searchParams.delete("pick");
  if (programId) {
    url.searchParams.set("program", programId);
  } else {
    url.searchParams.delete("program");
  }

  const nextUrl = `${url.pathname}${url.search}${url.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextUrl === currentUrl) return;

  if (mode === "push") {
    window.history.pushState(null, "", nextUrl);
  } else {
    window.history.replaceState(null, "", nextUrl);
  }
  window.dispatchEvent(new Event("catalogchange"));
}

function heroChoiceLabel(label: string, locale: Locale): string {
  const labels = getDictionary(locale).catalog.labels;
  const normalized = label.toLowerCase();
  if (locale === "he") {
    if (normalized.includes("בובת")) return labels.mascotChoice;
    if (normalized.includes("דמות")) return labels.costumeChoice;
    return label;
  }
  if (normalized.includes("ростовая")) return labels.mascotChoice;
  if (normalized.includes("ведущ") || normalized.includes("герой")) return labels.costumeChoice;
  return label;
}

export function ProgramsSection({ title, locale = "ru", segment, accent, programs, heroes, audience }: Props) {
  const dict = getDictionary(locale);
  const address = useSyncExternalStore(subscribeToCatalog, () => window.location.search, () => null);
  const params = useMemo(() => new URLSearchParams(address ?? ""), [address]);
  const query = useMemo(() => readCatalogQuery(params), [params]);
  const selectedId = params.get("program")?.trim();
  const [slideDirection, setSlideDirection] = useState<-1 | 1>(1);
  const [modalRoot] = useState<HTMLElement | null>(() =>
    typeof document === "undefined" ? null : document.body,
  );
  const allowMotion = useMotionAllowed();
  const audienceIntro = audienceIntroText(locale, audience);
  const [tileLimit, setTileLimit] = useState(pageSize);
  const otherTitles = useMemo(() => new Map(
    getLocalizedPrograms(locale === "he" ? "ru" : "he").map(program => [program.id, program.title]),
  ), [locale]);
  const requestedHero = query.hero ? heroes.find(h => h.id === query.hero && h.segments.length && h.languages.length) : undefined;
  const browsing = query.category === "heroes" && !query.hero;
  const hasFilters = Boolean(query.category || query.hero || query.guests || query.place || query.spoken || query.budget);
  const term = searchKey(query.q);
  const showQuests = (!audience?.age || getQuestsForAge(audience.age).length > 0)
    && !hasFilters && (!term || ["квесты", "קווסטים", "quests"].some(label => label.includes(term)));
  const changeQuery = (next: CatalogQuery) => {
    setTileLimit(pageSize);
    const url = new URL(window.location.href);
    writeCatalogQuery(url.searchParams, next);
    if (browsing && next.hero) {
      window.history.pushState(null, "", url.pathname + url.search + url.hash);
      document.getElementById("selection")?.scrollIntoView({ behavior: "instant" });
    } else {
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
    window.dispatchEvent(new Event("catalogchange"));
  };

  const available = useMemo(() => filterPrograms(programs, segment, {
      kidsCount: null,
      location: query.place || null,
      language: query.spoken || null,
    }, audience).filter(program => catalogMatches(program, query, otherTitles.get(program.id))),
    [programs, segment, audience, query, otherTitles]);

  const visiblePrograms = useMemo(() => {
    if (browsing) return [];
    const matches = query.hero ? programsForHero(available, query.hero, heroes, segment, audience, query.spoken) : available;
    return query.order === "price" ? [...matches].sort((a, b) => a.priceFrom - b.priceFrom) : matches;
  }, [available, segment, audience, query, heroes, browsing]);

  const listLimit = tileLimit - (showQuests ? 1 : 0);
  const remaining = visiblePrograms.length - listLimit;
  const grid = useResultMotion(visiblePrograms.slice(0, listLimit).map(p => p.id).join(" ") + (showQuests ? " quests" : ""));

  const selectedIndex = selectedId
    ? visiblePrograms.findIndex((p) => p.id === selectedId)
    : -1;
  const selectedProgram = selectedId
    ? visiblePrograms[selectedIndex] ?? (!query.hero && !query.category ? programs.find((p) => p.id === selectedId) : null) ?? null
    : null;
  const selectedPosition = selectedIndex >= 0 ? selectedIndex + 1 : undefined;
  const canGoPrevious = selectedIndex > 0;
  const canGoNext = selectedIndex >= 0 && selectedIndex < visiblePrograms.length - 1;

  const openProgram = useCallback((programId: string) => {
    syncProgramIdToUrl(programId, "push");
  }, []);

  const closeProgram = useCallback(() => {
    syncProgramIdToUrl(null, "replace");
  }, []);

  const navigateProgram = useCallback(
    (direction: -1 | 1) => {
      if (!selectedId) return;
      const index = visiblePrograms.findIndex((p) => p.id === selectedId);
      const nextProgram = visiblePrograms[index + direction];
      if (nextProgram) {
        setSlideDirection(direction);
        syncProgramIdToUrl(nextProgram.id, "replace");
      }
    },
    [selectedId, visiblePrograms],
  );

  useEffect(() => {
    if (!selectedProgram) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeProgram();
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowLeft") navigateProgram(locale === "he" ? 1 : -1);
      if (e.key === "ArrowRight") navigateProgram(locale === "he" ? -1 : 1);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [closeProgram, locale, navigateProgram, selectedProgram]);

  return (
    <section className={s.catalogSection} id="selection" data-initial={address === null ? "" : undefined}>
      <CatalogTools locale={locale} title={title} query={query} change={changeQuery} count={visiblePrograms.length}
        showQuests={showQuests} requestedHero={requestedHero} heroes={heroes} audience={audience}
        available={available} segment={segment} advice={audience?.age && audience.gender ? audienceIntro : undefined} />
      <div ref={grid} className={s.grid} id="program-list" data-album-list="">
        {visiblePrograms.slice(0, listLimit).map((p, index) => (
          <Fragment key={p.id}>
            <ProgramCard
              program={p}
              locale={locale}
              accent={accent}
              segment={segment}
              audience={audience}
              priorityCover={index === 0}
              selectedHero={requestedHero}
              onOpen={() => openProgram(p.id)}
            />
            {showQuests && index === 1 && <QuestCatalogEntry key={`quests-${audience?.age ?? "all"}`} locale={locale} age={audience?.age} gender={audience?.gender} accent={accent} />}
          </Fragment>
        ))}
        {showQuests && visiblePrograms.length < 2 && <QuestCatalogEntry key={`quests-${audience?.age ?? "all"}`} locale={locale} age={audience?.age} gender={audience?.gender} accent={accent} />}
        {!browsing && !showQuests && visiblePrograms.length === 0 && (
          <div className={s.empty}>
            <h2>{locale === "he" ? "לא נמצאו תוכניות מתאימות" : "Таких программ в подборке нет"}</h2>
            <p>{locale === "he" ? "אפשר לשנות את הבחירה או לכתוב לנו ונחשוב יחד על רעיון לחגיגה." : "Попробуйте изменить условия или расскажите нам о празднике в WhatsApp."}</p>
            <button type="button" className={a.primary} onClick={() => changeQuery(emptyCatalog)}>
              {locale === "he" ? "איפוס הסינון" : "Сбросить фильтры"}
            </button>
            <a href={whatsappLink([getWhatsAppMessages(locale).default, audienceMessageValue(locale, audience), ...catalogPreferences(query, locale)].filter(Boolean).join("\n"))}
              target="_blank" rel="noreferrer">{dict.common.writeWhatsapp}</a>
          </div>
        )}
      </div>

      {visiblePrograms.length > 0 && (
        <div className={s.morePrograms}>
          {remaining > 0 && (
            <>
              <button type="button" aria-controls="program-list" className={a.primary} onClick={() => setTileLimit(n => n + pageSize)}>
                <Plus aria-hidden size={19} />{locale === "he" ? "עוד תוכניות" : "Показать ещё"}
              </button>
              {remaining > pageSize && <button type="button" aria-controls="program-list" onClick={() => setTileLimit(programs.length + 1)}>
                {locale === "he" ? `הצגת כל התוכניות (${visiblePrograms.length})` : `Показать все (${visiblePrograms.length})`}
              </button>}
            </>
          )}
          {visiblePrograms.length > 3 && <a href="#selection"><ArrowUp aria-hidden size={17} />{locale === "he" ? "לחזרה לסינון" : "К фильтрам"}</a>}
        </div>
      )}
      <noscript>
        <ul>{visiblePrograms.map(program => <li key={program.id}>
          <a href={`/${locale}/programs/${program.id}`}>{program.title} · {formatProgramPriceLabel(program.id, program.priceFrom, locale)}</a>
        </li>)}</ul>
      </noscript>
      {modalRoot &&
        createPortal(
          <MotionConfig skipAnimations={!allowMotion}>
            <AnimatePresence>
              {selectedProgram && (
                <ProgramModal
                  key="program-modal"
                  query={query}
                  program={selectedProgram}
                  locale={locale}
                  accent={accent}
                  segment={segment}
                  heroes={heroes}
                  audience={audience}
                  position={selectedPosition}
                  total={visiblePrograms.length}
                  canGoPrevious={canGoPrevious}
                  canGoNext={canGoNext}
                  slideDirection={slideDirection}
                  onNavigate={navigateProgram}
                  onClose={closeProgram}
                />
              )}
            </AnimatePresence>
          </MotionConfig>,
          modalRoot,
        )}
    </section>
  );
}

// ---------- ProgramCard ----------

function ProgramCard({
  program,
  locale,
  accent,
  segment,
  audience,
  priorityCover,
  selectedHero,
  onOpen,
}: {
  program: Program;
  locale: Locale;
  accent: string;
  segment: SegmentId;
  audience?: AudienceContext;
  priorityCover: boolean;
  selectedHero?: Hero;
  onOpen: () => void;
}) {
  const cover = getProgramCover(program, segment, audience);

  return (
    <button
      onClick={onOpen} type="button" aria-haspopup="dialog"
      className={`${a.event} ${s.card}`}
      style={{ ['--tw-ring-color' as never]: accent }}
    >
      <ProgramSummary locale={locale} program={program} cover={cover} priority={priorityCover}
        hero={selectedHero} featured={selectedHero ? heroProgramRank(program, selectedHero.id) === 0 : false}
        sizes="(min-width: 1350px) 295px, (min-width: 1100px) 22vw, (min-width: 760px) 30vw, (min-width: 360px) 45vw, 91vw" />
    </button>
  );
}

// ---------- ProgramModal ----------

function ProgramModal({
  query,
  program,
  locale,
  accent,
  segment,
  heroes,
  audience,
  position,
  total,
  canGoPrevious,
  canGoNext,
  slideDirection,
  onNavigate,
  onClose,
}: {
  query: CatalogQuery;
  program: Program;
  locale: Locale;
  accent: string;
  segment: SegmentId;
  heroes: Hero[];
  audience?: AudienceContext;
  position?: number;
  total: number;
  canGoPrevious: boolean;
  canGoNext: boolean;
  slideDirection: -1 | 1;
  onNavigate: (direction: -1 | 1) => void;
  onClose: () => void;
}) {
  const dict = getDictionary(locale);
  const waMessages = getWhatsAppMessages(locale);
  const addons = getLocalizedAddons(locale);
  const APPLE_EASE = [0.32, 0.72, 0, 1] as const;
  const swipeStartRef = useRef<{ x: number; y: number; canClose: boolean } | null>(null);
  const closeTrackingCleanupRef = useRef<(() => void) | null>(null);
  const pullCloseTimeoutRef = useRef<number | null>(null);
  const modalY = useMotionValue(0);
  const wrapper = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement;
    closeButton.current?.focus({ preventScroll: true });
    function keepFocus(event: KeyboardEvent) {
      if (event.key !== "Tab" || !wrapper.current) return;
      const controls = Array.from(wrapper.current.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), summary, [tabindex="0"]',
      )).filter(element => element.getClientRects().length);
      const index = controls.findIndex(element => element === document.activeElement);
      if (index < 0 || (event.shiftKey ? index === 0 : index === controls.length - 1)) {
        event.preventDefault();
        controls[event.shiftKey ? controls.length - 1 : 0]?.focus({ preventScroll: true });
      }
    }
    document.addEventListener("keydown", keepFocus);
    return () => {
      document.removeEventListener("keydown", keepFocus);
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (!scroller.current) return;
    scroller.current.scrollTop = 0;
    const jump = new URLSearchParams(window.location.search).get("pick");
    if (!jump || !["costume", "mascot", "addons"].includes(jump)) return;
    const frame = window.requestAnimationFrame(() => {
      const target = scroller.current?.querySelector<HTMLElement>(`[data-choice="${jump}"]`);
      if (!target) return;
      const toggle = target.querySelector<HTMLButtonElement>("button[aria-expanded]");
      if (toggle?.getAttribute("aria-expanded") === "false") toggle.click();
      (toggle ?? target).focus({ preventScroll: true });
      target.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [program.id]);
  const [selectedHeroByProgram, setSelectedHeroByProgram] = useState<Record<string, Record<number, Hero>>>({});
  const [selectedAddonIdsByProgram, setSelectedAddonIdsByProgram] = useState<Record<string, string[]>>({});
  const recommendedAddons =
    program.recommendedAddonIds
      ?.map((id) => addons.find((addon) => addon.id === id))
      .filter((addon): addon is AddonItem => Boolean(addon)) ?? [];
  const cover = getProgramCover(program, segment, audience);
  const slotOptions = useMemo(() => program.heroSlots.map(slot => {
    const options = heroesForSlot(slot, heroes, segment, audience, query.spoken);
    return withCoverHeroFirst(options, cover, slot.kind);
  }), [program, heroes, segment, audience, query.spoken, cover]);
  const preset: Record<number, Hero> = {};
  if (query.hero) {
    for (const [i, choices] of slotOptions.entries()) {
      const match = choices.find(h => h.id === query.hero);
      if (match) { preset[i] = match; break; }
    }
  }
  const selectedHeroBySlot = selectedHeroByProgram[program.id] ?? preset;
  const selectedAddonIds = selectedAddonIdsByProgram[program.id] ?? [];
  const selectedHeroChoices = program.heroSlots
    .map((slot, slotIdx) => {
      const hero = selectedHeroBySlot[slotIdx];
      return hero ? { label: heroChoiceLabel(slot.label, locale), hero } : null;
    })
    .filter((choice): choice is HeroChoice => Boolean(choice));
  const selectedAddons = recommendedAddons.filter((addon) => selectedAddonIds.includes(addon.id));
  const totalPriceFrom =
    program.priceFrom + selectedAddons.reduce((sum, addon) => sum + addon.priceFrom, 0);
  const hasCustomChoice = selectedHeroChoices.length > 0 || selectedAddons.length > 0;
  const indoorOnly = program.locations.length === 1 && program.locations[0] === "indoor";
  const startingPrice = hasStartingPrice(program.id, selectedAddons.length);
  const orderMessage = waMessages.programOrder({
    programId: program.id,
    programName: program.title,
    durationLabel: program.durationLabel,
    heroChoices: selectedHeroChoices.map((choice) => ({
      label: choice.label,
      name: choice.hero.name,
    })),
    addons: selectedAddons.map((addon) => addon.name),
    totalPriceFrom,
    audienceLabel: audienceMessageValue(locale, audience),
    details: catalogPreferences(query, locale),
  });
  const ctaPriceParts = programPriceCtaParts(program, totalPriceFrom, locale, selectedAddons.length);
  const ctaPriceLabel = `${ctaPriceParts.prefix}${ctaPriceParts.price}`;
  const ctaLabel = dict.catalog.labels.writeAboutProgram(program.title, ctaPriceLabel);

  useEffect(() => {
    return () => {
      closeTrackingCleanupRef.current?.();
      if (pullCloseTimeoutRef.current !== null) window.clearTimeout(pullCloseTimeoutRef.current);
    };
  }, []);

  const closeThreshold = () => window.innerHeight * 0.15;

  const settlePull = () => {
    if (!motionAllowed()) return modalY.set(0);
    animate(modalY, 0, { type: "spring", stiffness: 420, damping: 34, mass: 0.8 });
  };

  const closeWithPull = () => {
    if (pullCloseTimeoutRef.current !== null) return;
    if (!motionAllowed()) return onClose();
    animate(modalY, window.innerHeight, { duration: 0.24, ease: APPLE_EASE });
    pullCloseTimeoutRef.current = window.setTimeout(onClose, 180);
  };

  const startCloseTracking = (startY: number) => {
    closeTrackingCleanupRef.current?.();

    let closed = false;
    const cleanupListeners = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", finish);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", finish);
      window.removeEventListener("touchcancel", finish);
      closeTrackingCleanupRef.current = null;
    };

    const finish = () => {
      cleanupListeners();
      if (!closed) settlePull();
    };

    const updatePull = (clientY: number) => {
      if (closed) return;
      const dy = clientY - startY;
      if (dy <= 0) {
        modalY.set(0);
        return;
      }
      modalY.set(Math.min(dy, window.innerHeight));
      if (dy <= closeThreshold()) return;
      closed = true;
      cleanupListeners();
      closeWithPull();
    };

    function onPointerMove(event: PointerEvent) {
      updatePull(event.clientY);
    }

    function onMouseMove(event: MouseEvent) {
      updatePull(event.clientY);
    }

    function onTouchMove(event: TouchEvent) {
      const touch = event.touches[0];
      if (touch) updatePull(touch.clientY);
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", finish);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", finish);
    window.addEventListener("touchcancel", finish);
    closeTrackingCleanupRef.current = finish;
  };

  const startSwipe = (target: EventTarget, container: HTMLDivElement, x: number, y: number) => {
    const targetElement = target as HTMLElement;
    const isCloseHandle = !!targetElement.closest("[data-close-drag-handle]");
    const isTopDragZone = y - container.getBoundingClientRect().top <= 96;
    const isAtScrollTop = container.scrollTop <= 2;
    if (targetElement.closest("a, input, [data-sheet-tools]")) return;
    if (targetElement.closest("button") && !isCloseHandle) return;
    swipeStartRef.current = { x, y, canClose: isCloseHandle || isTopDragZone || isAtScrollTop };
  };

  const moveSwipe = (x: number, y: number) => {
    const start = swipeStartRef.current;
    if (!start?.canClose) return;
    const dx = x - start.x;
    const dy = y - start.y;
    const isDownClose = dy > 8 && Math.abs(dy) > Math.abs(dx) * 1.0;
    if (!isDownClose) return;

    modalY.set(Math.min(dy, window.innerHeight));
    if (dy <= closeThreshold()) return;
    swipeStartRef.current = null;
    closeWithPull();
  };

  const endSwipe = (x: number, y: number) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;

    const dx = x - start.x;
    const dy = y - start.y;
    const isDownClose = start.canClose && dy > 8 && Math.abs(dy) > Math.abs(dx) * 1.0;
    if (isDownClose) {
      if (dy > closeThreshold()) closeWithPull();
      else settlePull();
      return;
    }
    settlePull();
    // Horizontal swipe handled by framer-motion drag on the slide content (visual follow + spring)
  };

  const rememberSwipeStart = (event: React.PointerEvent<HTMLDivElement>) => {
    startSwipe(event.target, event.currentTarget, event.clientX, event.clientY);
  };

  const rememberMouseSwipeStart = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    startSwipe(event.target, event.currentTarget, event.clientX, event.clientY);
  };

  const handleSwipeMove = (event: React.PointerEvent<HTMLDivElement>) => {
    moveSwipe(event.clientX, event.clientY);
  };

  const handleMouseSwipeMove = (event: React.MouseEvent<HTMLDivElement>) => {
    moveSwipe(event.clientX, event.clientY);
  };

  const handleSwipeEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    endSwipe(event.clientX, event.clientY);
  };

  const handleMouseSwipeEnd = (event: React.MouseEvent<HTMLDivElement>) => {
    endSwipe(event.clientX, event.clientY);
  };

  return (
    <motion.div
      ref={wrapper} role="dialog" aria-modal="true" aria-label={dict.catalog.labels.modalAria(program.title)}
      className={[a.feature, s.backdrop, "fixed inset-0 z-50 modal-backdrop sm:flex sm:items-center sm:justify-center sm:p-6"].join(" ")}
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: APPLE_EASE }}
    >
      <motion.div
        ref={scroller}
        className={`${s.scroller} relative w-full sm:max-w-2xl bg-white sm:rounded-3xl shadow-2xl h-[100dvh] sm:h-auto sm:max-h-[95vh] overflow-y-auto overflow-x-hidden overscroll-y-contain`}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={rememberSwipeStart}
        onPointerMove={handleSwipeMove}
        onPointerUp={handleSwipeEnd}
        onPointerCancel={() => {
          swipeStartRef.current = null;
        }}
        onMouseDown={rememberMouseSwipeStart}
        onMouseMove={handleMouseSwipeMove}
        onMouseUp={handleMouseSwipeEnd}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.32, ease: APPLE_EASE }}
        style={{ y: modalY }}
      >
        <div className={s.sheetBar} data-sheet-tools="">
          {total > 1 && (
            <div className={s.arrows}>
              <button type="button" aria-label={dict.catalog.labels.previous} disabled={!canGoPrevious}
                onClick={() => onNavigate(-1)} className={s.arrow}>
                {locale === "he" ? <ChevronRight aria-hidden /> : <ChevronLeft aria-hidden />}
              </button>
              <button type="button" aria-label={dict.catalog.labels.next} disabled={!canGoNext}
                onClick={() => onNavigate(1)} className={s.arrow}>
                {locale === "he" ? <ChevronLeft aria-hidden /> : <ChevronRight aria-hidden />}
              </button>
            </div>
          )}
          <div className={s.grip} data-close-drag-handle
            onPointerDown={event => startCloseTracking(event.clientY)}>
            <span>{program.title}</span>
            {total > 1 && position !== undefined && <small dir="ltr">{position} / {total}</small>}
          </div>
          <button ref={closeButton} type="button" onClick={onClose} aria-label={dict.catalog.labels.close} className={s.arrow}>
            <X aria-hidden />
          </button>
        </div>
        <AnimatePresence mode="popLayout" initial={false} custom={locale === "he" ? -slideDirection : slideDirection}>
          <motion.div
            key={program.id}
            custom={locale === "he" ? -slideDirection : slideDirection}
            variants={{
              enter: (dir: number) => ({ x: dir > 0 ? "100%" : "-100%", opacity: 0 }),
              center: { x: 0, opacity: 1 },
              exit: (dir: number) => ({ x: dir > 0 ? "-100%" : "100%", opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: "spring", stiffness: 280, damping: 30, mass: 0.9 },
              opacity: { duration: 0.18 },
            }}
            drag="x"
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            dragMomentum={false}
            onDragEnd={(_event, info) => {
              const offset = info.offset.x;
              const velocity = info.velocity.x;
              const swiped =
                Math.abs(offset) > 80 || Math.abs(velocity) > 500;
              if (!swiped) return;
              if (locale === "he") {
                if (offset < 0 && canGoPrevious) onNavigate(-1);
                else if (offset > 0 && canGoNext) onNavigate(1);
              } else {
                if (offset < 0 && canGoNext) onNavigate(1);
                else if (offset > 0 && canGoPrevious) onNavigate(-1);
              }
            }}
            style={{ touchAction: "pan-y pinch-zoom" }}
          >
        {/* Cover */}
        <div
          className="relative h-48 sm:h-64 flex items-center justify-center overflow-hidden"
          style={
            cover
              ? { background: "white" }
              : { background: "linear-gradient(135deg, rgba(255,255,255,0.92), rgba(244,242,238,0.78))" }
          }
        >
          {cover ? (
            <ProgramCoverImage
              src={cover}
              alt={program.title}
              sizes="(min-width: 720px) 672px, (min-width: 640px) calc(100vw - 48px), 100vw"
              wide="always"
              priority
              className="w-full h-full object-cover"
              style={{ objectPosition: "center 30%" }}
            />
          ) : (
            <span className="text-7xl sm:text-8xl" style={{ filter: "drop-shadow(0 8px 24px rgba(15,15,20,0.12))" }}>
              {program.emoji}
            </span>
          )}

        </div>

        <div className={s.body}>
          {query.hero && (selectedHeroChoices.some(c => c.hero.id === query.hero) || fixedProgramHero[program.id] === query.hero) && (
            <div className={s.cast}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img width="44" height="50" src={`/album/characters/${query.hero}-216.webp`} alt="" />
              <span>{heroes.find(hero => hero.id === query.hero)?.name}</span>
              <Check size={17} aria-hidden />
            </div>
          )}
          <h2 aria-live="polite" className={s.programName}>
            <BidiText locale={locale}>{program.title}</BidiText>
          </h2>
          {program.tagline && (
            <p className="mt-1 text-base text-[var(--color-ink-soft)]">
              <BidiText locale={locale}>{program.tagline}</BidiText>
            </p>
          )}
          {(program.ruOnly || indoorOnly) && (
            <div className={s.notice}>
              {program.ruOnly && <p>{dict.catalog.labels.ruOnlyNotice}</p>}
              {indoorOnly && <p>{dict.catalog.labels.indoorNotice}</p>}
            </div>
          )}

          {/* Stat tiles */}
          <div className="mt-5 grid grid-cols-3 gap-2">
            <Stat locale={locale} icon={<Clock className="w-4 h-4" />} value={program.durationLabel} label={dict.catalog.labels.duration} />
            <Stat locale={locale} icon={<Users className="w-4 h-4" />} value={program.animatorsLabel ?? `${program.animators}`} label={dict.catalog.labels.team} />
            <Stat
              locale={locale}
              icon={<Users className="w-4 h-4" />}
              value={program.maxKids === null ? dict.catalog.labels.unlimitedKids : dict.catalog.labels.upToKids(program.maxKids)}
              label={program.maxKids === null ? "" : dict.catalog.labels.kids}
            />
          </div>

          {program.note && (
            <div
              className="mt-3 rounded-2xl p-4 text-sm"
              style={{ background: `${accent}14`, color: "var(--color-ink)" }}
            >
              <span className="font-medium">{dict.catalog.labels.important}</span>
              <BidiText locale={locale}>{program.note}</BidiText>
            </div>
          )}

          <div className={s.pricePanel}>
            <div>
              <strong>{startingPrice ? dict.catalog.labels.priceFrom : dict.catalog.labels.price}</strong>
              <ProgramDiscount program={program} locale={locale} totalPrice={totalPriceFrom} />
              <p>{dict.catalog.labels.priceCityNote}</p>
            </div>
            <bdi dir="ltr">{formatPrice(totalPriceFrom, locale)}</bdi>
          </div>

          <div className="mt-7">
            <h3 className="text-xl font-black mb-3 px-1">{dict.catalog.labels.includes}</h3>
            {program.includesHighlight && (
              <div
                className="apple-glass mb-3 rounded-2xl px-4 py-3 text-[15px] font-semibold"
                style={{
                  color: "var(--color-ink)",
                }}
              >
                <BidiText locale={locale}>{program.includesHighlight}</BidiText>
              </div>
            )}
            <ul
              className="rounded-2xl overflow-hidden"
              style={{
                background: "rgba(255,255,255,0.55)",
                backdropFilter: "blur(20px) saturate(160%)",
                WebkitBackdropFilter: "blur(20px) saturate(160%)",
                border: "1px solid rgba(0,0,0,0.06)",
              }}
            >
              {[...program.includes, ...(program.bundled ?? [])].map((item, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 px-4 py-3 text-[15px]"
                  style={{
                    borderTop: i === 0 ? "none" : "0.5px solid rgba(0,0,0,0.08)",
                    color: "var(--color-ink)",
                  }}
                >
                  <Check
                    className="mt-0.5 w-[18px] h-[18px] shrink-0"
                    strokeWidth={2.5}
                    style={{ color: accent }}
                  />
                  <span className="leading-snug"><BidiText locale={locale}>{item}</BidiText></span>
                </li>
              ))}
            </ul>
          </div>

          {/* Bonus */}
          {program.bonus && (
            <div
              className="mt-5 rounded-2xl p-4 text-sm"
              style={{ background: `${accent}14`, color: "var(--color-ink)" }}
            >
              <span className="font-medium">{dict.catalog.labels.bonus}</span>
              <BidiText locale={locale}>{program.bonus}</BidiText>
            </div>
          )}

          {/* Hero slots */}
          {program.heroSlots.map((slot, slotIdx) => {
            const defaultOpen = slot.kind === "mascot" || slotIdx === 0;
            const slotHeroes = slotOptions[slotIdx];
            if (slotHeroes.length === 0) return null;
            return (
              <HeroSlotPanel
                preview={slotPreviewSize(slot)}
                key={`${program.id}-${slotIdx}`}
                locale={locale}
                kind={slot.kind}
                label={slot.label}
                heroes={slotHeroes}
                defaultOpen={defaultOpen}
                selectedHeroId={selectedHeroBySlot[slotIdx]?.id ?? null}
                onSelectHero={(hero) => {
                  setSelectedHeroByProgram((current) => {
                    const programHeroes = current[program.id] ?? preset;
                    if (programHeroes[slotIdx]?.id === hero.id) {
                      const next = { ...programHeroes };
                      delete next[slotIdx];
                      return { ...current, [program.id]: next };
                    }
                    return { ...current, [program.id]: { ...programHeroes, [slotIdx]: hero } };
                  });
                }}
              />
            );
          })}

          {/* Videos */}
          {program.videos && program.videos.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {program.videos.map((url, i) => (
                <a
                  key={i}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3.5 py-2 text-sm font-medium hover:bg-zinc-200"
                >
                  <BidiText locale={locale}>{dict.catalog.labels.video(program.videos!.length > 1 ? i + 1 : undefined)}</BidiText>
                </a>
              ))}
            </div>
          )}

          {recommendedAddons.length > 0 && (
            <RecommendedAddonsPanel
              locale={locale}
              addons={recommendedAddons}
              accent={accent}
              selectedAddonIds={selectedAddonIds}
              onToggleAddon={(addonId) => {
                setSelectedAddonIdsByProgram((current) => {
                  const programAddonIds = current[program.id] ?? [];
                  const nextAddonIds = programAddonIds.includes(addonId)
                    ? programAddonIds.filter((id) => id !== addonId)
                    : [...programAddonIds, addonId];
                  if (nextAddonIds.length === 0) {
                    const next = { ...current };
                    delete next[program.id];
                    return next;
                  }
                  return { ...current, [program.id]: nextAddonIds };
                });
              }}
            />
          )}

          {hasCustomChoice && (
            <ProgramChoiceSummary
              locale={locale}
              programId={program.id}
              programName={program.title}
              durationLabel={program.durationLabel}
              heroChoices={selectedHeroChoices}
              addons={selectedAddons}
              totalPriceFrom={totalPriceFrom}
            />
          )}

        </div>
          </motion.div>
        </AnimatePresence>
        <div className={s.dock}>
          <a href={whatsappLink(orderMessage)} target="_blank" rel="noopener noreferrer" aria-label={ctaLabel}>
            <WhatsAppIcon size={23} />
            <span>{locale === "he" ? "בירור בוואטסאפ" : "Написать в WhatsApp"}</span>
            <span className={s.amount}>
              {startingPrice ? (locale === "he" ? "החל מ־" : "от ") : ""}
              <bdi dir="ltr">{ctaPriceParts.price}</bdi>
            </span>
          </a>
        </div>
      </motion.div>

    </motion.div>
  );
}

function RecommendedAddonsPanel({
  locale,
  addons,
  accent,
  selectedAddonIds,
  onToggleAddon,
}: {
  locale: Locale;
  addons: AddonItem[];
  accent: string;
  selectedAddonIds: string[];
  onToggleAddon: (addonId: string) => void;
}) {
  const dict = getDictionary(locale);

  return (
    <div className="apple-glass mt-6 rounded-3xl p-4" data-choice="addons" tabIndex={-1}>
      <div className="flex items-start gap-3">
        <div className="apple-glass-strong flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg font-semibold text-[var(--color-ink)]">
          +
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-bold leading-tight">{dict.catalog.labels.addonsTitle}</h3>
          <p className="mt-1 text-xs leading-snug text-[var(--color-ink-soft)]">
            {dict.catalog.labels.addonsDescription}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {addons.map((addon) => {
          const selected = selectedAddonIds.includes(addon.id);
          return (
          <button
            key={addon.id}
            type="button"
            onClick={() => onToggleAddon(addon.id)}
            aria-pressed={selected}
            className="relative rounded-2xl border bg-white p-3 text-center shadow-[0_10px_30px_rgba(15,15,20,0.06)] transition-[box-shadow,transform] active:scale-[0.98] focus:outline-none focus-visible:ring-2"
            style={{
              borderColor: selected ? accent : "transparent",
              boxShadow: selected
                ? `0 0 0 2px ${accent}22, 0 14px 34px rgba(15,15,20,0.10)`
                : "0 10px 30px rgba(15,15,20,0.06)",
              ['--tw-ring-color' as never]: accent,
            }}
          >
            <AnimatePresence>
              {selected && (
                <motion.span
                  className="absolute end-2 top-2 flex h-6 w-6 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: accent }}
                  initial={{ opacity: 0, scale: 0.82 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.82 }}
                  transition={{ duration: 0.12 }}
                >
                  <Check className="h-4 w-4" strokeWidth={2.8} />
                </motion.span>
              )}
            </AnimatePresence>
            <div className="mx-auto flex h-20 items-center justify-center">
              {addon.icon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/album/characters/extra-${addon.id}.webp`}
                  alt="" loading="lazy" decoding="async"
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-4xl" aria-hidden>{addon.emoji}</span>
              )}
            </div>
            <div className="mt-2 min-h-[34px] text-[13px] font-bold leading-tight text-[var(--color-ink)]">
              <BidiText locale={locale}>{addon.name}</BidiText>
            </div>
            <div className="mt-1 text-xs font-medium text-[var(--color-ink-soft)]">
              {dict.catalog.labels.addonPricePrefix} <span dir="ltr">{formatPrice(addon.priceFrom, locale)}</span>
            </div>
          </button>
          );
        })}
      </div>
    </div>
  );
}

function ProgramChoiceSummary({
  locale,
  programId,
  programName,
  durationLabel,
  heroChoices,
  addons,
  totalPriceFrom,
}: {
  locale: Locale;
  programId: string;
  programName: string;
  durationLabel: string;
  heroChoices: HeroChoice[];
  addons: AddonItem[];
  totalPriceFrom: number;
}) {
  const dict = getDictionary(locale);
  const priceParts = programPriceDisplayParts(programId, totalPriceFrom, locale, addons.length);

  return (
    <motion.div
      className="apple-glass mt-6 rounded-3xl p-4"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-bold">{dict.catalog.labels.summaryTitle}</h3>
        <span className="apple-glass-strong rounded-full px-3 py-1 text-[11px] font-semibold text-[var(--color-ink)]">
          {dict.catalog.labels.selected}
        </span>
      </div>

      <div className="mt-4 space-y-2.5 text-sm">
        <SummaryRow locale={locale} label={dict.catalog.labels.program} value={`${programName}, ${durationLabel}`} />
        <AnimatePresence initial={false}>
          {heroChoices.map((choice) => (
            <SummaryRow key={choice.hero.id} locale={locale} label={choice.label} value={choice.hero.name} />
          ))}
          {addons.length > 0 && (
            <SummaryRow
              key="addons"
              locale={locale}
              label={addons.length === 1 ? dict.catalog.labels.addon : dict.catalog.labels.addons}
              value={addons.map((addon) => addon.name).join(", ")}
            />
          )}
        </AnimatePresence>
        <div className="apple-glass-strong flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-[var(--color-ink)]">
          <span className="text-xs font-medium opacity-70">{dict.catalog.labels.total}</span>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={totalPriceFrom}
              className="text-base font-bold tabular-nums"
              dir={locale === "he" ? undefined : "ltr"}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14, ease: [0.32, 0.72, 0, 1] }}
            >
              {locale === "he" ? (
                <>
                  {priceParts.prefix && <span>{priceParts.prefix}</span>}
                  <bdi dir="ltr" className="whitespace-nowrap">
                    {priceParts.price}
                  </bdi>
                </>
              ) : (
                formatProgramPriceLabel(programId, totalPriceFrom, locale, addons.length)
              )}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

function SummaryRow({ locale, label, value }: { locale: Locale; label: string; value: string }) {
  return (
    <motion.div
      className="flex items-start justify-between gap-3 rounded-2xl bg-white/75 px-3 py-2.5 shadow-sm"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.14, ease: [0.32, 0.72, 0, 1] }}
    >
      <span className="text-xs font-medium leading-snug text-[var(--color-ink-soft)]">
        <BidiText locale={locale}>{label}</BidiText>
      </span>
      <span className="max-w-[58%] text-end text-sm font-bold leading-snug text-[var(--color-ink)]">
        <BidiText locale={locale}>{value}</BidiText>
      </span>
    </motion.div>
  );
}

function Stat({ locale, icon, value, label }: { locale: Locale; icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className={s.stat}>
      <div className="flex justify-center text-[var(--color-ink-soft)]">{icon}</div>
      <div className="mt-1.5 text-sm font-semibold leading-tight"><BidiText locale={locale}>{value}</BidiText></div>
      {label && <div className="mt-0.5 text-[11px] text-[var(--color-ink-soft)]"><BidiText locale={locale}>{label}</BidiText></div>}
    </div>
  );
}

function HeroSlotPanel({
  locale, kind, label, heroes, preview, defaultOpen, selectedHeroId, onSelectHero,
}: {
  locale: Locale;
  preview: number;
  kind: HeroSlot["kind"];
  label: string;
  heroes: Hero[];
  defaultOpen: boolean;
  selectedHeroId: string | null;
  onSelectHero: (hero: Hero) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState("");
  const head = useRef<HTMLButtonElement>(null);
  const he = locale === "he";
  const labels = getDictionary(locale).catalog.labels;
  const selected = heroes.find(hero => hero.id === selectedHeroId);
  const otherNames = useMemo(() => new Map(getLocalizedHeroes(he ? "ru" : "he")
    .map(h => [h.id, h.name])), [he]);
  const term = searchKey(filter);
  const visible = findSlotHeroes(heroes, selected, term, otherNames, expanded ? heroes.length : preview);
  const choices = useResultMotion(visible.map(hero => hero.id).join(" "));
  const placeholder = kind === "costume"
    ? (he ? "חיפוש תחפושת" : "Найти костюм") : (he ? "חיפוש בובת ענק" : "Найти ростовую куклу");

  return (
    <div className={s.choice} data-choice={kind}>
      <button ref={head} type="button" className={s.choiceHead} onClick={() => setOpen(v => !v)} aria-expanded={open}>
        <strong><BidiText locale={locale}>{label}</BidiText></strong>
        <span aria-live="polite">
          <BidiText locale={locale}>{selected?.name ?? labels.variants(heroes.length)}</BidiText>
        </span>
        <ChevronDown aria-hidden />
      </button>
      {open && (
        <div className={s.choiceBody}>
          {heroes.length > preview && (
            <div className={s.findHero}>
              <Search size={18} aria-hidden />
              <input type="search" maxLength={48} value={filter} placeholder={placeholder} aria-label={placeholder}
                onPointerDown={e => e.stopPropagation()} onChange={e => setFilter(e.target.value)} />
            </div>
          )}
          <div className={s.choiceGrid} ref={choices}>
            {visible.map(hero => (
              <button key={hero.id} type="button" aria-pressed={hero.id === selectedHeroId} aria-label={hero.name}
                onClick={() => onSelectHero(hero)}>
                {hero.id === selectedHeroId && <span className={s.chosen}><Check size={15} strokeWidth={3} aria-hidden /></span>}
                {getHeroImage(hero.id) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/album/characters/${hero.id}-216.webp`} alt="" loading="lazy" decoding="async" />
                ) : <span className={s.emoji}>{getHeroEmoji(hero.id)}</span>}
                <span><BidiText locale={locale}>{hero.name}</BidiText></span>
              </button>
            ))}
          </div>
          {!visible.length && <p role="status">{he ? "לא נמצאה דמות בשם הזה" : "Героя с таким именем нет в этой программе"}</p>}
          {heroes.length > preview && (
            <button type="button" className={s.expandChoices} onClick={() => {
              if (term) {
                setFilter("");
                setExpanded(false);
              } else {
                setExpanded(!expanded);
              }
              if (term || expanded) {
                head.current?.focus({ preventScroll: true });
                head.current?.scrollIntoView({ block: "start", behavior: motionAllowed() ? "smooth" : "instant" });
              }
            }}>
              {term ? (he ? "ניקוי החיפוש" : "Очистить поиск") : expanded
                ? (he ? "הצגה מצומצמת" : "Свернуть список")
                : (he ? `כל האפשרויות (${heroes.length})` : `Все варианты (${heroes.length})`)}
              {!term && (expanded ? <ArrowUp aria-hidden size={16} /> : <Plus aria-hidden size={16} />)}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
