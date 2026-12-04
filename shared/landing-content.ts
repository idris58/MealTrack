/**
 * Landing-page FAQ content — the single source of truth shared by:
 *   - the React landing page (through the EN/BN locale dictionaries)
 *   - the server-injected FAQPage JSON-LD (server/public-meta.ts)
 *   - the prerendered public pages (script/prerender.tsx)
 *
 * Keep the two languages in sync by editing here only.
 */
export interface FaqItem {
  readonly q: string;
  readonly a: string;
}

export const LANDING_FAQS = [
  {
    q: "Is MealTrack free?",
    a: "Yes. Creating a mess and joining one are both free. There is no card and no trial countdown.",
  },
  {
    q: "How do I invite my housemates?",
    a: "The manager creates an invite link inside the app and shares it in chat or by SMS. Anyone who opens it can make an account and join that mess.",
  },
  {
    q: "How does MealTrack split costs?",
    a: "Meal costs follow the meals actually eaten: meal rate = meal expenses ÷ total meals. For fixed costs like rent, gas and internet, each mess chooses an equal split or a split prorated to the days each member was in the mess.",
  },
  {
    q: "What happens when the cycle ends?",
    a: "The manager closes the cycle. MealTrack calculates each member's balance — who pays in and who gets a refund — to whole taka, then archives the cycle read-only in History.",
  },
  {
    q: "Who can see my mess's data?",
    a: "Only members of your mess. Nothing is public by default. The manager can turn on a read-only Meal Code view for sharing balances, and can disable it at any time.",
  },
  {
    q: "Do I need to install anything?",
    a: "No. MealTrack runs in your browser on phone and desktop. You can install it to your home screen as a PWA, and it updates itself. You can also log meals offline; changes sync when you reconnect.",
  },
] as const satisfies readonly FaqItem[];

export const LANDING_FAQS_BN = [
  {
    q: "MealTrack কি ফ্রি?",
    a: "হ্যাঁ। মেস তৈরি করা আর মেসে যোগ দেওয়া — দুটোই ফ্রি। কোনো কার্ড লাগে না, ট্রায়ালের সময়সীমাও নেই।",
  },
  {
    q: "কিভাবে বাসার সবাইকে ইনভাইট করব?",
    a: "ম্যানেজার অ্যাপ থেকেই একটা ইনভাইট লিংক তৈরি করে চ্যাট বা SMS-এ পাঠান। লিংকটি খুলে যে কেউ অ্যাকাউন্ট খুলে সেই মেসে যোগ দিতে পারেন।",
  },
  {
    q: "MealTrack খরচ কীভাবে ভাগ করে?",
    a: "খাবারের খরচ ভাগ হয় আসলে কত খাবার খাওয়া হয়েছে তার ওপর: খাবারের হার = খাবারের খরচ ÷ মোট খাবার। ভাড়া, গ্যাস, ইন্টারনেটের মতো ফিক্সড খরচ মেসের পছন্দ অনুযায়ী সমান ভাগে অথবা প্রত্যেকে মেসে যত দিন ছিলেন সেই অনুপাতে ভাগ হয়।",
  },
  {
    q: "সাইকেল শেষ হলে কী হয়?",
    a: "ম্যানেজার সাইকেল বন্ধ করেন। MealTrack সবার ব্যালেন্স হিসাব করে — কে দেবেন আর কে ফেরত পাবেন — পূর্ণ টাকায়, তারপর সাইকেলটি হিস্ট্রিতে রিড-অনলি আর্কাইভে রাখে।",
  },
  {
    q: "আমার মেসের তথ্য কে দেখতে পাবে?",
    a: "শুধু আপনার মেসের সদস্যরাই। ডিফল্টভাবে কিছুই পাবলিক নয়। ম্যানেজার চাইলে ব্যালেন্স শেয়ার করার জন্য রিড-অনলি Meal Code ভিউ চালু করতে পারেন, আবার যেকোনো সময় বন্ধ করতে পারেন।",
  },
  {
    q: "কিছু ইনস্টল করতে হবে?",
    a: "না। ফোনে ও ডেস্কটপে ব্রাউজারেই চলে। চাইলে হোম স্ক্রিনে PWA হিসেবে ইনস্টল করতে পারেন — নিজে থেকেই আপডেট হয়। অফলাইনেও খাবার লগ করা যায়; সংযোগ ফিরলে পরিবর্তনগুলো সিঙ্ক হয়।",
  },
] as const satisfies readonly FaqItem[];

export const LANDING_FAQS_BY_LOCALE: Record<"en" | "bn", readonly FaqItem[]> = {
  en: LANDING_FAQS,
  bn: LANDING_FAQS_BN,
};

/** Produces the flat `faq.q1` / `faq.a1` … entries used by the locale dictionaries. */
export function faqDictionaryEntries(faqs: readonly FaqItem[]): Record<string, string> {
  const entries: Record<string, string> = {};
  faqs.forEach(({ q, a }, index) => {
    entries[`faq.q${index + 1}`] = q;
    entries[`faq.a${index + 1}`] = a;
  });
  return entries;
}
