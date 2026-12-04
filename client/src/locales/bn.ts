import { LANDING_FAQS_BN, faqDictionaryEntries } from "@shared/landing-content";

const bn = {
  // Nav
  "nav.skipToContent": "সরাসরি মূল অংশে যান",
  "nav.homeAria": "MealTrack হোম",
  "nav.features": "বৈশিষ্ট্য",
  "nav.howItWorks": "যেভাবে কাজ করে",
  "nav.cycle": "এক সাইকেল",
  "nav.faq": "প্রশ্নোত্তর",
  "nav.signIn": "লগইন",
  "nav.createMess": "মেস খুলুন",
  "nav.createMessShort": "শুরু করুন",
  "nav.productAria": "প্রোডাক্ট",
  "nav.accountAria": "অ্যাকাউন্ট",
  "nav.sectionsAria": "পেজের অংশ",
  "nav.switchLang": "ভাষা বদলান",
  "nav.switchDark": "ডার্ক মোডে যান",
  "nav.switchLight": "লাইট মোডে যান",
  "nav.theme": "থিম বদলান",

  // Hero
  "hero.eyebrow": "মেস, হোস্টেল ও শেয়ারড ফ্ল্যাটের জন্য",
  "hero.titleA": "খাবারের হিসাব আর মেস ম্যানেজমেন্ট,",
  "hero.titleB": "পূর্ণ টাকায় মিটমাট।",
  "hero.lede":
    "প্রতিদিনের খাবার, জমা, বাজারের খরচ আর খাবারের হার — সব এক শেয়ার্ড লেজারে। মাস শেষে সবার ব্যালেন্স আগেই হিসাব করা থাকে।",
  "hero.primary": "ফ্রিতে মেস খুলুন",
  "hero.secondary": "যেভাবে কাজ করে",
  "hero.trust": "ফ্রিতে শুরু · কার্ড লাগে না · অফলাইনেও চলে",
  "hero.sampleMess": "রহমান ভিলা",
  "hero.sampleCycle": "ডিসেম্বর 2026",
  "hero.cycleLabel": "সাইকেল 12",
  "hero.status": "খোলা সাইকেল",
  "hero.mealRate": "খাবারের হার",
  "hero.totalMeals": "মোট খাবার",
  "hero.deposits": "জমা",
  "hero.fundShort": "ফান্ড ঘাটতি",
  "hero.week": "এই সপ্তাহ",
  "hero.weekHint": "লগ করা খাবার",
  "hero.member1": "রহিম",
  "hero.member2": "করিম",
  "hero.member3": "নাবিল",
  "hero.member4": "সাজিদ",
  "hero.getsBack": "ফেরত পাবেন",
  "hero.paysIn": "দিতে হবে",
  "hero.sampleNote": "নমুনা সাইকেল · সংখ্যাগুলো কেবল উদাহরণ",
  "hero.chipUpdate": "লগ করলেই আপডেট",
  "hero.chipHalf": "আধা খাবারও হিসাবে",

  // Capability strip
  "strip.aria": "MealTrack যা যা করতে পারে",
  "strip.offline": "অফলাইনেও চলে",
  "strip.offlineBody": "দুর্বল সংযোগেও খাবার লগ করুন; ফিরে এলে সব সিঙ্ক হয়ে যাবে।",
  "strip.push": "পুশ রিমাইন্ডার",
  "strip.pushBody": "খাবার বা জমা বাকি থাকলে হালকা একটি মনে করিয়ে দেওয়া।",
  "strip.share": "রিড-অনলি শেয়ার লিংক",
  "strip.shareBody": "এডিট অ্যাক্সেস না দিয়েই ব্যালেন্স শেয়ার করুন।",
  "strip.roles": "রোল-ভিত্তিক অ্যাক্সেস",
  "strip.rolesBody": "ম্যানেজার সাইকেল চালান, মেম্বার নিজের সংখ্যা দেখেন।",
  "strip.half": "আধা খাবারের সুবিধা",
  "strip.halfBody": "কেউ একবেলা না খেলে সেই আধা খাবারও হিসাবে ধরা যায়।",

  // Product showcase
  "show.kicker": "অ্যাপের ভেতরে",
  "show.title": "সাইকেলের প্রতিটি অংশ, এক জায়গায়।",
  "show.body":
    "খাবার, জমা, বাজারের খরচ আর ইউটিলিটি — সব একই লেজারে জমা হয়। মাসটা কেমন যাচ্ছে, সবসময় জানা থাকে।",
  "show.mealTitle": "প্রতিদিনের খাবার, প্রতিদিন তাড়া না দিয়েই।",
  "show.mealBody":
    "সপ্তাহজুড়ে নাস্তা, দুপুর ও রাতের খাবার ট্যাপ করুন। আধা খাবারও গণনা হয়। লেজার সাথে সাথে আপডেট থাকে।",
  "show.weekLabel": "এই সপ্তাহ",
  "show.weekMembers": "4 জন সদস্য",
  "show.breakfast": "নাস্তা",
  "show.lunch": "দুপুর",
  "show.dinner": "রাত",
  "show.halfLegend": "আধা খাবারও গণনা হয়, বাদ পড়ে না।",
  "show.depositsTitle": "জমার হিসাব নিজেই মিলে যায়।",
  "show.depositsBody":
    "একবার জমা লিখুন। প্রতিটি সদস্যের চলতি ব্যালেন্স সঙ্গে সঙ্গে হিসাব হয়ে যায়।",
  "show.today": "আজ",
  "show.yesterday": "গতকাল",
  "show.earlier": "10 ডিসেম্বর",
  "show.runningBalance": "চলতি ব্যালেন্স",
  "show.bazarTitle": "বাজারের খরচ, ন্যায্যভাবে ভাগ।",
  "show.bazarBody":
    "বাজার বা ইউটিলিটি বিল লগ করুন। খাবারের খরচ খাবার অনুযায়ী, ফিক্সড খরচ দিন অনুযায়ী ভাগ হয়।",
  "show.bazarPhotoAlt":
    "কাঠের টেবিলে ভাত, ডাল, তরকারি আর রুটিসহ মেসের একসাথে খাওয়ার পরিবেশন।",
  "show.bazarChip": "শুক্রবারের বাজার · ৳3,850",
  "show.rateTitle": "এক লাইনেই বোঝানো যায় এমন খাবারের হার।",
  "show.rateBody":
    "খাবারের খরচ ÷ মোট খাবার। লুকানো সূত্র নেই, স্প্রেডশিট খোঁড়াখুঁড়িও নেই।",
  "show.perMeal": "প্রতি খাবার",
  "show.mealCosts": "খাবারের খরচ",
  "show.totalMeals": "মোট খাবার",
  "show.mealRateLabel": "খাবারের হার",
  "show.costMix": "খরচের ভাগ",
  "show.utilities": "ইউটিলিটি",
  "show.settleTitle": "মাস শেষের হিসাব, শেয়ার করার জন্য তৈরি।",
  "show.settleBody":
    "সাইকেল বন্ধ করুন, কে দেবেন আর কে ফেরত পাবেন — পূর্ণ টাকায় দেখুন।",
  "show.member": "সদস্য",
  "show.balance": "ব্যালেন্স",
  "show.reportsTitle": "রিপোর্ট, এক্সপোর্ট আর রিড-অনলি লিংক।",
  "show.reportsBody":
    "PDF, Excel, PNG বা CSV-তে হিসাব শেয়ার করুন। দরকার হলে কাউকে রিড-অনলি ভিউ দিন।",
  "show.linkValue": "mealtrack.live/shared/8K2M4P",
  "show.readOnly": "রিড-অনলি",
  "show.noEdit": "এডিট অ্যাক্সেস নেই",
  "show.historyTitle": "আর্কাইভ করা সাইকেল",
  "show.historyCycle1": "সাইকেল 11",
  "show.historyCycle2": "সাইকেল 10",
  "show.historyClosed": "বন্ধ",

  // How it works
  "how.kicker": "যেভাবে কাজ করে",
  "how.title": "প্রথম খাবার থেকে মিটে যাওয়া মাস।",
  "how.body": "একবার সেটআপ করুন। তারপর যা ঘটে, লগ করুন।",
  "how.step1Title": "মেস খুলুন",
  "how.step1Body":
    "ফ্রিতে সাইন আপ করুন, মেসের নাম দিন, সাইকেল ঠিক করুন। আপনি হয়ে যাবেন ম্যানেজার।",
  "how.step2Title": "সদস্যদের ইনভাইট করুন",
  "how.step2Body":
    "চ্যাট বা SMS-এ একটা ইনভাইট লিংক পাঠান। তারা খুলে সাইন আপ করে মেসে যোগ দেবেন।",
  "how.step3Title": "খাবার ও খরচ লগ করুন",
  "how.step3Body":
    "সদস্যরা নিজের খাবার লগ করেন। ম্যানেজার জমা, বাজার আর বিল লিখেন। লেজার সবসময় হালনাগাদ থাকে।",
  "how.footnote": "সদস্যদের যোগ দেওয়া ফ্রি। ম্যানেজারের অ্যাকাউন্টও ফ্রি।",
  "how.membersLabel": "4 জন সদস্য",
  "how.inviteBadge": "ইনভাইট",
  "how.inviteLinkLabel": "ইনভাইট লিংক",
  "how.inviteLinkValue": "mealtrack.live/invite/rahim-villa",
  "how.readOnly": "রিড-অনলি",
  "how.joined": "3 জন যোগ দিয়েছেন",
  "how.inviteNote":
    "লিংক যার কাছে আছে, সে-ই অ্যাকাউন্ট খুলে যোগ দিতে পারবেন। সদস্যদের যোগ দেওয়া ফ্রি।",
  "how.sampleNote": "নমুনা ইনভাইট",

  // Roles
  "roles.kicker": "কার জন্য",
  "roles.title": "দুই ভিউ, একই হিসাব।",
  "roles.body":
    "ম্যানেজার লেজার ঠিক রাখেন। সদস্য দেখেন তাঁর টাকা কোথায় গেল।",
  "roles.managerEyebrow": "ম্যানেজারের জন্য",
  "roles.managerTitle": "হিসাবের পেছনে না দৌড়ে মাস চালান।",
  "roles.managerBody":
    "সাইকেল খুলুন, লেজার গুছিয়ে রাখুন, আর এমন সেটেলমেন্টে শেষ করুন যা কেউ প্রশ্ন করতে পারবে না।",
  "roles.m1": "খাবার, জমা, বাজারের খরচ আর ইউটিলিটি — এক লেজারে।",
  "roles.m2": "সাইকেল বন্ধ করার আগেই সবার ব্যালেন্স দেখুন।",
  "roles.m3": "বাসার মিটিংয়ের জন্য PDF বা Excel হিসাব এক্সপোর্ট করুন।",
  "roles.m4": "রিড-অনলি শেয়ার লিংকের নিয়ন্ত্রণ আপনার হাতে।",
  "roles.managerVisualLabel": "সাইকেল নিয়ন্ত্রণ",
  "roles.managerVisualValue": "30 দিনের মধ্যে 18তম দিন",
  "roles.managerVisualSub": "4 জন সদস্য · 300 খাবার লগ হয়েছে",
  "roles.managerCta": "ফ্রিতে মেস খুলুন",
  "roles.memberEyebrow": "সদস্যের জন্য",
  "roles.memberTitle": "কাউকে না জিজ্ঞেস করেই নিজের হিসাব দেখুন।",
  "roles.memberBody":
    "টোটাল জানার জন্য আর ম্যানেজারের পেছনে ঘোরার দরকার নেই। খাবার, জমা আর ব্যালেন্স সবসময় দেখা যায়।",
  "roles.p1": "ম্যানেজারের ইনভাইট লিংক দিয়ে যোগ দিন।",
  "roles.p2": "নিজের খাবার লগ করুন, আধা খাবারসহ।",
  "roles.p3": "নিজের জমা, খাবারের খরচ আর ইউটিলিটির ভাগ দেখুন।",
  "roles.p4": "সাইকেল শেষের আগেই জানুন কত দিতে হবে বা কত ফেরত পাবেন।",
  "roles.memberVisualLabel": "আপনার ব্যালেন্স",
  "roles.memberVisualSub": "সাইকেল শেষে ফেরত",
  "roles.memberVisualMeta": "আপনার জমা",
  "roles.memberVisualNote": "নমুনা সদস্য · কেবল উদাহরণ",
  "roles.memberCta": "নিজের মেসে লগইন করুন",

  // One cycle, end to end
  "cycle.kicker": "এক সাইকেল, শুরু থেকে শেষ",
  "cycle.title": "হিসাবটাই এখানে আসল।",
  "cycle.body":
    "একটি বাস্তব মেস সাইকেল, ধাপে ধাপে। প্রতিটি সংখ্যা সেই নিয়মই মানে যা MealTrack মাস শেষে ব্যবহার করে।",
  "cycle.step1Title": "সাইকেল খুলুন",
  "cycle.step1Body":
    "শুরুর তারিখ, সদস্য আর ইউটিলিটির ভাগ ঠিক করুন। লেজার খালি অবস্থায় শুরু হয়, সবার জন্য একটাই।",
  "cycle.step2Title": "খাবার ও খরচ লগ করুন",
  "cycle.step2Body":
    "সদস্যরা খাবার লগ করেন। বাজার আর ইউটিলিটি বিল যেভাবে খরচ হয়, সেভাবেই জমা হয়।",
  "cycle.step3Title": "সাইকেল বন্ধ করুন",
  "cycle.step3Body":
    "MealTrack খাবারের হার আর প্রত্যেকের ভাগ হিসাব করে। শেষের আগে কিছুই রাউন্ড হয় না।",
  "cycle.step4Title": "ব্যালেন্স মিটিয়ে নিন",
  "cycle.step4Body":
    "কে দেবেন আর কে ফেরত পাবেন দেখুন। সাইকেলটি রিড-অনলি হিস্ট্রিতে লক হয়ে যায়।",
  "cycle.mathNote":
    "খাবারের খরচ খাওয়া খাবার অনুযায়ী। মেসের সেটিং অনুযায়ী ফিক্সড খরচ সমান ভাগে অথবা মেসে থাকা দিনের অনুপাতে ভাগ হয়।",
  "cycle.sheetTitle": "রহমান ভিলা · নভেম্বর 2026",
  "cycle.sheetSub": "4 জন সদস্য · 30 দিন · সাইকেল বন্ধ",
  "cycle.closed": "বন্ধ",
  "cycle.mealExpenses": "খাবারের খরচ",
  "cycle.totalMeals": "মোট খাবার",
  "cycle.mealRate": "খাবারের হার",
  "cycle.formulaMeal": "৳18,900 খাবারের খরচ ÷ 300 খাবার = প্রতি খাবারে ৳63.00",
  "cycle.formulaUtility":
    "ইউটিলিটি: ৳13,500 ÷ 4 সদস্য = প্রত্যেকে ৳3,375 (প্রয়োজনে দিন অনুযায়ী)",
  "cycle.member": "সদস্য",
  "cycle.meals": "খাবার",
  "cycle.cost": "খরচ",
  "cycle.deposit": "জমা",
  "cycle.balance": "ব্যালেন্স",
  "cycle.getsBack": "ফেরত পাবেন",
  "cycle.paysIn": "দিতে হবে",
  "cycle.mealsLower": "খাবার",
  "cycle.costLower": "খরচ",
  "cycle.depositLower": "জমা",
  "cycle.fundShortLabel": "ফান্ড ঘাটতি",
  "cycle.fundShortValue": "৳900 তুলতে হবে",
  "cycle.sampleNote": "নমুনা সাইকেল · সংখ্যাগুলো কেবল উদাহরণ",

  // Trust and privacy
  "trust.kicker": "প্রাইভেসি ও নির্ভরযোগ্যতা",
  "trust.title": "ডিফল্টভাবে প্রাইভেট। এক্সপোর্টও আপনার হাতে।",
  "trust.body":
    "MealTrack একটা শেয়ার্ড লেজার, কারো স্কোরবোর্ড নয়। অ্যাক্সেস রোল অনুযায়ী, আর শেয়ারিং ম্যানেজারের ইচ্ছা।",
  "trust.footnote":
    "রোল-ভিত্তিক অ্যাক্সেস আর রিড-অনলি শেয়ার লিংক। আপনার মেসের তথ্য প্রকাশ করা হয় না।",
  "trust.membersTitle": "শুধু সদস্যদের জন্য",
  "trust.membersBody": "আপনার মেসের তথ্য মেসের সদস্যরা দেখেন, সাধারণ কেউ নয়।",
  "trust.shareTitle": "রিড-অনলি শেয়ারিং",
  "trust.shareBody":
    "ম্যানেজার ব্যালেন্স দেখানোর জন্য Meal Code ভিউ চালু করতে পারেন, আবার যেকোনো সময় বন্ধ করতে পারেন।",
  "trust.exportTitle": "দরকার হলে এক্সপোর্ট",
  "trust.exportBody":
    "হিসাব PDF, Excel, PNG বা CSV-তে ডাউনলোড করুন। ইতিহাস আপনারই থাকে।",
  "trust.offlineTitle": "দুর্বল সংযোগেও কাজ করে",
  "trust.offlineBody":
    "অফলাইনে খাবার লগ করুন; সংযোগ ফিরলে অপেক্ষমাণ পরিবর্তনগুলো সিঙ্ক হয়।",

  // FAQ — Q&A comes from the shared source so it matches the JSON-LD exactly
  "faq.kicker": "প্রশ্নোত্তর",
  "faq.title": "সোজা উত্তর।",
  "faq.body": "মেস কাগজ থেকে অ্যাপে নেওয়ার আগে যে বিষয়গুলো জানা দরকার।",
  "faq.note":
    "এখনো দ্বিধা? লগইন করে ম্যানেজারকে জিজ্ঞেস করুন, বা নিজের একটা ফ্রি মেস খুলে দেখুন।",
  ...faqDictionaryEntries(LANDING_FAQS_BN),

  // Final CTA
  "cta.kicker": "এখান থেকেই শুরু",
  "cta.title": "গ্রুপ চ্যাটের হিসাব ছাড়াই পরের সাইকেল শেষ করুন।",
  "cta.sub":
    "কয়েক মিনিটেই মেস খুলুন। শুরু করা ফ্রি, বাসার জন্য প্রাইভেট, আর হিসাব পূর্ণ টাকায়।",
  "cta.button": "ফ্রিতে মেস খুলুন",
  "cta.signIn": "লগইন",
  "cta.micro": "ফ্রিতে শুরু · কার্ড লাগে না · সদস্যদের যোগ দেওয়াও ফ্রি",

  // Footer
  "footer.brandLine":
    "বাংলাদেশের মেস ও শেয়ারড বাসার জন্য খাবার, জমা আর সেটেলমেন্টের শেয়ার্ড লেজার।",
  "footer.reassurance": "অফলাইনেও চলে · ফ্রিতে শুরু · BDT-তে হিসাব",
  "footer.product": "প্রোডাক্ট",
  "footer.account": "অ্যাকাউন্ট",
  "footer.features": "বৈশিষ্ট্য",
  "footer.oneCycle": "এক সাইকেল",
  "footer.howItWorks": "যেভাবে কাজ করে",
  "footer.faq": "প্রশ্নোত্তর",
  "footer.createMess": "মেস খুলুন",
  "footer.signIn": "লগইন",
  "footer.language": "ভাষা",
  "footer.english": "English",
  "footer.bengali": "বাংলা",
  "footer.rights": "সর্বস্বত্ব সংরক্ষিত।",
  "footer.madeFor": "বাংলাদেশের শেয়ার্ড রান্নাঘরের জন্য তৈরি।",

  // Auth — left column
  "auth.trustedBy": "হোস্টেল, মেস ও সহবাসীদের ভরসা",
  "auth.headlineA": "Meal management,",
  "auth.headlineB": "সহজ করে।",
  "auth.lede":
    "খাবার লগ করুন, খরচ ভাগ করুন, ব্যালেন্স মিটমাট করুন — আপনার মেসের জন্য একটাই সুরক্ষিত শেয়ারড ওয়ার্কস্পেস।",
  "auth.card1Title": "প্রতিদিনের খাবার ট্র্যাকিং",
  "auth.card1Desc":
    "নাস্তা, দুপুরের খাবার, রাতের খাবার — প্রতি মেম্বারের জন্য লগ করুন। নিজের খাবারের হার স্বয়ংক্রিয় হিসাব হয়।",
  "auth.card2Title": "ট্রান্সপারেন্ট শেয়ার্ড লেজার",
  "auth.card2Desc":
    "জমা, বাজার ও ইউটিলিটি বিলের লাইভ ট্র্যাক — সবাই একই সংখ্যা দেখেন।",
  "auth.card3Title": "ঝটপট সেটেলমেন্ট",
  "auth.card3Desc":
    "সাইকেল বন্ধ করুন, সাথে সাথে দেখুন কে কত দেবেন। চূড়ান্ত সাইকেলগুলো হিস্ট্রিতে আর্কাইভ থাকে।",
  "auth.compactLede":
    "খাবার লগ করুন, খরচ ভাগ করুন, ব্যালেন্স মিটমাট করুন — সব এক জায়গায়।",

  // Auth — card chrome
  "auth.titleLogin": "আবার স্বাগতম",
  "auth.titleSignup": "অ্যাকাউন্ট তৈরি করুন",
  "auth.titleForgot": "পাসওয়ার্ড রিসেট করুন",
  "auth.titleReset": "নতুন পাসওয়ার্ড দিন",
  "auth.modeSignIn": "লগইন",
  "auth.modeCreate": "অ্যাকাউন্ট তৈরি",
  "auth.backToSignIn": "লগইনে ফিরে যান",
  "auth.google": "Google দিয়ে লগইন করুন",
  "auth.googleRedirecting": "রিডাইরেক্ট হচ্ছে…",
  "auth.orUseEmail": "অথবা ইমেইল দিয়ে",
  "auth.emailLabel": "ইমেইল",
  "auth.nameLabel": "নাম",
  "auth.namePlaceholder": "আপনার পুরো নাম দিন",
  "auth.passwordLabel": "পাসওয়ার্ড",
  "auth.newPasswordLabel": "নতুন পাসওয়ার্ড",
  "auth.passwordPlaceholder": "আপনার পাসওয়ার্ড দিন",
  "auth.newPasswordPlaceholder": "নতুন পাসওয়ার্ড দিন",
  "auth.confirmPasswordPlaceholder": "পাসওয়ার্ড আবার দিন",
  "auth.confirmPasswordLabel": "পাসওয়ার্ড নিশ্চিত করুন",
  "auth.forgotPassword": "পাসওয়ার্ড ভুলে গেছেন?",
  "auth.hidePassword": "পাসওয়ার্ড লুকান",
  "auth.showPassword": "পাসওয়ার্ড দেখুন",

  // Auth — hints
  "auth.hintLogin": "ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।",
  "auth.hintSignup": "ইমেইল ও পাসওয়ার্ড দিয়ে অ্যাকাউন্ট তৈরি করুন।",
  "auth.hintForgot":
    "আপনার ইমেইল ঠিকানা দিন, আমরা পাসওয়ার্ড রিসেট লিংক পাঠিয়ে দেব।",
  "auth.hintReset":
    "একটি শক্তিশালী নতুন পাসওয়ার্ড বেছে নিন, পরেরবার লগইনে সেটিই ব্যবহার করবেন।",

  // Auth — submit buttons
  "auth.submitLogin": "ইমেইল দিয়ে লগইন",
  "auth.submitSignup": "অ্যাকাউন্ট তৈরি করুন",
  "auth.submitForgot": "রিসেট লিংক পাঠান",
  "auth.submitReset": "পাসওয়ার্ড আপডেট করুন",
  "auth.processing": "প্রসেস হচ্ছে…",

  // Auth — resend
  "auth.resendButton": "কনফার্মেশন ইমেইল আবার পাঠান",
  "auth.resending": "কনফার্মেশন পাঠানো হচ্ছে…",

  // Auth — messages
  "auth.msgResetSent":
    "পাসওয়ার্ড রিসেট ইমেইল পাঠানো হয়েছে। আপনার ইনবক্স চেক করুন।",
  "auth.msgPasswordUpdated":
    "পাসওয়ার্ড আপডেট হয়েছে। নতুন পাসওয়ার্ড দিয়ে লগইন করুন।",
  "auth.msgAlreadyRegistered":
    "এই ইমেইলটি আগে থেকেই রেজিস্টার্ড। লগইন করার চেষ্টা করুন।",
  "auth.msgSignupConfirmSent":
    "অ্যাকাউন্ট তৈরি হয়েছে। আপনার ইমেইলে কনফার্মেশন লিংক চেক করুন।",
  "auth.msgSignedIn": "অ্যাকাউন্ট তৈরি হয়েছে। আপনি এখন সাইন ইন আছেন।",
  "auth.msgResendSent":
    "যদি অ্যাকাউন্টের কনফার্মেশন দরকার হয়, নতুন ইমেইল পাঠানো হয়েছে।",
  "auth.recoveryMessage": "আপনার অ্যাকাউন্টের জন্য নতুন পাসওয়ার্ড দিন।",

  // Auth — validation
  "auth.vNameMissing": "নাম লিখুন।",
  "auth.vEmailInvalid": "সঠিক ইমেইল ঠিকানা দিন।",
  "auth.vPasswordShort": "পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।",
  "auth.vPasswordsMismatch": "পাসওয়ার্ড দুটি মিলছে না।",

  // Auth — password strength
  "auth.strengthLabel": "শক্তিশালীতা:",
  "auth.strengthWeak": "দুর্বল",
  "auth.strengthGood": "ভালো",
  "auth.strengthStrong": "শক্তিশালী",
  "auth.sixPlusChars": "✓ ৬+ অক্ষর",
  "auth.atLeastSix": "অন্তত ৬ অক্ষর লাগবে",

  // Auth — errors
  "auth.errEmailNotConfirmed":
    "লগইনের আগে আপনার ইমেইল কনফার্ম করুন। নিচ থেকে আবার কনফার্মেশন ইমেইল চাইতে পারেন।",
  "auth.errInvalidCredentials": "ইমেইল বা পাসওয়ার্ড সঠিক নয়।",
  "auth.errCreateFailed":
    "এই অ্যাকাউন্ট ভেরিফাই করা যায়নি। আপনার ইমেইল চেক করুন অথবা লগইন করার চেষ্টা করুন।",
  "auth.errAlreadyExists":
    "এই ইমেইলটি আগে থেকেই রেজিস্টার্ড। লগইন করার চেষ্টা করুন।",
  "auth.errWeakPassword":
    "অ্যাকাউন্টের প্রয়োজনীয়তা অনুসারে শক্তিশালী পাসওয়ার্ড দিন।",
  "auth.errSignupDisabled":
    "বর্তমানে নতুন অ্যাকাউন্ট খোলা বন্ধ। এক্সেস পেতে ম্যানেজারের সাথে কথা বলুন।",
  "auth.errRateLimit":
    "সম্প্রতি পাসওয়ার্ড রিসেট ইমেইল চাওয়ার একটা অনুরোধ এসেছে। একটু পরে আবার চেষ্টা করুন।",
  "auth.errNetwork":
    "অথেনটিকেশন সার্ভিসে পৌঁছানো যায়নি। আপনার সংযোগ চেক করে আবার চেষ্টা করুন।",
  "auth.errInvalidGrant":
    "রিসেট লিংকটি অবৈধ বা মেয়াদ শেষ। নতুন করে অনুরোধ করুন।",
  "auth.errRedirect": "এই অ্যাপ URL-টি Supabase Auth এর রিডাইরেক্ট সেটিং-এ অনুমোদিত নয়। সেখানে যোগ করুন অথবা ডেপ্লয়ড অ্যাপ থেকে আবার চেষ্টা করুন।",
  "auth.errGeneric": "কিছু সমস্যা হয়েছে। আবার চেষ্টা করুন।",
} as const;

export default bn;
