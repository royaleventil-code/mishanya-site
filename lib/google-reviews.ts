// Public Google Maps listing, checked 2026-12-22 (audit). Refresh both figures together.
export const GOOGLE_PLACE_URL = "https://www.google.com/maps/place/?q=place_id:ChIJcVYXCzq3HRURZpNp45P8WLY";
const count = 287;
const rating = 5.0;

function russianReviewNoun(n: number) {
  switch (new Intl.PluralRules("ru").select(n)) {
    case "one": return "отзыв";
    case "few": return "отзыва";
    default: return "отзывов";
  }
}

function reviewText(label: string, score: string, cta: string) {
  const caption = `${count} ${label}`;
  return { count: String(count), label, caption, score, summary: `${caption} · ${score}`, cta };
}

export const googleReviews = {
  ru: reviewText(`${russianReviewNoun(count)} в Google`, rating.toFixed(1).replace(".", ","), "Отзывы в Google"),
  he: reviewText("ביקורות ב-Google", rating.toFixed(1), "ביקורות ב-Google"),
};

// Public Facebook page «Страна Чудес», checked 2026-12-22: «Рекомендовали: 100 % (771)».
export const FACEBOOK_REVIEWS_URL = "https://www.facebook.com/royaleventisrael/reviews";
const facebookCount = 771;

export const facebookReviews = {
  ru: { score: "100%", caption: `рекомендуют · ${facebookCount} ${russianReviewNoun(facebookCount)} в Facebook`, cta: "Отзывы в Facebook" },
  he: { score: "100%", caption: `ממליצים · ${facebookCount} ביקורות ב-Facebook`, cta: "ביקורות ב-Facebook" },
};
