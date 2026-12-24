import { ArrowRight, ChevronDown, Clock3, MessageCircle, Play, Sparkles, UsersRound } from "lucide-react";
import { GreetingAttribution } from "@/components/ded-moroz/GreetingAttribution";
import { greetingQuizPath, greetingTurnaround, newYearMessage, type NewYearProgram } from "@/data/new-year";
import type { Locale } from "@/lib/i18n";
import { whatsappLink } from "@/lib/whatsapp";
import { WinterPhoto } from "./NewYearMedia";
import { GreetingOrderActions } from "./GreetingOrderActions";
import { GreetingPreparation } from "./GreetingPreparation";
import s from "./video-greeting.module.css";

const scenes = [
  {
    photo: "video-story-flight",
    ru: { title: "Полёт над Израилем", text: "«Я в шубе сейчас растаю!» Пока Мишаня удивляется тёплой зиме, внизу мелькают Иерусалим, Тель-Авив и Хайфа. Узнаете знакомые места?", alt: "Дед Мороз и Мишаня в санях над ночной Хайфой" },
    he: { title: "טיסה מעל ישראל", text: "״אני נמס בתוך המעיל הזה!״ בזמן שמישניה מתפלא כמה חם כאן בחורף, המזחלת חולפת מעל ירושלים, תל אביב וחיפה. מזהים את המקומות המוכרים?", alt: "דד מורוז ומישניה במזחלת מעל חיפה בלילה" },
  },
  {
    photo: "video-story-book",
    ru: { title: "Волшебная книга", text: "Ребёнок зовёт Мишаню, и тот приносит книгу. На золотых страницах появляются ваши снимки. В нашем примере Дед Мороз даже знает, что Даниэль научился ездить на велосипеде.", alt: "Книга Деда Мороза раскрывается, и страницы светятся золотом" },
    he: { title: "ספר הקסמים", text: "הילדים קוראים למישניה והוא מביא את הספר. על הדפים המוזהבים מופיעות התמונות שלכם. בסרטון לדוגמה דד מורוז אפילו יודע שדניאל למד לרכוב על אופניים.", alt: "ספר הקסמים נפתח והדפים זוהרים באור זהוב" },
  },
  {
    photo: "video-story-wish",
    className: s.wish,
    ru: { title: "Заветное желание", text: "На странице появляется семейное фото. Дед Мороз просит обнять маму и папу, положить ладошки на сердце и загадать желание.", alt: "Золотые искры над ладонями Деда Мороза" },
    he: { title: "משאלה מהלב", text: "התמונה המשפחתית מופיעה בספר. דד מורוז מזמין את הילדים לחבק את אמא ואבא, להניח את הידיים על הלב ולבקש משאלה.", alt: "ניצוצות זהובים מעל כפות ידיו של דד מורוז" },
  },
  {
    photo: "video-story-tree",
    ru: { title: "Ёлочка, гори!", text: "Ребёнок вытягивает руки и вместе с Мишаней, Снегурочкой и Дедом Морозом считает до трёх. Ещё раз, погромче! И ёлка загорается.", alt: "На новогодней ёлке зажглись огоньки" },
    he: { title: "מדליקים את עץ החג", text: "הילדים מושיטים ידיים קדימה וסופרים עד שלוש עם מישניה, סנגורוצ׳קה ודד מורוז. עוד פעם, חזק יותר! והאורות על העץ נדלקים.", alt: "האורות על עץ החג נדלקים" },
  },
];

