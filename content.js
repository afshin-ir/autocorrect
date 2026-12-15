(() => {
  let rules = [];
  let rulesReady = false;
  let halfSpaceSettingsReady = false;
  let preferredWordsReady = false;
  let preferredWordsEnabled = false;
  let preferredWords = new Map();
  let preferredWordMaxLength = 0;
  let preferredWordSource = [];
  let preferredWordOverrides = {};
  let preferredWordDisabled = new Set();
  let preferredSettingsReady = false;
  const halfSpaceSettings = { mi: true, ha: true, suffix: true, bi: true, comparative: true, ham: true, indefiniteYa: true, fixedCompounds: true };
  const halfSpaceExceptions = new Set(["تنها", "رها", "بها", "آها", "مها"]);
  const biPrefixWords = ["تردید", "توجّه", "توجه", "حاصل", "حساب", "حوصله", "جهت", "قرار"];
  const biExceptionWords = ["جا", "چاره", "خود", "داد", "دل", "راه", "زار", "عار", "کار", "نوا", "هوش", "هوده", "گانه"];
  const biPrepositionWords = ["هیچ"];
  const hamCompoundWords = ["اتاق", "بازی", "پایه", "قدم", "گروه", "نسل", "نگاشت", "مخرج", "وطن"];
  const hamExceptionWords = ["هماره", "همان", "هماورد", "هماهنگ", "همایش", "همباز", "همتا", "همچنان", "همچنین", "همچو", "همچون", "همدل", "همدم", "همدیگر", "همراه", "همزن", "همسان", "همسایه", "همسر", "همشهری", "همشیره", "همکار", "همکرد", "همکف", "همگن", "همگون", "همو", "هموار", "همواره", "هموند", "همیدون", "همین"];
  const comparativeExceptions = new Map([
    ["به", "بهتر"], ["که", "کهتر"], ["مه", "مهتر"], ["بیش", "بیشتر"], ["کم", "کمتر"]
  ]);
  const superlativeExceptions = new Map([
    ["به", "بهترین"], ["که", "کهترین"], ["مه", "مهترین"], ["بیش", "بیشترین"], ["کم", "کمترین"]
  ]);
  const comparativeAmbiguousStems = new Set(["کلان"]);
  const attachedSuperlativeExceptions = new Set([...superlativeExceptions.values(), "نسترین"]);
  const nonJoiningFinalLetters = new Set(["ا", "آ", "د", "ذ", "ر", "ز", "ژ", "و"]);
  const yayeSpokenHehWords = new Set(["گره"]);
  const yaSilentHehCorrections = new Map([
    ["بی علاقه گی", "بی‌علاقگی"], ["بی‌علاقه گی", "بی‌علاقگی"], ["بی‌علاقه‌گی", "بی‌علاقگی"],
    ["جمله گی", "جملگی"], ["جمله‌گی", "جملگی"], ["خانه گی", "خانگی"], ["خانه‌گی", "خانگی"],
    ["ویژه گی", "ویژگی"], ["ویژه‌گی", "ویژگی"], ["هفته گی", "هفتگی"], ["هفته‌گی", "هفتگی"],
    ["همه گی", "همگی"], ["همه‌گی", "همگی"], ["همیشه گی", "همیشگی"], ["همیشه‌گی", "همیشگی"]
  ]);
  const fixedCompoundCorrections = new Map([
    ["این طور", "این‌طور"], ["اینطور", "این‌طور"], ["آن طور", "آن‌طور"], ["آنگونه", "آن‌گونه"], ["آن گونه", "آن‌گونه"],
    ["این گونه", "این‌گونه"], ["اینگونه", "این‌گونه"],
    ["همان جا", "همان‌جا"], ["همانجا", "همان‌جا"], ["همین جا", "همین‌جا"], ["همینجا", "همین‌جا"],
    ["همان جور", "همان‌جور"], ["همانجور", "همان‌جور"], ["همین جور", "همین‌جور"], ["همینجور", "همین‌جور"],
    ["همان که", "همان‌که"], ["همین که", "همین‌که"],
    ["همان گونه", "همان‌گونه"], ["همانگونه", "همان‌گونه"], ["همین گونه", "همین‌گونه"], ["همینگونه", "همین‌گونه"],
    ["چنان که", "چنان‌که"], ["چنانکه", "چنان‌که"], ["چون که", "چون‌که"], ["چونکه", "چون‌که"],
    ["هیچ کدام", "هیچکدام"], ["هیچ کس", "هیچکس"], ["هیچ گاه", "هیچگاه"], ["هیچ گونه", "هیچگونه"], ["هیچ یک", "هیچیک"],
    ["هر کدام", "هرکدام"], ["هر کس", "هرکس"], ["هر که", "هرکه"], ["هر گاه", "هرگاه"], ["هر گونه", "هرگونه"], ["هر یک", "هریک"],
    ["چه طور", "چطور"], ["چه‌طور", "چطور"], ["چه قدر", "چقدر"], ["چه‌قدر", "چقدر"],
    ["چه گونه", "چگونه"], ["چه‌گونه", "چگونه"],
    ["به خصوص", "به‌خصوص"], ["به سختی", "به‌سختی"], ["به محض", "به‌محض"], ["به موجب", "به‌موجب"],
    ["به جهت", "به‌جهت"],
    // Name compounds explicitly listed in the book (p. 36).
    ["ابا عبدالله", "اباعبدالله"], ["ابن سینا", "ابن‌سینا"], ["ابو القاسم", "ابوالقاسم"],
    ["ابو طالب", "ابوطالب"], ["ابو عبید جوزجانی", "ابوعبید جوزجانی"],
    ["ابو علی", "ابوعلی"], ["بو علی", "بوعلی"], ["ابو نصر فارابی", "ابونصر فارابی"],
    ["ابی عبدالله", "ابی‌عبدالله"], ["ام سلمه", "ام‌سلمه"], ["ام البنین", "ام‌البنین"],
    ["بن علی", "بن‌علی"], ["بو الوفای خوارزمی", "بوالوفای خوارزمی"], ["بنت الهدی", "بنت‌الهدی"],
    ["محمد‌بن زکریای رازی", "محمد بن زکریای رازی"], ["محمد بن‌زکریای رازی", "محمد بن زکریای رازی"],
    ["محمد‌ابن زکریای رازی", "محمد ابن زکریای رازی"], ["محمد ابن‌زکریای رازی", "محمد ابن زکریای رازی"],
    ["حسین‌بن علی", "حسین بن علی"], ["حسین بن‌علی", "حسین بن علی"],
    ["حسین‌ابن علی", "حسین ابن علی"], ["حسین ابن‌علی", "حسین ابن علی"],
    ["فاطمه‌بنت رسول‌الله", "فاطمه بنت رسول‌الله"], ["فاطمه بنت‌رسول‌الله", "فاطمه بنت رسول‌الله"],
    // Other exact prefix examples from the book (pp. 36–37).
    ["ابر رسانا", "ابررسانا"], ["ارتا دندانپزشکی", "ارتادندانپزشکی"], ["پاد زهر", "پادزهر"],
    ["پیرا پزشکی", "پیراپزشکی"], ["پیشا تولدی", "پیشاتولدی"], ["ترا کنش", "تراکنش"],
    ["چند منظوره", "چندمنظوره"], ["در خواست", "درخواست"], ["دگر دیسی", "دگردیسی"],
    ["رایان نامه", "رایانامه"], ["زیر مجموعه", "زیرمجموعه"], ["فرا جناحی", "فراجناحی"],
    ["فرا یند", "فرایند"], ["فرو مایه", "فرومایه"], ["ناخود آگاه", "ناخودآگاه"],
    ["وا کنش", "واکنش"], ["ورد ست", "وردست"],
    ["برون مرزی", "برون‌مرزی"], ["برونمرزی", "برون‌مرزی"],
    ["بوم شناسی", "بوم‌شناسی"], ["بومشناسی", "بوم‌شناسی"],
    ["تک درس", "تک‌درس"], ["تکدرس", "تک‌درس"], ["درون مداری", "درون‌مداری"], ["درونمداری", "درون‌مداری"],
    ["زیست فناوری", "زیست‌فناوری"], ["زیستفناوری", "زیست‌فناوری"],
    ["میان واکه‌ای", "میان‌واکه‌ای"], ["میانواکه‌ای", "میان‌واکه‌ای"],
    ["نیم بند", "نیم‌بند"], ["نیمبند", "نیم‌بند"],
    // Exact suffix and compound examples (pp. 59–63).
    ["جشن واره", "جشنواره"], ["سنگ واره", "سنگواره"], ["گاه واره", "گاهواره"], ["ماه واره", "ماهواره"],
    ["هم سان", "همسان"], ["یک سان", "یکسان"],
    ["توجیه گر", "توجیه‌گر"], ["افراط گری", "افراط‌گری"], ["لاابالی گری", "لاابالی‌گری"],
    ["برق آسا", "برق‌آسا"], ["غول آسا", "غول‌آسا"], ["خشم آگین", "خشم‌آگین"], ["شرم آگین", "شرم‌آگین"],
    ["شکم باره", "شکم‌باره"], ["غلام باره", "غلام‌باره"],
    ["بدلی جات", "بدلی‌جات"], ["ترشی جات", "ترشی‌جات"], ["نوشته جات", "نوشته‌جات"],
    ["سرخ فام", "سرخ‌فام"], ["آتش فام", "آتش‌فام"], ["تلخ وش", "تلخ‌وش"], ["لولی وش", "لولی‌وش"],
    ["سفارت خانه", "سفارتخانه"], ["غسال خانه", "غسالخانه"], ["کتاب خانه", "کتابخانه"],
    ["گل خانه", "گلخانه"], ["می خانه", "میخانه"], ["اساس نامه", "اساسنامه"], ["بخش نامه", "بخشنامه"],
    ["دانش نامه", "دانشنامه"], ["سال نامه", "سالنامه"], ["شاه نامه", "شاهنامه"], ["فصل نامه", "فصلنامه"],
    ["قطع نامه", "قطعنامه"], ["قول نامه", "قولنامه"], ["ماه نامه", "ماهنامه"],
    ["تک تک", "تک‌تک"], ["جفت جفت", "جفت‌جفت"], ["فرد فرد", "فردفرد"],
    ["دست به دست", "دست‌به‌دست"], ["رو به رو", "روبه‌رو"], ["دور ا دور", "دورادور"],
    ["در گرفت", "درگرفت"], ["فرا می گیرد", "فرامی‌گیرد"]
  ]);
  const lexicalizedAnyWords = new Set([
    "هرآینه", "هرازگاهی", "هرچند", "هرطور", "هرکدام", "هرکس", "هرکه", "هرگاه", "هرگونه", "هریک",
    "هیچکدام", "هیچکس", "هیچگاه", "هیچگونه", "هیچیک"
  ]);
  const fixedZwnjWords = new Set([
    "این‌طور", "آن‌طور", "این‌گونه", "آن‌گونه", "همان‌جا", "همین‌جا", "همان‌جور", "همین‌جور",
    "همان‌که", "همین‌که", "همان‌گونه", "همین‌گونه", "چنان‌که", "چون‌که"
  ]);

  browser.runtime.sendMessage({ type: "autocorrect:get-rules" })
    .then((result) => {
      rules = normalizeRules(result);
      rulesReady = true;
    })
    .catch(() => {});

  browser.runtime.sendMessage({ type: "autocorrect:get-preferred-words" })
    .then((data) => {
      preferredWordSource = Array.isArray(data?.words) ? data.words : [];
      rebuildPreferredWordIndex();
    })
    .catch(() => { preferredWordsReady = true; });

  browser.storage.local.get({
    preferredWordsEnabled: false,
    preferredWordOverrides: {},
    preferredWordDisabled: [],
    halfSpaceMiEnabled: true,
    halfSpaceHaEnabled: true,
    halfSpaceSuffixEnabled: true,
    halfSpaceBiEnabled: true,
    halfSpaceComparativeEnabled: true,
    halfSpaceHamEnabled: true,
    yayeNakerahEnabled: true,
    fixedCompoundsEnabled: true
  }).then((settings) => {
    preferredWordsEnabled = settings.preferredWordsEnabled === true;
    preferredWordOverrides = settings.preferredWordOverrides && typeof settings.preferredWordOverrides === "object"
      ? settings.preferredWordOverrides
      : {};
    preferredWordDisabled = new Set(Array.isArray(settings.preferredWordDisabled)
      ? settings.preferredWordDisabled.filter((word) => typeof word === "string")
      : []);
    preferredSettingsReady = true;
    rebuildPreferredWordIndex();
    halfSpaceSettings.mi = settings.halfSpaceMiEnabled !== false;
    halfSpaceSettings.ha = settings.halfSpaceHaEnabled !== false;
    halfSpaceSettings.suffix = settings.halfSpaceSuffixEnabled !== false;
    halfSpaceSettings.bi = settings.halfSpaceBiEnabled !== false;
    halfSpaceSettings.comparative = settings.halfSpaceComparativeEnabled !== false;
    halfSpaceSettings.ham = settings.halfSpaceHamEnabled !== false;
    halfSpaceSettings.indefiniteYa = settings.yayeNakerahEnabled !== false;
    halfSpaceSettings.fixedCompounds = settings.fixedCompoundsEnabled !== false;
    halfSpaceSettingsReady = true;
  }).catch(() => {
    halfSpaceSettingsReady = true;
  });

  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.ruleChanges || changes.disabledRuleIds) {
      browser.runtime.sendMessage({ type: "autocorrect:get-rules" })
        .then((result) => {
          rules = normalizeRules(result);
          rulesReady = true;
        })
        .catch(() => {});
    }
    if (changes.rules) {
      rules = normalizeRules(changes.rules.newValue);
      rulesReady = true;
    }
    if (changes.preferredWordsEnabled) {
      preferredWordsEnabled = changes.preferredWordsEnabled.newValue === true;
    }
    if (changes.preferredWordOverrides) {
      preferredWordOverrides = changes.preferredWordOverrides.newValue && typeof changes.preferredWordOverrides.newValue === "object"
        ? changes.preferredWordOverrides.newValue
        : {};
      rebuildPreferredWordIndex();
    }
    if (changes.preferredWordDisabled) {
      preferredWordDisabled = new Set(Array.isArray(changes.preferredWordDisabled.newValue)
        ? changes.preferredWordDisabled.newValue.filter((word) => typeof word === "string")
        : []);
      rebuildPreferredWordIndex();
    }
    if (changes.halfSpaceMiEnabled) {
      halfSpaceSettings.mi = changes.halfSpaceMiEnabled.newValue !== false;
    }
    if (changes.halfSpaceHaEnabled) {
      halfSpaceSettings.ha = changes.halfSpaceHaEnabled.newValue !== false;
    }
    if (changes.halfSpaceSuffixEnabled) {
      halfSpaceSettings.suffix = changes.halfSpaceSuffixEnabled.newValue !== false;
    }
    if (changes.halfSpaceBiEnabled) {
      halfSpaceSettings.bi = changes.halfSpaceBiEnabled.newValue !== false;
    }
    if (changes.halfSpaceComparativeEnabled) {
      halfSpaceSettings.comparative = changes.halfSpaceComparativeEnabled.newValue !== false;
    }
    if (changes.halfSpaceHamEnabled) {
      halfSpaceSettings.ham = changes.halfSpaceHamEnabled.newValue !== false;
    }
    if (changes.yayeNakerahEnabled) {
      halfSpaceSettings.indefiniteYa = changes.yayeNakerahEnabled.newValue !== false;
    }
    if (changes.fixedCompoundsEnabled) {
      halfSpaceSettings.fixedCompounds = changes.fixedCompoundsEnabled.newValue !== false;
    }
  });

  function normalizeRules(value) {
    if (!Array.isArray(value)) return [];
    return value
      .filter((item) => item && item.enabled !== false && typeof item.trigger === "string" && item.trigger.length && typeof item.replace === "string")
      .slice()
      .sort((a, b) => b.trigger.length - a.trigger.length);
  }

  function isWordCharacter(char) {
    return Boolean(char && /[\p{L}\p{N}_]/u.test(char));
  }

  function findMatch(text) {
    for (const rule of rules) {
      if (!text.endsWith(rule.trigger)) continue;
      const start = text.length - rule.trigger.length;
      const first = [...rule.trigger][0] || "";
      const previous = [...text.slice(0, start)].pop() || "";
      if (isWordCharacter(first) && isWordCharacter(previous)) continue;
      return { rule, start };
    }
    return null;
  }

  function formatComparative(stem, suffix) {
    const cleanStem = stem.replace(/\u200c+$/u, "");
    const finalLetter = [...cleanStem].pop() || "";
    const separator = nonJoiningFinalLetters.has(finalLetter) ? "" : "\u200c";
    return cleanStem + separator + suffix;
  }
  function findHalfSpaceMatch(text) {
    if (halfSpaceSettings.mi) {
      const prefixMatch = /(^|[^\p{L}\p{M}\p{N}_])(نمی|می) +([\p{L}\p{M}\u200c]+)$/u.exec(text);
      if (prefixMatch) {
        const start = prefixMatch.index + prefixMatch[1].length;
        return {
          start,
          end: text.length,
          replace: prefixMatch[2] + "\u200c" + prefixMatch[3]
        };
      }
    }

    if (halfSpaceSettings.ha) {
      const canonicalMatch = /(^|[^\p{L}\p{M}\p{N}_])[\p{L}\p{M}\u200c]+\u200c(?:هایشان|هایمان|هایتان|هایش|هایم|هایت|های|ها)$/u.exec(text);
      if (canonicalMatch) return null;

      const spacedMatch = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}\u200c]+) +(هایشان|هایمان|هایتان|هایش|هایم|هایت|های|ها)$/u.exec(text);
      if (spacedMatch) {
        const stem = spacedMatch[2].replace(/\u200c+$/u, "");
        const wholeWord = stem + spacedMatch[3];
        if ([...halfSpaceExceptions].some((exception) => wholeWord.startsWith(exception))) return null;
        const start = spacedMatch.index + spacedMatch[1].length;
        return { start, end: text.length, replace: stem + "\u200c" + spacedMatch[3] };
      }

      const attachedMatch = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}\u200c]+?)(هایشان|هایمان|هایتان|هایش|هایم|هایت|های|ها)$/u.exec(text);
      if (attachedMatch) {
        const stem = attachedMatch[2].replace(/\u200c+$/u, "");
        const wholeWord = stem + attachedMatch[3];
        if ([...halfSpaceExceptions].some((exception) => wholeWord.startsWith(exception))) return null;
        const start = attachedMatch.index + attachedMatch[1].length;
        return { start, end: text.length, replace: stem + "\u200c" + attachedMatch[3] };
      }
    }

    if (halfSpaceSettings.bi) {
      const boundary = "(^|[^\\p{L}\\p{M}\\p{N}_])";
      const biParts = biPrefixWords.join("|");
      const exceptionParts = biExceptionWords.join("|");
      const prepositionParts = biPrepositionWords.join("|");

      const spacedException = new RegExp(`${boundary}بی +(${exceptionParts})$`, "u").exec(text);
      if (spacedException) {
        const start = spacedException.index + spacedException[1].length;
        return { start, end: text.length, replace: `بی${spacedException[2]}` };
      }

      const halfSpacedException = new RegExp(`${boundary}بی\\u200c(${exceptionParts})$`, "u").exec(text);
      if (halfSpacedException) {
        const start = halfSpacedException.index + halfSpacedException[1].length;
        return { start, end: text.length, replace: `بی${halfSpacedException[2]}` };
      }

      const joinedPreposition = new RegExp(`${boundary}بی(?:\\u200c)?(${prepositionParts})$`, "u").exec(text);
      if (joinedPreposition) {
        const start = joinedPreposition.index + joinedPreposition[1].length;
        return { start, end: text.length, replace: `بی ${joinedPreposition[2]}` };
      }

      const spacedBi = new RegExp(`${boundary}بی +([\\p{L}\\p{M}\\u200c]+)$`, "u").exec(text);
      if (spacedBi && !biPrepositionWords.includes(spacedBi[2])) {
        const start = spacedBi.index + spacedBi[1].length;
        return { start, end: text.length, replace: "بی‌" + spacedBi[2] };
      }

      const attachedBi = new RegExp(`${boundary}(بی(?:${biParts}))$`, "u").exec(text);
      if (attachedBi) {
        const start = attachedBi.index + attachedBi[1].length;
        return { start, end: text.length, replace: "بی‌" + attachedBi[2].slice(2) };
      }

      const biChon = new RegExp(`${boundary}بی(?: |\\u200c)?چون(?: |\\u200c)?و(?: |\\u200c)?چرا$`, "u").exec(text);
      if (biChon) {
        const start = biChon.index + biChon[1].length;
        const typed = text.slice(start);
        const canonical = "بی‌چون‌وچرا";
        if (typed !== canonical) return { start, end: text.length, replace: canonical };
      }
    }

    if (halfSpaceSettings.comparative) {
      const boundary = "(^|[^\\p{L}\\p{M}\\p{N}_])";

      const halfSpacedComparative = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}\u200c]+)\u200c(ترین|تر)$/u.exec(text);
      if (halfSpacedComparative) {
        const stem = halfSpacedComparative[2].replace(/\u200c+$/u, "");
        const suffix = halfSpacedComparative[3];
        if (suffix === "تر" && comparativeAmbiguousStems.has(stem)) return null;
        const exception = suffix === "تر" ? comparativeExceptions.get(stem) : superlativeExceptions.get(stem);
        const start = halfSpacedComparative.index + halfSpacedComparative[1].length;
        const replacement = exception || formatComparative(stem, suffix);
        if (text.slice(start) !== replacement) return { start, end: text.length, replace: replacement };
        return null;
      }

      const spacedComparative = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}\u200c]+) +(ترین|تر)$/u.exec(text);
      if (spacedComparative) {
        const stem = spacedComparative[2].replace(/\u200c+$/u, "");
        const suffix = spacedComparative[3];
        if (suffix === "تر" && comparativeAmbiguousStems.has(stem)) return null;
        const exception = suffix === "تر" ? comparativeExceptions.get(stem) : superlativeExceptions.get(stem);
        const start = spacedComparative.index + spacedComparative[1].length;
        return { start, end: text.length, replace: exception || formatComparative(stem, suffix) };
      }

      const attachedSuperlative = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}\u200c]+)(ترین)$/u.exec(text);
      if (attachedSuperlative && !attachedSuperlative[2].endsWith("\u200c")) {
        const whole = attachedSuperlative[2] + attachedSuperlative[3];
        if (!attachedSuperlativeExceptions.has(whole)) {
          const start = attachedSuperlative.index + attachedSuperlative[1].length;
          const replacement = formatComparative(attachedSuperlative[2], attachedSuperlative[3]);
          if (text.slice(start) !== replacement) return { start, end: text.length, replace: replacement };
        }
      }
    }
    if (halfSpaceSettings.ham) {
      const boundary = "(^|[^\\p{L}\\p{M}\\p{N}_])";
      const exceptionParts = hamExceptionWords.map((word) => word.slice(2)).join("|");
      const halfSpacedHamException = new RegExp(`${boundary}هم\\u200c(${exceptionParts})$`, "u").exec(text);
      if (halfSpacedHamException) {
        const start = halfSpacedHamException.index + halfSpacedHamException[1].length;
        return { start, end: text.length, replace: `هم${halfSpacedHamException[2]}` };
      }

      const compoundParts = hamCompoundWords.join("|");
      const spacedHam = new RegExp(`${boundary}هم +(${compoundParts})$`, "u").exec(text);
      if (spacedHam) {
        const start = spacedHam.index + spacedHam[1].length;
        return { start, end: text.length, replace: `هم\u200c${spacedHam[2]}` };
      }
      const attachedHam = new RegExp(`${boundary}(هم(?:${compoundParts}))$`, "u").exec(text);
      if (attachedHam) {
        const start = attachedHam.index + attachedHam[1].length;
        return { start, end: text.length, replace: `هم\u200c${attachedHam[2].slice(2)}` };
      }
    }
    if (halfSpaceSettings.indefiniteYa) {
      const spacedYa = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}\u200c]+) +ای$/u.exec(text);
      if (spacedYa) {
        const stem = spacedYa[2].replace(/\u200c+$/u, "");
        const last = [...stem].pop();
        if (last === "ه" && stem !== "هم") {
          let replacement;
          if (yayeSpokenHehWords.has(stem) || /اه$/u.test(stem)) replacement = stem + "ی";
          else replacement = stem + "\u200cای";
          const start = spacedYa.index + spacedYa[1].length;
          return { start, end: text.length, replace: replacement };
        }
      }

      const silentHeh = [...yaSilentHehCorrections.entries()].find(([trigger]) => {
        if (!text.endsWith(trigger)) return false;
        const previous = [...text.slice(0, -trigger.length)].pop() || "";
        return !isWordCharacter(previous);
      });
      if (silentHeh) {
        const start = text.length - silentHeh[0].length;
        return { start, end: text.length, replace: silentHeh[1] };
      }
    }

    if (halfSpaceSettings.suffix) {
      if (/\u200c(?:ایم|ام|اید|اند)$/u.test(text)) return null;

      const spacedSuffixMatch = /(^|[^\p{L}\p{M}\p{N}_])([\p{L}\p{M}\u200c]+ه) +(ایم|ام|اید|اند)$/u.exec(text);
      if (spacedSuffixMatch) {
        const stem = spacedSuffixMatch[2].replace(/\u200c+$/u, "");
        const start = spacedSuffixMatch.index + spacedSuffixMatch[1].length;
        return { start, end: text.length, replace: stem + "\u200c" + spacedSuffixMatch[3] };
      }

    }

    if (halfSpaceSettings.fixedCompounds) {
      for (const [trigger, replacement] of fixedCompoundCorrections) {
        if (!text.endsWith(trigger)) continue;
        const start = text.length - trigger.length;
        const previous = [...text.slice(0, start)].pop() || "";
        if (isWordCharacter(previous)) continue;
        if (text.slice(start) !== replacement) return { start, end: text.length, replace: replacement };
      }

      const prefixMatch = /(^|[^\p{L}\p{M}\p{N}_])(هر|هیچ|همین|همان)\u200c([\p{L}\p{M}]+)$/u.exec(text);
      if (prefixMatch) {
        const prefix = prefixMatch[2];
        const suffix = prefixMatch[3];
        const start = prefixMatch.index + prefixMatch[1].length;
        const whole = prefix + suffix;
        if (prefix === "همین" || prefix === "همان") {
          if (fixedZwnjWords.has(prefix + "\u200c" + suffix)) return null;
          return { start, end: text.length, replace: prefix + " " + suffix };
        }
        const replacement = lexicalizedAnyWords.has(whole) ? whole : prefix + " " + suffix;
        return { start, end: text.length, replace: replacement };
      }

      const demonstrativeMatch = /(^|[^\p{L}\p{M}\p{N}_])(این|آن)\u200c([\p{L}\p{M}]+)$/u.exec(text);
      if (demonstrativeMatch) {
        const joined = demonstrativeMatch[2] + "\u200c" + demonstrativeMatch[3];
        if (fixedZwnjWords.has(joined) || ["این‌که", "آن‌که", "این‌چه", "آن‌چه"].includes(joined)) return null;
        const start = demonstrativeMatch.index + demonstrativeMatch[1].length;
        return { start, end: text.length, replace: demonstrativeMatch[2] + " " + demonstrativeMatch[3] };
      }

      const vocative = /(^|[^\p{L}\p{M}\p{N}_])ای\u200c([\p{L}\p{M}]+)$/u.exec(text);
      if (vocative) {
        const start = vocative.index + vocative[1].length;
        return { start, end: text.length, replace: "ای " + vocative[2] };
      }
    }

    return null;
  }

  function normalizePreferredKey(value) {
    return value.normalize("NFC")
      .replace(/[\u064b-\u0652]/gu, "")
      .replace(/[\s\u200c]+/gu, "");
  }

  function rebuildPreferredWordIndex() {
    if (!preferredSettingsReady) return;
    const candidates = new Map();
    const ambiguous = new Set();
    preferredWordMaxLength = 0;
    for (const word of preferredWordSource) {
      if (typeof word !== "string" || preferredWordDisabled.has(word)) continue;
      const key = normalizePreferredKey(word);
      if (!key) continue;
      const replacement = typeof preferredWordOverrides[word] === "string" && preferredWordOverrides[word].trim()
        ? preferredWordOverrides[word]
        : word;
      if (candidates.has(key) && candidates.get(key) !== replacement) ambiguous.add(key);
      else candidates.set(key, replacement);
      preferredWordMaxLength = Math.max(preferredWordMaxLength, word.length);
    }
    for (const key of ambiguous) candidates.delete(key);
    preferredWords = candidates;
    preferredWordsReady = true;
  }

  function isKnownJoinedBiVariant(text) {
    const key = normalizePreferredKey(text);
    return biPrefixWords.some((word) => key === normalizePreferredKey("بی" + word)) ||
      ["بیچون و چرا", "بیچونوچرا", "بیچون‌وچرا"].some((form) => key === normalizePreferredKey(form));
  }

  function findPreferredWordMatch(text) {
    if (!preferredWordsEnabled || !preferredWordsReady || !preferredWords.size) return null;
    const tailLength = Math.max(preferredWordMaxLength * 2 + 2, 2);
    const offset = Math.max(0, text.length - tailLength);
    const tail = text.slice(offset);
    for (let start = 0; start < tail.length; start++) {
      if (start > 0 && /[\p{L}\p{M}\p{N}_\u200c]/u.test(tail[start - 1])) continue;
      if (start === 0 && offset > 0 && /[\p{L}\p{M}\p{N}_\u200c]/u.test(text[offset - 1])) continue;
      const typed = tail.slice(start);
      if (!/^[\p{L}\p{M}\p{N}_\u200c ]+$/u.test(typed)) continue;
      const key = normalizePreferredKey(typed);
      const replacement = preferredWords.get(key);
      const startsBiPrefix = replacement?.startsWith("بی‌");
      const hasBiBoundary = typed.startsWith("بی ") || typed.startsWith("بی‌");
      if (startsBiPrefix && !hasBiBoundary &&
          !(halfSpaceSettings.bi && isKnownJoinedBiVariant(typed))) continue;
      if (replacement && typed !== replacement) {
        return { start: offset + start, end: text.length, replace: replacement };
      }
    }
    return null;
  }

  function findCorrection(text) {
    const exactMatch = findMatch(text);
    if (exactMatch) {
      return {
        start: exactMatch.start,
        end: text.length,
        replace: exactMatch.rule.replace
      };
    }
    const preferredMatch = findPreferredWordMatch(text);
    if (preferredMatch) return preferredMatch;
    return findHalfSpaceMatch(text);
  }

  function isDelimiter(event) {
    return event.key === "Enter" || /^[\s.,;:!?()[\]{}'"…،؛؟]$/u.test(event.key);
  }

  const pauseStorageKey = "pausedSites";
  const currentHostname = location.hostname.toLowerCase();
  const pageSiteKey = currentHostname.startsWith("www.") ? currentHostname.slice(4) : currentHostname;
  let autocorrectPaused = false;
  let lastReportedPageState = null;
  const recentSpaceCorrections = new WeakMap();

  function reportPageState() {
    const state = {
      hasEditable: hasSupportedEditable(),
      paused: autocorrectPaused
    };

    if (lastReportedPageState &&
        lastReportedPageState.hasEditable === state.hasEditable &&
        lastReportedPageState.paused === state.paused) {
      return;
    }

    lastReportedPageState = state;
    browser.runtime.sendMessage({
      type: "autocorrect:page-state",
      ...state
    }).catch(() => {});
  }

  function hasSupportedEditable() {
    if (document.designMode === "on") return true;
    const candidates = document.querySelectorAll(
      'textarea, input, [contenteditable]'
    );
    for (const element of candidates) {
      if (!element.isConnected || element.disabled || element.readOnly ||
          element.getClientRects().length === 0) continue;
      if (element instanceof HTMLTextAreaElement) return true;
      if (element instanceof HTMLInputElement) {
        const type = (element.type || "text").toLowerCase();
        if (["text", "search", "tel"].includes(type)) return true;
      } else if (element instanceof HTMLElement && element.isContentEditable) {
        return true;
      }
    }
    return false;
  }

  async function loadPauseState() {
    try {
      const stored = await browser.storage.local.get(pauseStorageKey);
      const origins = stored[pauseStorageKey] && typeof stored[pauseStorageKey] === "object"
        ? stored[pauseStorageKey]
        : {};
      autocorrectPaused = origins[pageSiteKey] === true;
    } catch {
      autocorrectPaused = false;
    }
    reportPageState();
  }

  browser.runtime.onMessage.addListener((message) => {
    if (message?.type === "autocorrect:get-pause-state") {
      return loadPauseState().then(() => ({ paused: autocorrectPaused, hasEditable: hasSupportedEditable() }));
    }
    if (message?.type === "autocorrect:set-paused" && typeof message.paused === "boolean") {
      return browser.runtime.sendMessage({
        type: "autocorrect:set-site-paused",
        paused: message.paused
      }).then((state) => {
        autocorrectPaused = Boolean(state?.paused);
        reportPageState();
        return { paused: autocorrectPaused, hasEditable: hasSupportedEditable() };
      });
    }
    return undefined;
  });

  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes[pauseStorageKey]) return;
    const origins = changes[pauseStorageKey].newValue || {};
    autocorrectPaused = origins[pageSiteKey] === true;
    reportPageState();
  });

  let editableStateTimer = null;

  function schedulePageStateReport() {
    if (editableStateTimer !== null) {
      clearTimeout(editableStateTimer);
    }
    editableStateTimer = setTimeout(() => {
      editableStateTimer = null;
      reportPageState();
    }, 150);
  }

  function watchEditableState() {
    reportPageState();
    const observer = new MutationObserver(schedulePageStateReport);
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["contenteditable", "disabled", "readonly", "type", "hidden", "style", "class"]
    });
  }

  loadPauseState();
  if (document.documentElement) watchEditableState();
  else document.addEventListener("DOMContentLoaded", watchEditableState, { once: true });
  window.addEventListener("pageshow", reportPageState);

  function onKeydown(event) {
    if (autocorrectPaused) return;
    if (event.ctrlKey && !event.shiftKey && !event.metaKey && !event.altKey &&
        event.key.toLowerCase() === "z") {
      setTimeout(() => restoreCaretAfterUndo(event.target), 0);
      return;
    }
    if (!rulesReady || !halfSpaceSettingsReady || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || !isDelimiter(event)) return;
    const target = event.target;
    if (event.key === " ") return; // Space is handled after the native input event.

    if (!(target instanceof HTMLElement) || target.isContentEditable) {
      replaceInEditable(target, event);
      return;
    }
    if (target instanceof HTMLTextAreaElement) {
      replaceInInput(target, event);
      return;
    }
    if (target instanceof HTMLInputElement) {
      const type = (target.type || "text").toLowerCase();
      if (!["text", "search", "tel"].includes(type)) return;
      replaceInInput(target, event);
    }
  }

  function onInput(event) {
    // React to the browser's completed native insertion, not keydown timing.
    // Some editors update their DOM/selection after the keydown task; the
    // input event guarantees that the delimiter has actually been inserted.
    if (autocorrectPaused || event.isComposing ||
        event.inputType !== "insertText" ||
        (event.data !== " " && event.data !== "\u00a0")) return;

    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    setTimeout(() => replaceAfterSpace(target), 0);
  }

  function restoreCaretAfterUndo(target) {
    if (!(target instanceof HTMLElement)) return;
    const editor = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
      ? target
      : (target.closest('[contenteditable="true"], [contenteditable=""]') ||
         (target.isContentEditable ? target : null));
    if (!editor) return;

    const history = recentSpaceCorrections.get(editor);
    if (!history?.length) return;
    const currentText = editor instanceof HTMLInputElement || editor instanceof HTMLTextAreaElement
      ? editor.value
      : editor.textContent.replace(/\u00a0/gu, " ");
    let matchIndex = -1;
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].value === currentText) { matchIndex = i; break; }
    }
    if (matchIndex === -1) return;

    const [entry] = history.splice(matchIndex, 1);
    if (editor instanceof HTMLInputElement || editor instanceof HTMLTextAreaElement) {
      editor.setSelectionRange(entry.caret, entry.caret);
      return;
    }

    const point = pointAtTextOffset(editor, entry.caret);
    if (!point) return;
    const range = document.createRange();
    range.setStart(point.node, point.offset);
    range.collapse(true);
    const selection = document.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function replaceAfterSpace(target) {
    if (!(target instanceof HTMLElement)) return;

    if (target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLInputElement &&
         ["text", "search", "tel"].includes((target.type || "text").toLowerCase()))) {
      if (target.readOnly || target.disabled ||
          target.selectionStart === null || target.selectionEnd === null ||
          target.selectionStart !== target.selectionEnd) return;

      const caret = target.selectionStart;
      if (caret < 1 || target.value[caret - 1] !== " ") return;
      const originalValue = target.value;
      const correction = findCorrection(target.value.slice(0, caret - 1));
      if (!correction) return;

      const replacementLength = correction.replace.length;
      const replacedLength = correction.end - correction.start;
      target.setSelectionRange(correction.start, correction.end);
      const inserted = typeof document.execCommand === "function" &&
        document.execCommand("insertText", false, correction.replace);
      if (!inserted) {
        target.setRangeText(correction.replace, correction.start, correction.end, "end");
        target.dispatchEvent(new InputEvent("input", {
          bubbles: true,
          inputType: "insertReplacementText",
          data: correction.replace
        }));
      }

      const nextCaret = caret + replacementLength - replacedLength;
      target.setSelectionRange(nextCaret, nextCaret);
      const history = recentSpaceCorrections.get(target) || [];
      history.push({ value: originalValue, caret });
      recentSpaceCorrections.set(target, history);
      return;
    }

    const editor = target.closest('[contenteditable="true"], [contenteditable=""]') ||
      (target.isContentEditable ? target : null);
    if (!editor) return;

    const selection = document.getSelection();
    if (!selection || !selection.isCollapsed || !selection.anchorNode ||
        !editor.contains(selection.anchorNode)) return;

    const beforeCaret = document.createRange();
    beforeCaret.selectNodeContents(editor);
    beforeCaret.setEnd(selection.anchorNode, selection.anchorOffset);
    const textBeforeCaret = beforeCaret.toString();
    if (!/[ \u00a0]$/u.test(textBeforeCaret)) return;

    const originalValue = editor.textContent.replace(/\u00a0/gu, " ");
    const originalCaret = textBeforeCaret.length;
    const textBeforeSpace = textBeforeCaret.slice(0, -1);
    const correction = findCorrection(textBeforeSpace);
    if (!correction) return;

    const startPoint = pointAtTextOffset(editor, correction.start);
    const endPoint = pointAtTextOffset(editor, textBeforeSpace.length);
    if (!startPoint || !endPoint) return;

    const replacementRange = document.createRange();
    replacementRange.setStart(startPoint.node, startPoint.offset);
    replacementRange.setEnd(endPoint.node, endPoint.offset);
    selection.removeAllRanges();
    selection.addRange(replacementRange);

    const inserted = typeof document.execCommand === "function" &&
      document.execCommand("insertText", false, correction.replace);
    if (!inserted) {
      replacementRange.deleteContents();
      const textNode = document.createTextNode(correction.replace);
      replacementRange.insertNode(textNode);
      editor.dispatchEvent(new InputEvent("input", {
        bubbles: true,
        inputType: "insertReplacementText",
        data: correction.replace
      }));
    }

    const nextCaretOffset = textBeforeSpace.length +
      correction.replace.length - (correction.end - correction.start) + 1;
    const nextPoint = pointAtTextOffset(editor, nextCaretOffset);
    if (nextPoint) {
      const caretRange = document.createRange();
      caretRange.setStart(nextPoint.node, nextPoint.offset);
      caretRange.collapse(true);
      selection.removeAllRanges();
      selection.addRange(caretRange);
      const history = recentSpaceCorrections.get(editor) || [];
      history.push({ value: originalValue, caret: originalCaret });
      recentSpaceCorrections.set(editor, history);
    }
  }

  function replaceInInput(input, event) {
    if (input.readOnly || input.disabled || input.selectionStart === null || input.selectionEnd === null) return;
    if (input.selectionStart !== input.selectionEnd) return;
    const caret = input.selectionStart;
    const correction = findCorrection(input.value.slice(0, caret));
    if (!correction) return;
    const delimiter = getInlineDelimiter(event.key);
    const replacementText = correction.replace + delimiter;
    let inserted = false;
    if (typeof input.setSelectionRange === "function" &&
        typeof document.execCommand === "function") {
      input.setSelectionRange(correction.start, correction.end);
      inserted = document.execCommand("insertText", false, replacementText);
    }
    if (inserted && delimiter) event.preventDefault();
    if (!inserted) {
      input.setRangeText(correction.replace, correction.start, correction.end, "end");
      input.dispatchEvent(new InputEvent("input", {
        bubbles: true,
        inputType: "insertReplacementText",
        data: correction.replace
      }));
    }
  }

  function replaceInEditable(target, event) {
    if (!(target instanceof HTMLElement)) return;
    const editor = target.closest('[contenteditable="true"], [contenteditable=""]') ||
      (target.isContentEditable ? target : null);
    if (!editor) return;

    const selection = document.getSelection();
    if (!selection || !selection.isCollapsed || !selection.anchorNode || !editor.contains(selection.anchorNode)) return;

    const beforeCaret = document.createRange();
    beforeCaret.selectNodeContents(editor);
    beforeCaret.setEnd(selection.anchorNode, selection.anchorOffset);
    const text = beforeCaret.toString();
    const correction = findCorrection(text);
    if (!correction) return;

    const startPoint = pointAtTextOffset(editor, correction.start);
    if (!startPoint) return;

    const replacementRange = document.createRange();
    replacementRange.setStart(startPoint.node, startPoint.offset);
    replacementRange.setEnd(selection.anchorNode, selection.anchorOffset);
    selection.removeAllRanges();
    selection.addRange(replacementRange);
    const delimiter = getInlineDelimiter(event.key);
    const replacementText = correction.replace + delimiter;
    const inserted = typeof document.execCommand === "function"
      ? document.execCommand("insertText", false, replacementText)
      : false;
    if (inserted && delimiter) event.preventDefault();
    if (!inserted) {
      replacementRange.deleteContents();
      const textNode = document.createTextNode(correction.replace);
      replacementRange.insertNode(textNode);
      replacementRange.setStartAfter(textNode);
      replacementRange.collapse(true);
      selection.removeAllRanges();
      selection.addRange(replacementRange);
      editor.dispatchEvent(new InputEvent("input", {
        bubbles: true,
        inputType: "insertReplacementText",
        data: correction.replace
      }));
    }
  }

  function getInlineDelimiter(key) {
    return key === " " || /^[.,;:!?()[\]{}'"…،؛؟]$/u.test(key) ? key : "";
  }

  function pointAtTextOffset(root, offset) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let remaining = offset;
    let node;
    while ((node = walker.nextNode())) {
      const length = node.nodeValue.length;
      if (remaining <= length) return { node, offset: remaining };
      remaining -= length;
    }
    return null;
  }

  document.addEventListener("keydown", onKeydown, true);
  document.addEventListener("input", onInput, true);
})();

