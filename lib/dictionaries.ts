import type { Locale } from "@/lib/i18n";
import { GOOGLE_PLACE_URL, googleReviews } from "@/lib/google-reviews";

export type Dictionary = {
  brand: {
    name: string;
    shortName: string;
    logo: string;
    logoAlt: string;
    siteDescription: string;
    footerDescription: string;
  };
  common: {
    programs: string;
    newYearPrograms: string;
    newYearProgramsTitle: string;
    newYearProgramsDescription: string;
    chooseProgramFormat: string;
    chooseProgramFormatDescription: string;
    allPrograms: string;
    allProgramsTitle: string;
    home: string;
    byAgeTitle: string;
    openInCatalog: string;
    programsIndexTitle: string;
    formats: string;
    gallery: string;
    galleryShort: string;
    about: string;
    contacts: string;
    whatsapp: string;
    writeWhatsapp: string;
    phoneLabel: string;
    social: string;
    site: string;
    open: string;
    comingSoon: string;
    languageSwitchLabel: string;
    prices: string;
    pricesDialogTitle: string;
    chooseChildAge: string;
    chooseChildAgeDescription: string;
    closePrices: string;
    boys: string;
    girls: string;
    ageRange: string;
    chooseAge: string;
    helpChooseProgram: string;
    citiesTitle: string;
    faqShort: string;
  };
  city: {
    programsTitle: string;
    programsNote: (count: number) => string;
    proofTitle: string;
    faqTitle: string;
    otherCitiesTitle: string;
    ctaTitle: string;
    ctaButton: (city: string) => string;
  };
  program: {
    relatedTitle: string;
  };
  home: {
    hero: {
      badge: string;
      titleStart: string;
      titleAccent: string;
      titleEnd: string;
      programsCta: string;
      personalCta: string;
      imageAlt: string;
      ratingCaption: string;
      partiesCaption: string;
      advantages: readonly {
        value: string;
        href?: string;
        label: string;
        color: string;
      }[];
    };
    programs: {
      eyebrow: string;
      title: string;
      description: string;
      priceNote: string;
      allCta: string;
    };
    heroesStrip: {
      eyebrow: string;
      title: string;
      description: string;
    };
    whyUs: {
      eyebrow: string;
      title: string;
      items: readonly { title: string; text: string; color: string }[];
    };
    howItWorks: {
      eyebrow: string;
      title: string;
      steps: readonly { title: string; text: string; color: string }[];
      cta: string;
    };
    socialProof: {
      title: string;
      description: string;
      reviewsCta: string;
      video: string;
      photoAlt: string;
    };
    faq: {
      eyebrow: string;
      title: string;
      items: readonly { q: string; a: string }[];
    };
    finalCta: {
      title: string;
      description: string;
    };
  };
  catalog: {
    moods: Record<string, string>;
    ageIntros: Record<"boy" | "girl", Record<number, { lead: string; body: string }>>;
    fallbackIntro: { lead: string; body: string };
    labels: {
      boyAudience: string;
      girlAudience: string;
      costumeChoice: string;
      mascotChoice: string;
      noPrograms: string;
      ruOnlyBadge: string;
      indoorOnly: string;
      details: string;
      detailsArrow: string;
      unlimitedKids: string;
      upToKids: (count: number) => string;
      writeAboutProgram: (programTitle: string, priceLabel: string) => string;
      modalAria: (programTitle: string) => string;
      duration: string;
      team: string;
      kids: string;
      important: string;
      priceFrom: string;
      price: string;
      priceCityNote: string;
      includes: string;
      bonus: string;
      video: (index?: number) => string;
      close: string;
      previous: string;
      next: string;
      addonsTitle: string;
      addonsDescription: string;
      addonPricePrefix: string;
      summaryTitle: string;
      selected: string;
      program: string;
      addon: string;
      addons: string;
      total: string;
      variants: (count: number) => string;
      ruOnlyNotice: string;
      indoorNotice: string;
    };
    howItWorks: {
      eyebrow: string;
      title: string;
      steps: readonly { title: string; desc: string; color: string }[];
    };
    trust: readonly { value: string; label: string; color: string; href?: string }[];
    faq: {
      eyebrow: string;
      title: string;
      items: readonly { q: string; a: string }[];
    };
    finalCta: {
      title: string;
      description: string;
    };
    proof: {
      eyebrow: string;
      title: string;
      photos: string;
      reviews: string;
      media: string;
      online: string;
      social: string;
      socialDescription: string;
    };
  };
  a11y: {
    skipToContent: string;
    buttonLabel: string;
    title: string;
    description: string;
    fontSize: string;
    fontLevels: readonly [string, string, string, string];
    decreaseFont: string;
    increaseFont: string;
    contrast: string;
    grayscale: string;
    highlightLinks: string;
    readableFont: string;
    stopAnimations: string;
    bigCursor: string;
    reset: string;
    statementLink: string;
    close: string;
  };
};