const steps = {
  ru: [
    { title: "Заполните анкету", text: "Выберите количество детей и укажите город. Для каждого ребёнка напишите имя так, как его должен произнести Дед Мороз. Отметьте ударение, укажите возраст и пол." },
    { title: "Добавьте фотографии", text: "Анкета подскажет, куда загрузить каждый снимок. Оставьте своё имя и израильский номер WhatsApp, на который хотите получить видео." },
    { title: "Оплатите и получите видео", text: `Реквизиты для оплаты через Bit пришлём в WhatsApp. В течение ${greetingTurnaround.ru} после оплаты туда же отправим ссылку на готовую видеосказку. Её можно сохранить и пересматривать всей семьёй.` },
  ],
  he: [
    { title: "כתבו לנו בוואטסאפ", text: "ספרו לנו כמה ילדים ישתתפו ובאיזו עיר אתם גרים. ציינו את הגיל והמין של כל ילד וכתבו איך להגות את השם ועל איזו הברה להדגיש." },
    { title: "שלחו את התמונות", text: "שלחו את התמונות לפי הרשימה המתאימה למספר הילדים. נעזור לכם לבחור מה לכתוב בספר הקסמים." },
    { title: "שלמו וקבלו את הסרטון", text: `נשלח בוואטסאפ את הפרטים לתשלום ב־Bit. תוך ${greetingTurnaround.he} ממועד התשלום תקבלו באותה שיחה קישור לסרטון. תוכלו לשמור אותו ולצפות בו שוב עם כל המשפחה.` },
  ],
};

