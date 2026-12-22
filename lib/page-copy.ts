import type { Locale } from "@/lib/i18n";
import { googleReviews } from "@/lib/google-reviews";

type TextCard = {
  title: string;
  text: string;
};

type PageCopy = {
  about: {
    hero: {
      eyebrow: string;
      title: string;
      body: string;
      primaryCta: string;
      secondaryCta: string;
      imageAlt: string;
      ratingTitle: string;
      ratingCaption: string;
    };
    statsIntro: {
      eyebrow: string;
      title: string;
    };
    stats: readonly {
      value: string;
      suffix: string;
      label: string;
    }[];
    missionIntro: {
      eyebrow: string;
      title: string;
      description: string;
    };
    mission: readonly TextCard[];
    trustIntro: {
      eyebrow: string;
      title: string;
    };
    trust: readonly TextCard[];
    team: {
      eyebrow: string;
      title: string;
      body: string;
      bullets: readonly string[];
      imageAltPrimary: string;
      imageAltSecondary: string;
    };
    finalCta: {
      title: string;
      description: string;
      emailPrefix: string;
    };
  };
  formats: {
    hero: {
      eyebrow: string;
      title: string;
      description: string;
    };
    items: readonly TextCard[];
    benefitsIntro: {
      eyebrow: string;
      title: string;
    };
    benefits: readonly TextCard[];
    cta: {
      badge: string;
      title: string;
      description: string;
      allPrograms: string;
      discuss: string;
      map: string;
    };
  };
  gallery: {
    hero: {
      eyebrow: string;
      title: string;
      description: string;
      rating: string;
      reviewsCta: string;
      youtube: string;
    };
    trust: readonly string[];
    photos: {
      eyebrow: string;
      title: string;
      description: string;
    };
    reviews: {
      eyebrow: string;
      title: string;
      rating: string;
      suffix: string;
      reviewsCta: string;
    };
    videos: {
      eyebrow: string;
      title: string;
      description: string;
      allYoutube: string;
    };
    finalCta: {
      title: string;
      description: string;
      map: string;
    };
    alt: {
      gallery: string;
      review: string;
      media: string;
    };
    linkLabels: {
      facebookReviews: string;
      youtubeVideo: string;
    };
  };
  contacts: {
    hero: {
      eyebrow: string;
      title: string;
      description: string;
    };
    sections: {
      contactEyebrow: string;
      contactTitle: string;
      assuranceEyebrow: string;
      assuranceTitle: string;
    };
    cards: {
      whatsapp: TextCard & { cta: string };
      phone: TextCard & { cta: string };
      email: TextCard & { cta: string };
      social: TextCard;
    };
    assurance: readonly TextCard[];
    ctaStrip: {
      title: string;
      text: string;
    };
    trustLine: string;
    catalogLead: string;
    catalogLink: string;
  };
};

