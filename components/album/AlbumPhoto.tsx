import type { Locale } from "@/lib/i18n";

// Web renditions of the site’s program and party pictures. Each pair keeps the same aspect ratio.
export const album = {
  bubbles: [499, "Дети смеются и ловят мыльные пузыри", "ילדים צוחקים ותופסים בועות סבון"],
  cake: [519, "Именинница встречает торт с бенгальскими огнями", "ילדת יום ההולדת מול עוגה עם זיקוקים"],
  dance: [469, "Ребята танцуют в облаке конфетти", "ילדים רוקדים בגשם של קונפטי"],
  mascot: [471, "Семейное фото с Микки Маусом", "תמונה משפחתית עם מיקי מאוס"],
  parade: [458, "Игра под разноцветным парашютом в парке", "משחק מצנח צבעוני בפארק"],
  hero: [553, "Дети в кругу с Человеком-пауком на лужайке", "משחק במעגל עם ספיידרמן על הדשא"],
  gold: [507, "Девочка ловит серебряное конфетти", "ילדה תופסת פתיתי קונפטי כסופים"],
  host: [485, "Мишаня выдувает огромный пузырь в парке", "מישניה יוצר בועת סבון ענקית בפארק"],
  dogs: [529, "Именинница с артистами и двумя пуделями", "ילדת יום ההולדת עם האמנים ושני פודלים"],
  hug: [547, "Именинница обнимает куклу LOL", "ילדת יום ההולדת מחבקת בובת LOL"],
  highfive: [549, "Девочка тянется к разноцветному конфетти", "ילדה מושיטה יד לקונפטי צבעוני"],
  family: [558, "Мишаня и Эльза вместе с именинницей", "מישניה ואלזה עם ילדת יום ההולדת"],
  band: [447, "Дети играют с ведущей на пикнике", "ילדים משחקים עם המפעילה בפיקניק"],
  club: [469, "Семья и герои на танцевальной вечеринке", "המשפחה והדמויות במסיבת ריקודים"],
  team: [510, "Ведущий на сцене с командой героев", "המנחה על הבמה עם צוות הגיבורים"],
  science: [491, "Ведущий демонстрирует катушку Теслы", "המנחה מציג סליל טסלה"],
  chemistry: [555, "Профессор с двумя дымящимися колбами", "פרופסור עם שני בקבוקים מעלי עשן"],
  foam: [579, "Дети играют в пене на поляне в Акко", "ילדים משחקים בקצף על הדשא בעכו"],
} as const;

export type AlbumPhotoId = keyof typeof album;

export function AlbumPhoto({ id, locale, sizes, priority = false, decorative = false, className }: {
  id: AlbumPhotoId;
  locale: Locale;
  sizes: string;
  priority?: boolean;
  decorative?: boolean;
  className?: string;
}) {
  const [height, ru, he] = album[id];
  const base = `/album/${id}-`;
  return (
    // The static site serves pre-sized WebP files directly.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={`${base}832.webp`}
      srcSet={`${base}416.webp 416w, ${base}832.webp 832w`}
      sizes={sizes}
      width={832}
      height={height}
      alt={decorative ? "" : locale === "he" ? he : ru}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      draggable={false}
      decoding="async"
    />
  );
}