export function NewYearVideoGreeting({ locale, program }: { locale: Locale; program: NewYearProgram }) {
  const he = locale === "he";
  const option = program.options[0];
  const href = whatsappLink(newYearMessage(program, option, locale));
  const prepare = he ? "מה להכין" : "Что подготовить";
  const order = he ? "איך מזמינים" : "Как заказать";

  return <article className={s.greeting}>
    <GreetingAttribution />
    <section className={s.hero} aria-labelledby="greeting-title">
      <div className={s.intro}>
        <h1 id="greeting-title">{program.name[locale]}</h1>
        <p>{he
          ? "המזחלת טסה מעל ישראל. פתאום דד מורוז מזכיר את העיר שלכם וקורא לילדים בשמם! הוא פותח את ספר הקסמים, ובין הדפים… התמונות של המשפחה שלכם."
          : "Сани летят над Израилем. И вдруг Дед Мороз называет ваш город, а следом — имя вашего ребёнка! Он открывает волшебную книгу, а там… фотографии вашей семьи."}</p>
      </div>
      <a className={s.poster} href="https://www.youtube.com/watch?v=HKAMrUrXrC8" target="_blank" rel="noopener noreferrer"
        aria-label={he ? "לצפייה בסרטון לדוגמה ב־YouTube" : "Смотреть пример видеопоздравления на YouTube"}>
        <WinterPhoto name={program.photo ?? "video-greeting-book"} alt={he ? "דד מורוז, סנגורוצ׳קה ומישניה סביב ספר קסום פתוח" : "Дед Мороз, Снегурочка и Мишаня над раскрытой волшебной книгой"}
          eager sizes="(max-width: 625px) calc(100vw - 36px), (max-width: 839px) 575px, (max-width: 1136px) calc(51vw - 40px), 533px" />
        <span className={s.watch}><span><Play size={18} fill="currentColor" aria-hidden /></span>{he ? "צפו בדוגמה" : "Смотреть пример"}</span>
      </a>
      <ul className={s.facts} role="list">
        <li><Clock3 aria-hidden />{he ? "כ־6 דקות" : "Около 6 минут"}</li>
        <li><MessageCircle aria-hidden />{he ? "ברוסית" : "На русском"}</li>
        <li><UsersRound aria-hidden />{he ? "עד 4 ילדים" : "1–4 ребёнка"}</li>
      </ul>
      <div className={s.offer}>
        <div className={s.amount}><strong><bdi>{option.price} ₪</bdi></strong>{he ? "לסרטון האישי" : "за готовую видеосказку"}</div>
        <p className={s.delivery}>
          <MessageCircle size={19} aria-hidden />
          {he ? <span>קישור לסרטון יישלח בוואטסאפ<br />תוך <b>{greetingTurnaround.he}</b> מהתשלום</span>
            : <span>Ссылку на видео пришлём в WhatsApp<br />в течение <b>{greetingTurnaround.ru}</b> после оплаты</span>}
        </p>
        <GreetingOrderActions locale={locale} inquiryHref={href} />
      </div>
    </section>
    <nav className={s.shortcuts} aria-label={he ? "מעבר לחלק בעמוד" : "Перейти к разделу"}>
      <a href="#prepare">{prepare}<ChevronDown size={16} aria-hidden /></a>
      <a href="#how-to-order">{order}<ChevronDown size={16} aria-hidden /></a>
    </nav>
    <section className={s.story} id="story" aria-labelledby="story-title">
      <h2 id="story-title"><Sparkles size={29} strokeWidth={1.6} aria-hidden />{he ? "מה מחכה לילדים?" : "Что ждёт ребёнка"}</h2>
      <ol className={s.scenes} role="list">
        {scenes.map(scene => <li key={scene.photo}>
          <WinterPhoto name={scene.photo} alt={scene[locale].alt} className={scene.className}
            sizes="(max-width: 520px) 29vw, (max-width: 839px) 167px, (max-width: 1136px) 16vw, 183px" />
          <div><h3>{scene[locale].title}</h3><p>{scene[locale].text}</p></div>
        </li>)}
      </ol>
      <aside className={s.secret} aria-labelledby="secret-title">
        <WinterPhoto name="video-story-gift" alt={he ? "סנגורוצ׳קה קורצת ומסמנת לשמור סוד בזמן שדד מורוז מציג את המתנה" : "Снегурочка подмигивает и прикладывает палец к губам, пока Дед Мороз показывает подарок"}
          sizes="(max-width: 625px) calc(100vw - 36px), (max-width: 839px) 575px, (max-width: 1136px) calc(40vw - 30px), 424px" />
        <div>
          <h3 id="secret-title">{he ? "סוד קטן להורים" : "Секрет для родителей"}</h3>
          <p>{he
            ? "בסוף הסיפור מישניה מוצא בסדנה קופסה עם שם הילד או הילדה. דד מורוז מכריז שהמתנה עומדת לעוף אליכם הביתה ונוגע בקופסה במטה הקסמים."
            : "В финале Мишаня найдёт в мастерской коробку с именем ребёнка. Дед Мороз скажет, что подарок сейчас полетит к вам домой, и коснётся коробки посохом."}</p>
          <p>{he
            ? "כתבו מראש את השם על המתנה שלכם והחביאו אותה מתחת לעץ. כשהקופסה נעלמת מהמסך, לחשו לילדים ״בואו נבדוק אם היא כבר הגיעה!״"
            : "Заранее подпишите свой подарок и спрячьте его под ёлкой. «А давай проверим, долетел?» — шепните ребёнку, когда коробка исчезнет с экрана."}</p>
          <p>{he ? "המחיר כולל את הסרטון. את המתנה שמתחת לעץ אתם מכינים בעצמכם." : "В стоимость входит видеопоздравление. Подарок под ёлку вы готовите сами."}</p>
        </div>
      </aside>
    </section>
    <div className={s.guide}>
      <GreetingPreparation locale={locale} price={option.price} />
      <section id="how-to-order" aria-labelledby="greeting-order-title">
        <h2 id="greeting-order-title">{order}</h2>
        <ol className={s.steps} role="list">
          {steps[locale].map(({ title, text }, i) => <li key={title}>
            <span aria-hidden>{i + 1}</span>
            <div><h3>{i === 0 && !he ? <a href={greetingQuizPath}>{title}</a> : title}</h3><p>{text}</p></div>
          </li>)}
        </ol>
        <a className={s.orderLink} href={he ? href : greetingQuizPath} target={he ? "_blank" : undefined} rel={he ? "noopener noreferrer" : undefined}>
          {he ? "להזמנה בוואטסאפ" : "Заказать видеопоздравление"}<ArrowRight size={18} aria-hidden />
        </a>
        {he && <a className={s.orderLink} href={greetingQuizPath}>
          ביצוע הזמנה (טופס ברוסית)<ArrowRight size={18} aria-hidden />
        </a>}
      </section>
    </div>
  </article>;
}