export const PAGE_COPY = {
  ru: {
    about: {
      hero: {
        eyebrow: "О нас",
        title: "Мы дарим детям радость - уже 11 лет",
        body:
          "«Мишаня в Стране Чудес» - это команда из агентства Royal Event Israel, которая превращает дни рождения в настоящую сказку. От домашнего праздника до большого шоу с любимыми героями - мы берём на себя всё, а вы наслаждаетесь счастьем ребёнка.",
        primaryCta: "Обсудить праздник",
        secondaryCta: "Наши программы",
        imageAlt: "Праздник Мишани: дети и любимые персонажи",
        ratingTitle: googleReviews.ru.caption,
        ratingCaption: "Посмотреть отзывы",
      },
      statsIntro: {
        eyebrow: "Цифры, которым верят",
        title: "За 11 лет мы стали частью тысяч семейных историй",
      },
      stats: [
        { value: "11", suffix: " лет", label: "дарим радость детям" },
        { value: "10 000", suffix: "+", label: "проведённых праздников" },
        { value: googleReviews.ru.count, suffix: "", label: googleReviews.ru.label },
        { value: "80", suffix: "+", label: "любимых персонажей" },
      ],
      missionIntro: {
        eyebrow: "Наша миссия",
        title: "Дарить детям радость и настоящие эмоции",
        description:
          "Мы верим, что детство складывается из ярких моментов. Поэтому каждый праздник делаем так, будто он - для нашего собственного ребёнка.",
      },
      mission: [
        {
          title: "Эмоции, а не просто шоу",
          text: "Дети - герои собственной сказки: они в центре истории, а не зрители со стороны.",
        },
        {
          title: "Под каждого ребёнка",
          text: "Сценарий настраиваем под возраст, характер, место и любимых героев именно вашего малыша.",
        },
        {
          title: "Воспоминания на всю жизнь",
          text: "Яркие фото, счастливые лица и день, который ребёнок и родители будут вспоминать с улыбкой.",
        },
      ],
      trustIntro: {
        eyebrow: "Почему нам доверяют",
        title: "Опыт, который чувствуешь с первой минуты",
      },
      trust: [
        {
          title: "Мэрии и детские сады",
          text: "Городские праздники и мероприятия в садах доверяют нам - мы работаем по договору и точно в срок.",
        },
        {
          title: "Тысячи семей",
          text: "Родители возвращаются к нам год за годом и советуют нас друзьям.",
        },
        {
          title: "На русском и иврите",
          text: "Ведущие говорят на языке ваших гостей - праздник комфортен и понятен всей семье.",
        },
        {
          title: "По всему Израилю",
          text: "Приезжаем в любой город: дом, зал, детский сад или площадка под открытым небом.",
        },
      ],
      team: {
        eyebrow: "Наша команда",
        title: "Харизматичные ведущие, которых обожают дети",
        body:
          "За каждым праздником стоят артисты, которые живут этим делом. Они умеют завладеть вниманием малышей и подростков, мгновенно подстроиться под настроение и превратить любой момент в маленькое чудо.",
        bullets: [
          "Профессиональные актёры и аниматоры с опытом",
          "Свой реквизит, костюмы и понятный тайминг",
          "Говорят на русском и иврите",
        ],
        imageAltPrimary: "Ведущая Мишани на детском празднике",
        imageAltSecondary: "Шоу-программа Мишани с детьми",
      },
      finalCta: {
        title: "Напишите нам - и начнём готовить сказку",
        description:
          "Расскажите про вашего ребёнка и дату праздника - подберём идеальную программу и ответим на все вопросы.",
        emailPrefix: "Или на почту",
      },
    },
    formats: {
      hero: {
        eyebrow: "Форматы",
        title: "Праздник в любом месте и формате",
        description:
          "Вы выбираете формат, а мы настраиваем его под возраст, место и гостей. Один и тот же герой может работать по-разному: дома, в парке, в зале, в садике или на большом семейном событии - поэтому начинаем с того, что комфортно вашей семье.",
      },
      items: [
        {
          title: "День рождения дома",
          text: "Герои, ведущие, шоу и сценарий под возраст ребёнка - прямо у вас в гостиной.",
        },
        {
          title: "В детском саду",
          text: "Праздники для групп, сезонные события и выездные шоу прямо в садике.",
        },
        {
          title: "В зале или ресторане",
          text: "Большая программа с шоу-блоками, музыкой и анимацией для всей компании гостей.",
        },
        {
          title: "На улице и в парке",
          text: "Активные игры, пенная вечеринка и шоу на свежем воздухе для подвижных детей.",
        },
        {
          title: "В школе",
          text: "Выпускные, классные праздники и интерактивные шоу для школьников любого возраста.",
        },
        {
          title: "Бар / Бат мицва",
          text: "Детская часть, интерактив, ведущие и шоу-блоки для большого семейного события.",
        },
        {
          title: "Корпоратив с детьми",
          text: "Детская зона, активности и аниматоры на взрослых и семейных мероприятиях.",
        },
        {
          title: "Городские праздники и мэрии",
          text: "Большие события: несколько зон, команда, фото, видео, музыка и активности.",
        },
      ],
      benefitsIntro: {
        eyebrow: "Под вашу семью",
        title: "Подстроимся под место, возраст и язык",
      },
      benefits: [
        {
          title: "Под любое место и возраст",
          text: "Один герой работает по-разному дома, в зале или на улице - сценарий подстроим.",
        },
        {
          title: "На русском и иврите",
          text: "Ведущие говорят на языке ваших гостей - праздник комфортен всей семье.",
        },
        {
          title: "11 лет и 10 000+ праздников",
          text: "Нам доверяют тысячи семей, детские сады и мэрии по всему Израилю.",
        },
      ],
      cta: {
        badge: "Готовые программы",
        title: "Не уверены в формате? Поможем выбрать",
        description:
          "Посмотрите готовые программы с понятной ценой или напишите нам - подберём героев, шоу и формат под вашего ребёнка и место праздника.",
        allPrograms: "Все программы и цены",
        discuss: "Обсудить мой формат",
        map: "Работаем по всему Израилю",
      },
    },
    gallery: {
      hero: {
        eyebrow: "Фото · видео · отзывы",
        title: "Реальные праздники и счастливые дети.",
        description:
          "Не верьте на слово - смотрите сами. Живые фото с мероприятий, видео шоу-программ и сотни отзывов родителей, которые возвращаются к нам год за годом.",
        rating: googleReviews.ru.summary,
        reviewsCta: googleReviews.ru.cta,
        youtube: "Видео на YouTube",
      },
      trust: [
        "10 000+ праздников",
        "11 лет на сцене",
        "Свой реквизит и костюмы",
        "Бронь даты за минуту",
        "Ведём на русском и иврите",
        "Любим то, что делаем",
      ],
      photos: {
        eyebrow: "Галерея",
        title: "Фото с наших праздников",
        description:
          "Дни рождения, шоу-программы, ростовые куклы, неон, мыльные пузыри и любимые герои - для малышей, мальчишек и принцесс любого возраста.",
      },
      reviews: {
        eyebrow: "Отзывы",
        title: "Что пишут родители",
        rating: googleReviews.ru.summary,
        suffix: "Ниже - скриншоты отзывов из Facebook.",
        reviewsCta: googleReviews.ru.cta,
      },
      videos: {
        eyebrow: "Видео",
        title: "Смотрите праздники в движении",
        description:
          "Нажмите на превью, чтобы открыть ролик на YouTube - шоу трансформеров, фокусник, принцессы, Маша и Медведь и другие любимые программы.",
        allYoutube: "Все видео на YouTube",
      },
      finalCta: {
        title: "Хотите такой же праздник для вашего ребёнка?",
        description:
          "Напишите нам - подберём идеальную программу под возраст и интересы и закрепим дату.",
        map: "Работаем по всему Израилю",
      },
      alt: {
        gallery: "Фото с детского праздника Мишани",
        review: "Отзывы родителей о праздниках Мишани",
        media: "Видео с детских праздников Мишани",
      },
      linkLabels: {
        facebookReviews: "Все отзывы на Facebook",
        youtubeVideo: "Видео на YouTube",
      },
    },
    contacts: {
      hero: {
        eyebrow: "Контакты",
        title: "Свяжитесь с нами",
        description:
          "Напишите в WhatsApp - подберём идеальную программу под вашего ребёнка и закрепим дату. Отвечаем быстро и с радостью.",
      },
      sections: {
        contactEyebrow: "Как с нами связаться",
        contactTitle: "Выберите удобный способ",
        assuranceEyebrow: "Что важно знать",
        assuranceTitle: "Рядом, на вашем языке и всегда на связи",
      },
      cards: {
        whatsapp: {
          title: "WhatsApp",
          text: "Самый быстрый способ - ответим в течение нескольких минут.",
          cta: "Написать",
        },
        phone: {
          title: "Телефон",
          text: "Позвоните, если удобнее голосом - всё обсудим и подберём программу.",
          cta: "Позвонить",
        },
        email: {
          title: "Email",
          text: "Напишите письмо - пришлём идеи, форматы и ответим на все вопросы.",
          cta: "Написать письмо",
        },
        social: {
          title: "Соцсети",
          text: "Загляните за фото и видео с праздников - там живые эмоции детей.",
        },
      },
      assurance: [
        {
          title: "Работаем по всему Израилю",
          text: "Приезжаем в любой город - дом, зал, садик, школа, парк или ресторан.",
        },
        {
          title: "Русский и иврит",
          text: "Ведущие говорят на языке ваших гостей - комфортно всей семье.",
        },
        {
          title: "Отвечаем быстро",
          text: "Обычно на связи в течение нескольких минут - поможем закрепить дату.",
        },
      ],
      ctaStrip: {
        title: "Ответим быстро и поможем с выбором",
        text: "Напишите пару слов о ребёнке и дате - остальное решим вместе.",
      },
      trustLine: "11 лет и 10 000+ праздников по всему Израилю",
      catalogLead: "Хотите сперва посмотреть программы?",
      catalogLink: "Открыть каталог",
    },
  },
  he: {
    about: {
      hero: {
        eyebrow: "עלינו",
        title: "אנחנו משמחים ילדים כבר 11 שנים",
        body:
          "מישניה בארץ הפלאות היא צוות מתוך Royal Event Israel שהופך ימי הולדת לקסם. מחגיגה ביתית ועד מופע גדול עם הדמויות האהובות, אנחנו מטפלים בכל הפרטים ואתם נהנים מהשמחה של הילד או הילדה.",
        primaryCta: "לדבר על החגיגה",
        secondaryCta: "התוכניות שלנו",
        imageAlt: "חגיגה של מישניה עם ילדים ודמויות אהובות",
        ratingTitle: googleReviews.he.caption,
        ratingCaption: "לקריאת הביקורות",
      },
      statsIntro: {
        eyebrow: "מספרים שאפשר לסמוך עליהם",
        title: "ב־11 שנים הפכנו לחלק מאלפי סיפורים משפחתיים",
      },
      stats: [
        { value: "11", suffix: " שנים", label: "משמחים ילדים" },
        { value: "10,000", suffix: "+", label: "אירועים שכבר התקיימו" },
        { value: googleReviews.he.count, suffix: "", label: googleReviews.he.label },
        { value: "80", suffix: "+", label: "דמויות אהובות" },
      ],
      missionIntro: {
        eyebrow: "המשימה שלנו",
        title: "לתת לילדים שמחה ורגש אמיתי",
        description:
          "אנחנו מאמינים שילדות נבנית מרגעים צבעוניים. לכן כל חגיגה מקבלת יחס כאילו היא מיועדת לילד או לילדה שלנו.",
      },
      mission: [
        {
          title: "רגש, לא רק מופע",
          text: "הילדים הם הגיבורים של הסיפור: הם במרכז החגיגה ולא רק צופים מהצד.",
        },
        {
          title: "התאמה לכל ילד וילדה",
          text: "התסריט מותאם לגיל, לאופי, למקום ולדמויות שהילד או הילדה הכי אוהבים.",
        },
        {
          title: "זיכרונות לכל החיים",
          text: "תמונות צבעוניות, פנים מאושרות ויום שהילדים וההורים יזכרו בחיוך.",
        },
      ],
      trustIntro: {
        eyebrow: "למה סומכים עלינו",
        title: "ניסיון שמרגישים מהרגע הראשון",
      },
      trust: [
        {
          title: "עיריות וגני ילדים",
          text: "אירועים עירוניים וחגיגות בגנים מתקיימים איתנו בחוזה מסודר, בזמן ובאחריות מלאה.",
        },
        {
          title: "אלפי משפחות",
          text: "הורים חוזרים אלינו שנה אחרי שנה וממליצים עלינו לחברים.",
        },
        {
          title: "בעברית וברוסית",
          text: "המפעילים מדברים בשפה של האורחים שלכם, כדי שכל המשפחה תרגיש בנוח.",
        },
        {
          title: "בכל הארץ",
          text: "אנחנו מגיעים לכל עיר: בית, אולם, גן ילדים או מתחם פתוח.",
        },
      ],
      team: {
        eyebrow: "הצוות שלנו",
        title: "מפעילים כריזמטיים שילדים אוהבים",
        body:
          "מאחורי כל אירוע עומדים אמנים שחיים את הבמה. הם יודעים לתפוס את תשומת הלב של קטנטנים ומתבגרים, להתאים את עצמם לאווירה ולהפוך כל רגע לקסם קטן.",
        bullets: [
          "שחקנים ומפעילים מקצועיים עם ניסיון",
          "אביזרים ותחפושות משלנו ולוח זמנים ברור",
          "מדברים עברית ורוסית",
        ],
        imageAltPrimary: "מפעיל של מישניה ביום הולדת לילדים",
        imageAltSecondary: "תוכנית מופע של מישניה עם ילדים",
      },
      finalCta: {
        title: "כתבו לנו ונתחיל להכין את הקסם",
        description:
          "ספרו לנו על הילד או הילדה ועל תאריך החגיגה, נבחר תוכנית מתאימה ונענה על כל השאלות.",
        emailPrefix: "או במייל",
      },
    },
    formats: {
      hero: {
        eyebrow: "פורמטים",
        title: "חגיגה בכל מקום ובכל פורמט",
        description:
          "אתם בוחרים את הסגנון, ואנחנו מתאימים אותו לגיל, למקום ולאורחים. אותה דמות יכולה לקבל קצב ואופי שונים בבית, בפארק, באולם, בגן או באירוע משפחתי גדול, לכן מתחילים במה שנוח למשפחה שלכם.",
      },
      items: [
        {
          title: "יום הולדת בבית",
          text: "דמויות, מפעילים, מופעים ותסריט לפי גיל הילד או הילדה, ממש בסלון שלכם.",
        },
        {
          title: "בגן ילדים",
          text: "חגיגות לקבוצות, אירועים עונתיים ומופעים ניידים שמגיעים לגן.",
        },
        {
          title: "באולם או במסעדה",
          text: "תוכנית גדולה עם קטעי מופע, מוזיקה והפעלה לכל קבוצת האורחים.",
        },
        {
          title: "בחוץ ובפארק",
          text: "משחקים פעילים, מסיבת קצף ומופעים באוויר הפתוח לילדים שאוהבים לזוז.",
        },
        {
          title: "בבית ספר",
          text: "מסיבות סיום, אירועי כיתה ומופעים אינטראקטיביים לילדי בית ספר בכל גיל.",
        },
        {
          title: "בר / בת מצווה",
          text: "חלק לילדים, אינטראקציה, מפעילים וקטעי מופע לאירוע משפחתי גדול.",
        },
        {
          title: "אירוע חברה עם ילדים",
          text: "מתחם ילדים, פעילויות ומפעילים באירועים עסקיים ומשפחתיים.",
        },
        {
          title: "אירועי עירייה",
          text: "אירועים גדולים עם כמה מתחמים, צוות, צילום, וידאו, מוזיקה ופעילויות.",
        },
      ],
      benefitsIntro: {
        eyebrow: "למשפחה שלכם",
        title: "נתאים למקום, לגיל ולשפה",
      },
      benefits: [
        {
          title: "לכל מקום ולכל גיל",
          text: "אותה דמות מקבלת אופי אחר בבית, באולם או בחוץ, ואנחנו מתאימים את התסריט.",
        },
        {
          title: "בעברית וברוסית",
          text: "המפעילים מדברים בשפה של האורחים שלכם, כדי שכל המשפחה תרגיש בנוח.",
        },
        {
          title: "11 שנים ו־10,000+ אירועים",
          text: "אלפי משפחות, גנים ועיריות ברחבי ישראל כבר סומכים עלינו.",
        },
      ],
      cta: {
        badge: "תוכניות מוכנות",
        title: "לא בטוחים איזה פורמט מתאים? נעזור לבחור",
        description:
          "ראו תוכניות מוכנות עם מחיר ברור או כתבו לנו, ונתאים דמויות, מופעים ופורמט לילד או לילדה ולמקום החגיגה.",
        allPrograms: "כל התוכניות והמחירים",
        discuss: "לדבר על הפורמט שלי",
        map: "מגיעים לכל הארץ",
      },
    },
    gallery: {
      hero: {
        eyebrow: "תמונות · סרטונים · ביקורות",
        title: "אירועים אמיתיים וילדים מאושרים",
        description:
          "אל תסתפקו במילים, תראו בעצמכם. תמונות חיות מאירועים, סרטוני מופעים ומאות ביקורות הורים שחוזרים אלינו שנה אחרי שנה.",
        rating: googleReviews.he.summary,
        reviewsCta: googleReviews.he.cta,
        youtube: "סרטונים ב־YouTube",
      },
      trust: [
        "10,000+ אירועים",
        "11 שנים על הבמה",
        "אביזרים ותחפושות משלנו",
        "שריון תאריך בדקה",
        "מפעילים בעברית וברוסית",
        "אוהבים את מה שאנחנו עושים",
      ],
      photos: {
        eyebrow: "גלריה",
        title: "תמונות מהאירועים שלנו",
        description:
          "ימי הולדת, מופעים, בובות ענק, ניאון, בועות סבון ודמויות אהובות לקטנטנים, לבנים ולנסיכות בכל גיל.",
      },
      reviews: {
        eyebrow: "ביקורות",
        title: "מה הורים כותבים",
        rating: googleReviews.he.summary,
        suffix: "בהמשך מוצגים צילומי מסך של ביקורות מפייסבוק.",
        reviewsCta: googleReviews.he.cta,
      },
      videos: {
        eyebrow: "סרטונים",
        title: "ראו את החגיגה בתנועה",
        description:
          "לחצו על התמונה המקדימה כדי לפתוח סרטון ב־YouTube עם רובוטריקים, קוסם, נסיכות, מאשה והדוב ועוד תוכניות אהובות.",
        allYoutube: "כל הסרטונים ב־YouTube",
      },
      finalCta: {
        title: "רוצים חגיגה כזו לילד או לילדה שלכם?",
        description:
          "כתבו לנו, נתאים תוכנית מושלמת לפי גיל ותחומי עניין ונשריין את התאריך.",
        map: "מגיעים לכל הארץ",
      },
      alt: {
        gallery: "תמונה מיום הולדת לילדים של מישניה",
        review: "ביקורת הורים על יום הולדת של מישניה",
        media: "סרטון מיום הולדת לילדים של מישניה",
      },
      linkLabels: {
        facebookReviews: "כל הביקורות ב-Facebook",
        youtubeVideo: "סרטון ב־YouTube",
      },
    },
    contacts: {
      hero: {
        eyebrow: "יצירת קשר",
        title: "דברו איתנו",
        description:
          "כתבו בוואטסאפ, נתאים תוכנית מושלמת לילד או לילדה שלכם ונשריין את התאריך. אנחנו עונים מהר ובשמחה.",
      },
      sections: {
        contactEyebrow: "איך ליצור קשר",
        contactTitle: "בחרו את הדרך שנוחה לכם",
        assuranceEyebrow: "מה חשוב לדעת",
        assuranceTitle: "קרוב, בשפה שלכם וזמינים לכם",
      },
      cards: {
        whatsapp: {
          title: "WhatsApp",
          text: "הדרך הכי מהירה - בדרך כלל נענה תוך כמה דקות.",
          cta: "לכתוב",
        },
        phone: {
          title: "טלפון",
          text: "אפשר גם להתקשר, נדבר, נבין את הצורך ונבחר תוכנית.",
          cta: "להתקשר",
        },
        email: {
          title: "אימייל",
          text: "כתבו לנו מייל ונשלח רעיונות, פורמטים ותשובות לכל השאלות.",
          cta: "לשלוח מייל",
        },
        social: {
          title: "רשתות חברתיות",
          text: "היכנסו לראות תמונות וסרטונים מאירועים, שם רואים את הרגש האמיתי.",
        },
      },
      assurance: [
        {
          title: "מגיעים לכל הארץ",
          text: "מגיעים לכל עיר: בית, אולם, גן, בית ספר, פארק או מסעדה.",
        },
        {
          title: "עברית ורוסית",
          text: "המפעילים מדברים בשפה של האורחים שלכם, כדי שכל המשפחה תרגיש בנוח.",
        },
        {
          title: "עונים מהר",
          text: "בדרך כלל אנחנו זמינים תוך כמה דקות ונעזור לשמור את התאריך.",
        },
      ],
      ctaStrip: {
        title: "נענה מהר ונעזור לבחור",
        text: "כתבו כמה מילים על הילד או הילדה והתאריך, ואת השאר נסדר יחד.",
      },
      trustLine: "11 שנים ו־10,000+ אירועים בכל הארץ",
      catalogLead: "רוצים קודם לראות תוכניות?",
      catalogLink: "פתיחת הקטלוג",
    },
  },
} as const satisfies Record<Locale, PageCopy>;

export function getPageCopy(locale: Locale): PageCopy {
  return PAGE_COPY[locale];
}

export function localizeProofImageAlt(
  locale: Locale,
  type: "gallery" | "review" | "media",
  fallback: string,
): string {
  if (locale === "ru") return fallback;
  return PAGE_COPY.he.gallery.alt[type];
}

export function localizeProofLinkLabel(locale: Locale, fallback: string): string {
  if (locale === "ru") return fallback;
  if (fallback.toLowerCase().includes("facebook")) return PAGE_COPY.he.gallery.linkLabels.facebookReviews;
  if (fallback.toLowerCase().includes("youtube")) return PAGE_COPY.he.gallery.linkLabels.youtubeVideo;
  return fallback;
}