export const DICTIONARIES = {
  ru: {
    brand: {
      name: "Мишаня в Стране Чудес",
      shortName: "Мишаня",
      logo: "/logo-ru.png",
      logoAlt: "Мишаня в Стране Чудес",
      siteDescription:
        "Аниматоры и детские праздники в Израиле: 40 программ с любимыми героями, шоу и цены сразу на сайте. 11 лет опыта, 10 000+ праздников на русском и иврите.",
      footerDescription:
        "Детские праздники, шоу и персонажи в Израиле. Также: Михаил в Стране Чудес, Страна Чудес.",
    },
    common: {
      programs: "Программы",
      newYearPrograms: "Новогодние программы",
      newYearProgramsTitle: "Новогодние программы 2027",
      newYearProgramsDescription: "Фото, видео, отзывы и цены",
      chooseProgramFormat: "Выберите праздник",
      chooseProgramFormatDescription: "Выберите возраст для дня рождения или откройте новогодние программы.",
      allPrograms: "Все программы",
      allProgramsTitle: "Все программы Мишани",
      home: "Главная",
      byAgeTitle: "Праздник по возрасту",
      openInCatalog: "Открыть в каталоге с выбором героя",
      programsIndexTitle: "Страницы программ",
      formats: "Форматы",
      gallery: "Фото и видео",
      galleryShort: "Фото",
      about: "О нас",
      contacts: "Контакты",
      whatsapp: "WhatsApp",
      writeWhatsapp: "Написать в WhatsApp",
      phoneLabel: "Телефон",
      social: "Соцсети",
      site: "Сайт",
      open: "Открыть",
      comingSoon: "Ссылка скоро",
      languageSwitchLabel: "Переключить язык",
      prices: "Цены",
      pricesDialogTitle: "Программы и цены",
      chooseChildAge: "Выберите возраст ребёнка",
      chooseChildAgeDescription:
        "Так сайт покажет программы, которые подходят именно вашему ребёнку.",
      closePrices: "Закрыть цены",
      boys: "Для мальчиков",
      girls: "Для девочек",
      ageRange: "1-10 лет",
      chooseAge: "выбрать возраст",
      helpChooseProgram: "Помощь в подборе программы",
      citiesTitle: "Города",
      faqShort: "Вопросы и ответы",
    },
    city: {
      programsTitle: "Популярные программы",
      programsNote: (count: number) =>
        `Это лишь часть каталога - всего у Мишани ${count} программ под любой возраст.`,
      proofTitle: "Мы уже праздновали здесь",
      faqTitle: "Частые вопросы",
      otherCitiesTitle: "Мы работаем и в других городах",
      ctaTitle: "Расскажите, где и когда праздник - подберём программу и посчитаем цену",
      ctaButton: (city: string) => `Хочу праздник ${city}`,
    },
    program: {
      relatedTitle: "Похожие программы",
    },
    home: {
      hero: {
        badge: googleReviews.ru.summary,
        titleStart: "Праздник",
        titleAccent: "мечты",
        titleEnd: "для вашего ребёнка",
        programsCta: "Смотреть программы",
        personalCta: "Подобрать под ребёнка",
        imageAlt: "Герои и персонажи Мишани для детского праздника",
        ratingCaption: googleReviews.ru.caption,
        partiesCaption: "праздников",
        advantages: [
          {
            value: "11 лет",
            label: "дарим праздники в Израиле",
            color: "#ff9f0a",
          },
          {
            value: "10 000+",
            label: "праздников провели",
            color: "#0a84ff",
          },
          {
            value: googleReviews.ru.count,
            href: GOOGLE_PLACE_URL,
            label: googleReviews.ru.label,
            color: "#ff375f",
          },
          {
            value: "RU / HE",
            label: "ведущие на русском и иврите",
            color: "#5e5ce6",
          },
        ],
      },
      programs: {
        eyebrow: "Программы",
        title: "Выберите праздник по душе",
        description:
          "Готовые программы с понятной ценой. Любую адаптируем под героя, возраст и формат вашего ребёнка.",
        priceNote: "«Старт» на 60 минут — 1 300 ₪. «Стандарт» на 90 минут — 1 500 ₪.",
        allCta: "Все программы и цены",
      },
      heroesStrip: {
        eyebrow: "Любимые герои",
        title: "80+ персонажей, которых обожают дети",
        description:
          "Супергерои, принцессы, ростовые куклы и тематические образы - подберём любимца вашего ребёнка.",
      },
      whyUs: {
        eyebrow: "Почему Страна Чудес",
        title: "Праздник, который любят и дети, и родители",
        items: [
          {
            color: "#ff375f",
            title: "Любимые герои и яркие шоу",
            text: "80+ персонажей и форматов - от супергероев и принцесс до науки, неона и пены.",
          },
          {
            color: "#0a84ff",
            title: "Под возраст и формат",
            text: "Малышам и школьникам, дома, в зале, в саду или на улице - сценарий подстроим.",
          },
          {
            color: "#ff9f0a",
            title: "На русском и иврите",
            text: "Ведущие говорят на языке ваших гостей - праздник комфортен всей семье.",
          },
          {
            color: "#5e5ce6",
            title: "11 лет и 10 000+ праздников",
            text: "Нам доверяют тысячи семей, детские сады и мэрии по всему Израилю.",
          },
        ],
      },
      howItWorks: {
        eyebrow: "Как это работает",
        title: "Заказать праздник - проще простого",
        cta: "Написать в WhatsApp",
        steps: [
          {
            color: "#25d366",
            title: "Напишите нам",
            text: "В WhatsApp: возраст ребёнка, дата, город и пожелания.",
          },
          {
            color: "#0a84ff",
            title: "Подберём программу",
            text: "Предложим героев, формат и шоу под вашего ребёнка и бюджет.",
          },
          {
            color: "#ff375f",
            title: "Проводим праздник",
            text: "Команда приезжает готовой - вы наслаждаетесь эмоциями детей.",
          },
        ],
      },
      socialProof: {
        title: googleReviews.ru.summary,
        description:
          "Семьи возвращаются к нам год за годом и приводят друзей. Лучшее доказательство - реальные фото, видео и отзывы.",
        reviewsCta: googleReviews.ru.cta,
        video: "Видео с праздников",
        photoAlt: "Фото с детского праздника Мишани",
      },
      faq: {
        eyebrow: "Вопросы",
        title: "Частые вопросы",
        items: [
          {
            q: "Сколько стоит детский праздник?",
            a: "«Старт» на 60 минут стоит 1 300 ₪, «Стандарт» на 90 минут — 1 500 ₪. В обеих программах один аниматор. Итоговая цена зависит от программы и дополнительных опций.",
          },
          {
            q: "Где вы проводите праздники?",
            a: "По всему Израилю: дома, в зале, детском саду, ресторане, парке или на площадке. Подскажем, какой формат лучше под ваше место.",
          },
          {
            q: "На каком языке ведущий?",
            a: "Большинство программ можно провести на русском или иврите. В каталоге есть фильтр по языку. Если в компании говорят на двух языках, напишите нам об этом.",
          },
          {
            q: "Можно выбрать конкретного героя?",
            a: "Да. Найдите героя по имени и откройте подходящую программу. Ведущего в костюме и ростовую куклу можно выбрать отдельно, если оба входят в программу.",
          },
          {
            q: "Как забронировать дату?",
            a: "Пришлите в WhatsApp дату, город и возраст ребёнка. Мы проверим расписание и согласуем с вами время, программу и стоимость. Выбор на сайте сам по себе дату не бронирует.",
          },
        ],
      },
      finalCta: {
        title: "Готовы подарить праздник мечты?",
        description: "Напишите нам - подберём идеальную программу под вашего ребёнка и закрепим дату.",
      },
    },
    catalog: {
      moods: {
        chemistry: "лабораторное шоу",
        neon: "световое шоу",
        "harry-potter": "магический квест",
        "super-heroes": "геройская миссия",
        kpop: "танцевальная сцена",
        tiktok: "челлендж-вечеринка",
        foam: "пенная вечеринка",
      },
      ageIntros: {
        boy: {
          1: {
            lead: "В 1 год праздник должен быть мягким и спокойным.",
            body: "Лучше заходят короткие игры, музыка, мыльные пузыри и добрые герои рядом с родителями, без шума и перегруза.",
          },
          2: {
            lead: "В 2 года мальчикам уже хочется двигаться и всё трогать.",
            body: "Подойдут простые задания, танцы, пузыри, машинки и герои с понятными действиями: побежать, поймать, повторить, победить.",
          },
          3: {
            lead: "В 3 года мальчики любят быть героями маленького приключения.",
            body: "Ниже собраны программы с динамичными персонажами, простыми миссиями, танцами и активными играми без сложных правил.",
          },
          4: {
            lead: "В 4 года уже отлично работают сюжет, команда и герой.",
            body: "Супергерои, спасательные миссии, гонки, весёлые испытания и яркий реквизит помогают детям быстро включиться в праздник.",
          },
          5: {
            lead: "В 5 лет хочется больше драйва и настоящих побед.",
            body: "Подойдут программы с эстафетами, командными заданиями, супергероями, ростовыми куклами и понятным финалом, где именинник в центре.",
          },
          6: {
            lead: "В 6 лет мальчику уже хочется праздника с драйвом, сюжетом и настоящим участием.",
            body: "Мы подбираем программы, где есть движение, командные задания, яркие герои и моменты, в которых именинник чувствует себя главным.",
          },
          7: {
            lead: "В 7 лет праздник должен быть быстрым, смешным и азартным.",
            body: "Хорошо заходят квесты, супергерои, Minecraft-стиль, челленджи, танцевальные задания и игры, где можно проявить характер.",
          },
          8: {
            lead: "В 8 лет дети ценят не только героя, но и саму игру.",
            body: "Нужны задания посложнее, больше юмора, командная динамика, современные темы и шоу-эффекты, чтобы праздник ощущался взрослее.",
          },
          9: {
            lead: "В 9 лет мальчикам важны энергия, стиль и ощущение вызова.",
            body: "Подойдут активные программы, баттлы, командные испытания, современные персонажи и форматы, где дети не просто смотрят, а участвуют.",
          },
          10: {
            lead: "В 10 лет лучше работают взрослый темп и сильная идея.",
            body: "Выбираем программы с сильной подачей: больше шоу, челленджей, юмора, командной борьбы и современных тем для их возраста.",
          },
        },
        girl: {
          1: {
            lead: "В 1 год важны нежность, спокойный ритм и красивые эмоции.",
            body: "Подойдут короткие музыкальные игры, пузыри, мягкие персонажи и сказочная атмосфера, чтобы малышке было комфортно рядом с родителями.",
          },
          2: {
            lead: "В 2 года девочкам чаще всего заходят музыка, движение и мягкое волшебство.",
            body: "Лучше выбирать программы с понятными играми, танцами, пузырями, добрыми героями и красивыми моментами без длинного сюжета.",
          },
          3: {
            lead: "В 3 года особенно работают сказка, музыка и понятный сюжет.",
            body: "Ниже собраны яркие программы с любимыми героинями, танцами, простыми заданиями и красивым финалом для именинницы.",
          },
          4: {
            lead: "В 4 года девочки уже легко входят в роль и верят в историю.",
            body: "Принцессы, единорожки, феи, Леди Баг, танцы и волшебные задания помогают сделать праздник живым, нежным и активным.",
          },
          5: {
            lead: "В 5 лет хочется сказки, движения и внимания к имениннице.",
            body: "Хорошо заходят программы с героиней на выбор, танцами, красивыми заданиями, ростовой куклой и моментами для фото.",
          },
          6: {
            lead: "В 6 лет девочкам уже важны образ, музыка и чувство праздника.",
            body: "Подойдут программы с яркими героинями, танцевальными блоками, шоу-элементами, конкурсами и красивым поздравлением в финале.",
          },
          7: {
            lead: "В 7 лет праздник становится более стильным и самостоятельным.",
            body: "Можно добавлять TikTok-настроение, K-pop, Wednesday, танцы, челленджи и программы, где девочки чувствуют себя частью команды.",
          },
          8: {
            lead: "В 8 лет девочкам важны стиль, музыка и необычный формат.",
            body: "Хорошо работают современные героини, танцевальные задания, K-pop, неон, шоу-эффекты и игры, где есть выбор и самовыражение.",
          },
          9: {
            lead: "В 9 лет хочется уже не малышовый праздник, а яркое событие.",
            body: "Подойдут K-pop, TikTok, Wednesday, неоновые форматы, челленджи, танцы и шоу, где дети выглядят взрослее и увереннее.",
          },
          10: {
            lead: "В 10 лет лучше выбирать формат с характером и современным настроением.",
            body: "Нужны танцы, челленджи, K-pop, неон и эффектные шоу - больше стиля, общения и ярких кадров.",
          },
        },
      },
      fallbackIntro: {
        lead: "Поможем выбрать без лишней путаницы.",
        body: "Ниже собраны программы, с которых проще всего начать выбор. Детали подстроим под ребёнка, площадку и настроение праздника.",
      },
      labels: {
        boyAudience: "мальчик",
        girlAudience: "девочка",
        costumeChoice: "Образ для ведущего",
        mascotChoice: "Ростовая кукла",
        noPrograms: "Для этой подборки пока нет программ.",
        ruOnlyBadge: "Только на русском",
        indoorOnly: "Только в помещении",
        details: "Подробнее",
        detailsArrow: "→",
        unlimitedKids: "Без ограничений",
        upToKids: (count) => `до ${count}`,
        writeAboutProgram: (programTitle, priceLabel) => `Написать про ${programTitle} ${priceLabel}`,
        modalAria: (programTitle) => `Программа ${programTitle}`,
        duration: "длительность",
        team: "команда",
        kids: "детей",
        important: "Важно: ",
        priceFrom: "Стоимость от",
        price: "Стоимость",
        priceCityNote: "Цена зависит от города",
        includes: "Что входит",
        bonus: "Бонус: ",
        video: (index) => `🎥 Смотреть видео ${index ? `№${index}` : ""}`,
        close: "Закрыть",
        previous: "Предыдущая программа",
        next: "Следующая программа",
        addonsTitle: "Можно добавить к празднику",
        addonsDescription: "Опции, которые хорошо подходят к этой программе",
        addonPricePrefix: "от",
        summaryTitle: "Мой праздник",
        selected: "Выбрано",
        program: "Программа",
        addon: "Дополнительная опция",
        addons: "Дополнительные опции",
        total: "Итого",
        variants: (count) => {
          const form = new Intl.PluralRules("ru").select(count);
          const word = form === "one" ? "вариант" : form === "few" ? "варианта" : "вариантов";
          return `${count} ${word}`;
        },
        ruOnlyNotice: "Программа проводится только на русском языке",
        indoorNotice: "Программа проводится только в помещении",
      },
      howItWorks: {
        eyebrow: "Просто и понятно",
        title: "Как мы работаем",
        steps: [
          { title: "Заявка", desc: "Напишите в WhatsApp", color: "#0a84ff" },
          { title: "Подбор", desc: "Согласуем программу и героя", color: "#5e5ce6" },
          { title: "Подтверждение", desc: "Бронируем дату", color: "#ff9f0a" },
          { title: "Праздник", desc: "Приезжаем за час, дарим эмоции", color: "#ff375f" },
        ],
      },
      trust: [
        { value: "10 000+", label: "праздников", color: "#0a84ff" },
        { value: "11 лет", label: "в Израиле", color: "#5e5ce6" },
        { value: googleReviews.ru.count, label: googleReviews.ru.label, href: GOOGLE_PLACE_URL, color: "#ff9f0a" },
        { value: "100M", label: "просмотров YouTube", color: "#ff375f" },
      ],
      faq: {
        eyebrow: "Вопросы",
        title: "Частые вопросы",
        items: [
          {
            q: "Почему именно эти программы?",
            a: "Мы подобрали программы, которые лучше всего подходят для этого возраста и пола - учли интересы и формат. Полный каталог можно посмотреть в общем разделе или спросить менеджера в WhatsApp.",
          },
          {
            q: "Окончательная ли это цена?",
            a: "Да, цена программы фиксированная и указана в карточке. «От» оставляем только у циркового шоу, потому что там состав артистов и формат могут отличаться. Дополнительные опции считаются отдельно, если вы захотите их добавить.",
          },
          {
            q: "Можно ли выбрать другого героя?",
            a: "В каждой программе можно выбрать героя из списка под программой. Если не нашли нужного - напишите менеджеру, у нас более 80 персонажей и мы подберём любого.",
          },
          {
            q: "На каком языке проводится программа?",
            a: "Выберите язык в фильтре каталога. «Мишаня», «ТехноШоу», «Гарри Поттер» и «Барби» проводятся только на русском. Если нужен двуязычный ведущий, обсудим это перед бронированием.",
          },
          {
            q: "Можно ли изменить детали программы?",
            a: "Конечно. Любую программу можно адаптировать под ваш праздник - увеличить длительность, добавить персонажа, поменять активности. Обсудите с менеджером в WhatsApp.",
          },
        ],
      },
      finalCta: {
        title: "Готовы обсудить дату?",
        description: "Напишите в WhatsApp - подберем варианты по дате, возрасту и месту",
      },
      proof: {
        eyebrow: "Фото и отзывы",
        title: "Праздники, которые уже прошли",
        photos: "Фото наших праздников",
        reviews: "Отзывы родителей",
        media: "Видео и контакты",
        online: "Мы онлайн",
        social: "Наши соцсети",
        socialDescription: "Подпишитесь, смотрите видео с праздников и отзывы родителей.",
      },
    },
    a11y: {
      skipToContent: "Перейти к содержимому",
      buttonLabel: "Меню доступности",
      title: "Доступность",
      description: "Настройте сайт под себя - настройки сохраняются.",
      fontSize: "Размер текста",
      fontLevels: ["Обычный", "Крупный", "Очень крупный", "Максимальный"],
      decreaseFont: "Уменьшить текст",
      increaseFont: "Увеличить текст",
      contrast: "Высокий контраст",
      grayscale: "Чёрно-белый режим",
      highlightLinks: "Подсветка ссылок",
      readableFont: "Читаемый шрифт",
      stopAnimations: "Остановить анимации",
      bigCursor: "Крупный курсор",
      reset: "Сбросить настройки",
      statementLink: "Заявление о доступности",
      close: "Закрыть",
    },
  },
  he: {
    brand: {
      name: "מישניה בארץ הפלאות",
      shortName: "מישניה",
      logo: "/logo-he.png",
      logoAlt: "מישניה בארץ הפלאות",
      siteDescription:
        "הפעלות ליום הולדת לילדים בכל הארץ: מפעילים, דמויות ומופעים עם התאמה לגיל, למקום ולאופי המשפחה. 39 תוכניות, 11 שנות ניסיון, 10,000+ אירועים, הנחיה בעברית וברוסית.",
      footerDescription:
        "ימי הולדת, הפעלות לילדים, מופעים ודמויות בישראל. צוותים דוברי עברית ו/או רוסית, בהתאמה לאורחים.",
    },
    common: {
      programs: "תוכניות",
      newYearPrograms: "תוכניות השנה החדשה",
      newYearProgramsTitle: "תוכניות השנה החדשה 2027",
      newYearProgramsDescription: "תמונות, וידאו, חוות דעת ומחירים",
      chooseProgramFormat: "בחרו את החגיגה שלכם",
      chooseProgramFormatDescription: "בחרו גיל ליום הולדת או פתחו את תוכניות השנה החדשה.",
      allPrograms: "כל התוכניות",
      allProgramsTitle: "כל התוכניות של מישניה",
      home: "דף הבית",
      byAgeTitle: "חגיגה לפי גיל",
      openInCatalog: "לצפייה בקטלוג עם בחירת דמות",
      programsIndexTitle: "עמודי התוכניות",
      formats: "פורמטים",
      gallery: "תמונות וסרטונים",
      galleryShort: "תמונות",
      about: "עלינו",
      contacts: "יצירת קשר",
      whatsapp: "WhatsApp",
      writeWhatsapp: "כתבו ב־WhatsApp",
      phoneLabel: "טלפון",
      social: "רשתות",
      site: "אתר",
      open: "פתחו",
      comingSoon: "הקישור יעלה בקרוב",
      languageSwitchLabel: "החלפת שפה",
      prices: "מחירים",
      pricesDialogTitle: "תוכניות ומחירים",
      chooseChildAge: "בחרו את גיל הילד או הילדה",
      chooseChildAgeDescription: "כך האתר יציג תוכניות שמתאימות בדיוק לגיל ולשלב של הילד או הילדה.",
      closePrices: "סגירת מחירים",
      boys: "לבנים",
      girls: "לבנות",
      ageRange: "גיל 1-10",
      chooseAge: "בחרו גיל",
      helpChooseProgram: "עזרה בבחירת תוכנית",
      citiesTitle: "ערים",
      faqShort: "שאלות ותשובות",
    },
    city: {
      programsTitle: "תוכניות פופולריות",
      programsNote: (count: number) => `זה רק חלק מהקטלוג - למישניה ${count} תוכניות לכל גיל.`,
      proofTitle: "כבר חגגנו כאן",
      faqTitle: "שאלות נפוצות",
      otherCitiesTitle: "אנחנו פועלים גם בערים נוספות",
      ctaTitle: "ספרו לנו איפה ומתי החגיגה - נתאים תוכנית ונחשב מחיר",
      ctaButton: (city: string) => `אני רוצה חגיגה ${city}`,
    },
    program: {
      relatedTitle: "תוכניות דומות",
    },
    home: {
      hero: {
        badge: googleReviews.he.summary,
        titleStart: "יום הולדת",
        titleAccent: "מהחלומות",
        titleEnd: "לילד או לילדה שלכם",
        programsCta: "לצפייה בתוכניות",
        personalCta: "התאמה אישית",
        imageAlt: "דמויות וגיבורים של מישניה ליום הולדת לילדים",
        ratingCaption: googleReviews.he.caption,
        partiesCaption: "אירועים",
        advantages: [
          {
            value: "11 שנים",
            label: "יוצרים חגיגות בישראל",
            color: "#ff9f0a",
          },
          {
            value: "10,000+",
            label: "אירועים שכבר הפקנו",
            color: "#0a84ff",
          },
          {
            value: googleReviews.he.count,
            href: GOOGLE_PLACE_URL,
            label: googleReviews.he.label,
            color: "#ff375f",
          },
          {
            value: "RU / HE",
            label: "מנחים בעברית וברוסית",
            color: "#5e5ce6",
          },
        ],
      },
      programs: {
        eyebrow: "תוכניות",
        title: "בחרו את החגיגה שמתאימה לכם",
        description:
          "תוכניות מוכנות להפעלות לילדים, במחיר ברור. כל תוכנית אפשר להתאים לילד או לילדה: לגיל, לדמות ולפורמט.",
        priceNote: 'תוכנית "סטארט" ל־60 דקות עולה 1,300 ₪ ותוכנית "סטנדרט" ל־90 דקות עולה 1,500 ₪.',
        allCta: "כל התוכניות והמחירים",
      },
      heroesStrip: {
        eyebrow: "הדמויות האהובות",
        title: "80+ דמויות שילדים אוהבים",
        description:
          "גיבורי-על, נסיכות, בובות ענק ודמויות נושא, ואנחנו נתאים את הדמות האהובה לילד או לילדה שלכם.",
      },
      whyUs: {
        eyebrow: "למה ארץ הפלאות",
        title: "חגיגה שגם הילדים וגם ההורים אוהבים",
        items: [
          {
            color: "#ff375f",
            title: "דמויות אהובות ומופעים צבעוניים",
            text: "80+ דמויות ופורמטים: מגיבורי-על ונסיכות ועד מדע, ניאון וקצף.",
          },
          {
            color: "#0a84ff",
            title: "התאמה לגיל ולמקום",
            text: "לקטנטנים ולילדי בית ספר, בבית, באולם, בגן או בחוץ, התסריט מותאם אליכם.",
          },
          {
            color: "#ff9f0a",
            title: "בעברית וברוסית",
            text: "המנחים מדברים בשפה של האורחים שלכם, כדי שכל המשפחה תרגיש בנוח.",
          },
          {
            color: "#5e5ce6",
            title: "11 שנים ו־10,000+ אירועים",
            text: "אלפי משפחות, גנים ועיריות ברחבי ישראל כבר סומכים עלינו.",
          },
        ],
      },
      howItWorks: {
        eyebrow: "איך זה עובד",
        title: "להזמין חגיגה זה פשוט",
        cta: "כתבו ב־WhatsApp",
        steps: [
          {
            color: "#25d366",
            title: "כותבים לנו",
            text: "ב־WhatsApp: גיל הילד או הילדה, תאריך, עיר ורצונות מיוחדים.",
          },
          {
            color: "#0a84ff",
            title: "מתאימים תוכנית",
            text: "נציע דמויות, פורמט ומופעים לפי הילד או הילדה והתקציב.",
          },
          {
            color: "#ff375f",
            title: "מפעילים את האירוע",
            text: "הצוות מגיע מוכן, ואתם נהנים מהחיוכים של הילדים.",
          },
        ],
      },
      socialProof: {
        title: googleReviews.he.summary,
        description:
          "משפחות חוזרות אלינו שנה אחרי שנה ומביאות חברים. ההוכחה הכי טובה היא תמונות, סרטונים וביקורות אמיתיות.",
        reviewsCta: googleReviews.he.cta,
        video: "סרטונים מאירועים",
        photoAlt: "תמונה מיום הולדת לילדים של מישניה",
      },
      faq: {
        eyebrow: "שאלות",
        title: "שאלות נפוצות",
        items: [
          {
            q: "כמה עולה יום הולדת לילדים?",
            a: 'תוכנית "סטארט" ל־60 דקות עולה 1,300 ₪ ותוכנית "סטנדרט" ל־90 דקות עולה 1,500 ₪. שתי התוכניות כוללות מפעיל אחד. המחיר הסופי תלוי בתוכנית ובתוספות שתבחרו.',
          },
          {
            q: "איפה אתם עושים אירועים?",
            a: "אנחנו מגיעים אליכם עם הפעלות לילדים לכל הארץ: בבית, באולם, בגן, במסעדה, בפארק או במתחם פתוח. נמליץ לכם איזה פורמט מתאים למקום שלכם.",
          },
          {
            q: "באיזו שפה המנחה?",
            a: "רוב התוכניות מתקיימות בעברית או ברוסית. אפשר לסנן את הרשימה לפי שפה. אם האורחים מדברים בשתי השפות, ספרו לנו על כך.",
          },
          {
            q: "אפשר לבחור דמות מסוימת?",
            a: "כן. חפשו את שם הדמות ופתחו תוכנית מתאימה. אם התוכנית כוללת מנחה בתחפושת ובובת ענק, אפשר לבחור כל אחת מהדמויות בנפרד.",
          },
          {
            q: "איך שומרים תאריך?",
            a: "שלחו לנו בוואטסאפ תאריך, יישוב וגיל. נבדוק זמינות ונתאם ביחד את השעה, הפעילות והמחיר. בחירה באתר לבדה אינה שומרת תאריך.",
          },
        ],
      },
      finalCta: {
        title: "מוכנים לתת לילד או לילדה חגיגה מהחלומות?",
        description: "כתבו לנו, נתאים תוכנית מושלמת לילד או לילדה ונשריין את התאריך.",
      },
    },
    catalog: {
      moods: {
        chemistry: "מופע מעבדה",
        neon: "מופע אורות",
        "harry-potter": "קווסט קסום",
        "super-heroes": "משימת גיבורים",
        kpop: "במת ריקודים",
        tiktok: "מסיבת אתגרים",
        foam: "מסיבת קצף",
      },
      ageIntros: {
        boy: {
          1: {
            lead: "בגיל שנה החגיגה צריכה להיות רכה ורגועה.",
            body: "הכי מתאימים משחקים קצרים, מוזיקה, בועות סבון ודמויות נעימות ליד ההורים, בלי רעש ועומס.",
          },
          2: {
            lead: "בגיל שנתיים בנים כבר רוצים לזוז ולגעת בכל דבר.",
            body: "מתאימות משימות פשוטות, ריקודים, בועות, מכוניות ודמויות עם פעולות ברורות: לרוץ, לתפוס, לחזור ולנצח.",
          },
          3: {
            lead: "בגיל שלוש בנים אוהבים להיות גיבורים של הרפתקה קטנה.",
            body: "כאן תמצאו תוכניות עם דמויות דינמיות, משימות פשוטות, ריקודים ומשחקים פעילים בלי חוקים מסובכים.",
          },
          4: {
            lead: "בגיל ארבע סיפור, עבודת צוות ודמות מובילה כבר עובדים מצוין.",
            body: "גיבורי-על, משימות הצלה, מרוצים, אתגרים שמחים ואביזרים צבעוניים עוזרים לילדים להיכנס לחגיגה מהר.",
          },
          5: {
            lead: "בגיל חמש רוצים יותר אנרגיה וניצחונות אמיתיים.",
            body: "מתאימות תוכניות עם מרוצי שליחים, משימות צוות, גיבורי-על, בובות ענק וסיום ברור שבו ילד יום ההולדת במרכז.",
          },
          6: {
            lead: "בגיל שש כבר רוצים חגיגה עם קצב, סיפור והשתתפות אמיתית.",
            body: "אנחנו בוחרים תוכניות עם תנועה, משימות קבוצתיות, דמויות צבעוניות ורגעים שבהם ילד יום ההולדת מרגיש שהוא הראשי.",
          },
          7: {
            lead: "בגיל שבע החגיגה צריכה להיות מהירה, מצחיקה ותחרותית.",
            body: "קווסטים, גיבורי-על, סגנון Minecraft, אתגרים, ריקודים ומשחקים שבהם אפשר להראות אופי, כולם מתאימים מצוין.",
          },
          8: {
            lead: "בגיל שמונה הילדים מעריכים לא רק את הדמות אלא גם את המשחק עצמו.",
            body: "צריך משימות קצת מורכבות יותר, יותר הומור, דינמיקה קבוצתית, נושאים עכשוויים ואפקטים של מופע.",
          },
          9: {
            lead: "בגיל תשע חשובים אנרגיה, סטייל ותחושה של אתגר.",
            body: "מתאימות תוכניות פעילות, באטלים, משימות קבוצתיות, דמויות מודרניות ופורמטים שבהם הילדים לא רק צופים אלא משתתפים.",
          },
          10: {
            lead: "בגיל עשר מתאימים יותר קצב בוגר ורעיון חזק.",
            body: "נבחר תוכניות עם הגשה חזקה: יותר מופע, אתגרים, הומור, עבודת צוות ונושאים עדכניים לגיל שלהם.",
          },
        },
        girl: {
          1: {
            lead: "בגיל שנה חשובים רוך, קצב רגוע ורגשות יפים.",
            body: "מתאימים משחקי מוזיקה קצרים, בועות, דמויות רכות ואווירה אגדית כדי שלילדה יהיה נוח ליד ההורים.",
          },
          2: {
            lead: "בגיל שנתיים ילדות בדרך כלל אוהבות מוזיקה, תנועה וקסם עדין.",
            body: "כדאי לבחור תוכניות עם משחקים ברורים, ריקודים, בועות, דמויות טובות ורגעים יפים בלי סיפור ארוך.",
          },
          3: {
            lead: "בגיל שלוש אגדה, מוזיקה וסיפור ברור מתאימים במיוחד.",
            body: "כאן תמצאו תוכניות צבעוניות עם גיבורות אהובות, ריקודים, משימות פשוטות וסיום יפה לילדת יום ההולדת.",
          },
          4: {
            lead: "בגיל ארבע ילדות כבר נכנסות לתפקיד ומאמינות בסיפור.",
            body: "נסיכות, חד-קרן, פיות, ליידי באג, ריקודים ומשימות קסם הופכים את החגיגה לחיה, עדינה ופעילה.",
          },
          5: {
            lead: "בגיל חמש רוצים אגדה, תנועה ותשומת לב לילדת יום ההולדת.",
            body: "תוכניות עם גיבורה לבחירה, ריקודים, משימות יפות, בובת ענק ורגעים לתמונות עובדות מצוין.",
          },
          6: {
            lead: "בגיל שש כבר חשובים לוק, מוזיקה ותחושת חגיגה.",
            body: "מתאימות תוכניות עם גיבורות צבעוניות, קטעי ריקוד, אלמנטים של מופע, תחרויות וברכה יפה בסיום.",
          },
          7: {
            lead: "בגיל שבע החגיגה נהיית יותר סטייליסטית ועצמאית.",
            body: "אפשר להוסיף TikTok, K-pop, Wednesday, ריקודים, אתגרים ותוכניות שבהן הילדות מרגישות חלק מצוות.",
          },
          8: {
            lead: "בגיל שמונה חשובים סטייל, מוזיקה ופורמט מיוחד.",
            body: "דמויות מודרניות, משימות ריקוד, K-pop, ניאון, אפקטים ומשחקים עם בחירה וביטוי עצמי מתאימים מצוין.",
          },
          9: {
            lead: "בגיל תשע רוצים כבר לא חגיגה ילדותית אלא אירוע צבעוני.",
            body: "K-pop, TikTok, Wednesday, פורמטים ניאוניים, אתגרים, ריקודים ומופעים נותנים תחושה בוגרת ובטוחה יותר.",
          },
          10: {
            lead: "בגיל עשר כדאי לבחור פורמט עם אופי ואווירה מודרנית.",
            body: "צריך ריקודים, אתגרים, K-pop, ניאון ומופעים מרשימים, עם יותר סטייל, שיחה ותמונות יפות.",
          },
        },
      },
      fallbackIntro: {
        lead: "נעזור לבחור בלי בלגן.",
        body: "כאן מרוכזות התוכניות שהכי קל להתחיל מהן. את הפרטים נתאים לילד או לילדה, למקום ולאווירת החגיגה.",
      },
      labels: {
        boyAudience: "בן",
        girlAudience: "בת",
        costumeChoice: "דמות למנחה",
        mascotChoice: "בובת ענק",
        noPrograms: "עדיין אין תוכניות לבחירה הזו.",
        ruOnlyBadge: "ברוסית בלבד",
        indoorOnly: "רק במקום סגור",
        details: "פרטים",
        detailsArrow: "←",
        unlimitedKids: "ללא הגבלה",
        upToKids: (count) => `עד ${count}`,
        writeAboutProgram: (programTitle, priceLabel) => `כתבו על ${programTitle} ${priceLabel}`,
        modalAria: (programTitle) => `תוכנית ${programTitle}`,
        duration: "משך",
        team: "צוות",
        kids: "ילדים",
        important: "חשוב: ",
        priceFrom: "מחיר החל מ־",
        price: "מחיר",
        priceCityNote: "המחיר משתנה לפי העיר",
        includes: "מה כלול",
        bonus: "בונוס: ",
        video: (index) => `🎥 צפייה בסרטון ${index ? `מס' ${index}` : ""}`,
        close: "סגירה",
        previous: "התוכנית הקודמת",
        next: "התוכנית הבאה",
        addonsTitle: "אפשר להוסיף לחגיגה",
        addonsDescription: "אופציות שמתאימות במיוחד לתוכנית הזו",
        addonPricePrefix: "מ־",
        summaryTitle: "החגיגה שלי",
        selected: "נבחר",
        program: "תוכנית",
        addon: "תוספת",
        addons: "תוספות",
        total: "סה״כ",
        variants: (count) => count === 1 ? "אפשרות אחת" : `${count} אפשרויות`,
        ruOnlyNotice: "התוכנית מתקיימת ברוסית בלבד",
        indoorNotice: "התוכנית מתקיימת במקום סגור בלבד",
      },
      howItWorks: {
        eyebrow: "פשוט וברור",
        title: "איך אנחנו עובדים",
        steps: [
          { title: "פנייה", desc: "כותבים ב־WhatsApp", color: "#0a84ff" },
          { title: "התאמה", desc: "מתאמים תוכנית ודמות", color: "#5e5ce6" },
          { title: "אישור", desc: "שומרים את התאריך", color: "#ff9f0a" },
          { title: "חגיגה", desc: "מגיעים מוכנים ויוצרים שמחה", color: "#ff375f" },
        ],
      },
      trust: [
        { value: "10,000+", label: "אירועים", color: "#0a84ff" },
        { value: "11 שנים", label: "בישראל", color: "#5e5ce6" },
        { value: googleReviews.he.count, label: googleReviews.he.label, href: GOOGLE_PLACE_URL, color: "#ff9f0a" },
        { value: "100M", label: "צפיות YouTube", color: "#ff375f" },
      ],
      faq: {
        eyebrow: "שאלות",
        title: "שאלות נפוצות",
        items: [
          {
            q: "למה דווקא התוכניות האלה?",
            a: "בחרנו תוכניות שמתאימות במיוחד לגיל ולמגדר, לפי תחומי עניין ופורמט. את כל הקטלוג אפשר לראות בעמוד הכללי או לשאול מנהלת או מנהל ב־WhatsApp.",
          },
          {
            q: "זה המחיר הסופי?",
            a: "כן, מחיר התוכנית קבוע ומופיע בכרטיס. 'החל מ־' נשאר רק במופע הקרקס כי הרכב האמנים והפורמט יכולים להשתנות. תוספות מחושבות בנפרד אם תרצו להוסיף.",
          },
          {
            q: "אפשר לבחור דמות אחרת?",
            a: "בכל תוכנית אפשר לבחור דמות מתוך הרשימה במודל. אם לא מצאתם את הדמות הרצויה, כתבו לנו, יש לנו יותר מ־80 דמויות.",
          },
          {
            q: "באיזו שפה התוכנית מתקיימת?",
            a: "יש לנו מנחים דוברי רוסית, עברית ושתי השפות. השפה תלויה בבחירה ומופיעה בכל כרטיס. חלק מהתוכניות מתקיימות רק ברוסית, והשאר זמינות בשתי השפות.",
          },
          {
            q: "אפשר לשנות פרטים בתוכנית?",
            a: "כמובן. כל תוכנית אפשר להתאים לחגיגה שלכם: להאריך, להוסיף דמות או לשנות פעילות. נדבר על זה ב־WhatsApp.",
          },
        ],
      },
      finalCta: {
        title: "רוצים לדבר על תאריך?",
        description: "כתבו ב־WhatsApp, נציע אפשרויות לפי תאריך, גיל ומקום",
      },
      proof: {
        eyebrow: "תמונות וביקורות",
        title: "חגיגות שכבר התקיימו",
        photos: "תמונות מהאירועים שלנו",
        reviews: "ביקורות הורים",
        media: "וידאו ויצירת קשר",
        online: "אנחנו אונליין",
        social: "הרשתות שלנו",
        socialDescription: "עקבו אחרינו, צפו בסרטונים מאירועים וקראו ביקורות הורים.",
      },
    },
    a11y: {
      skipToContent: "דילוג לתוכן העמוד",
      buttonLabel: "תפריט נגישות",
      title: "נגישות",
      description: "התאימו את האתר לצרכים שלכם - ההגדרות נשמרות.",
      fontSize: "גודל טקסט",
      fontLevels: ["רגיל", "גדול", "גדול מאוד", "מקסימלי"],
      decreaseFont: "הקטנת טקסט",
      increaseFont: "הגדלת טקסט",
      contrast: "ניגודיות גבוהה",
      grayscale: "שחור־לבן",
      highlightLinks: "הדגשת קישורים",
      readableFont: "גופן קריא",
      stopAnimations: "עצירת אנימציות",
      bigCursor: "סמן עכבר מוגדל",
      reset: "איפוס הגדרות",
      statementLink: "הצהרת נגישות",
      close: "סגירה",
    },
  },
} as const satisfies Record<Locale, Dictionary>;

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}
