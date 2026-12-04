import { LANDING_FAQS, faqDictionaryEntries } from "@shared/landing-content";

const en = {
  // Nav
  "nav.skipToContent": "Skip to content",
  "nav.homeAria": "MealTrack home",
  "nav.features": "Features",
  "nav.howItWorks": "How it works",
  "nav.cycle": "One cycle",
  "nav.faq": "FAQ",
  "nav.signIn": "Sign in",
  "nav.createMess": "Create a mess",
  "nav.createMessShort": "Get started",
  "nav.productAria": "Product",
  "nav.accountAria": "Account",
  "nav.sectionsAria": "Page sections",
  "nav.switchLang": "Change language",
  "nav.switchDark": "Switch to dark mode",
  "nav.switchLight": "Switch to light mode",
  "nav.theme": "Switch theme",

  // Hero
  "hero.eyebrow": "For messes, hostels and shared flats",
  "hero.titleA": "Meal tracking and mess management,",
  "hero.titleB": "settled to the taka.",
  "hero.lede":
    "Track daily meals, deposits, bazar costs and the meal rate in one shared ledger. Close the month with every balance already worked out.",
  "hero.primary": "Create a mess — free",
  "hero.secondary": "See how it works",
  "hero.trust": "Free to start · No card · Works offline",
  "hero.sampleMess": "Rahman Villa",
  "hero.sampleCycle": "December 2026",
  "hero.cycleLabel": "Cycle 12",
  "hero.status": "Open cycle",
  "hero.mealRate": "Meal rate",
  "hero.totalMeals": "Total meals",
  "hero.deposits": "Deposits",
  "hero.fundShort": "Fund short",
  "hero.week": "This week",
  "hero.weekHint": "Meals logged",
  "hero.member1": "Rahim",
  "hero.member2": "Karim",
  "hero.member3": "Nabil",
  "hero.member4": "Sajid",
  "hero.getsBack": "Gets back",
  "hero.paysIn": "Pays in",
  "hero.sampleNote": "Sample cycle · illustrative figures",
  "hero.chipUpdate": "Updates as you log",
  "hero.chipHalf": "Half meals count",

  // Capability strip
  "strip.aria": "What MealTrack supports",
  "strip.offline": "Works offline",
  "strip.offlineBody": "Log meals on a weak connection; changes sync when you return.",
  "strip.push": "Push reminders",
  "strip.pushBody": "A gentle nudge when meals or deposits still need logging.",
  "strip.share": "Read-only share links",
  "strip.shareBody": "Share balances without giving edit access.",
  "strip.roles": "Role-based access",
  "strip.rolesBody": "Managers run the cycle. Members see their own numbers.",
  "strip.half": "Half-meal support",
  "strip.halfBody": "Count a half meal when someone misses one sitting.",

  // Product showcase
  "show.kicker": "Inside the app",
  "show.title": "Every moving part of the cycle, in one place.",
  "show.body":
    "Meals, deposits, bazar costs and utilities feed the same ledger. You always know what the month looks like.",
  "show.mealTitle": "Daily meals, without the daily nag.",
  "show.mealBody":
    "Tap through a week of breakfast, lunch and dinner. Half meals count. The ledger updates as you go.",
  "show.weekLabel": "This week",
  "show.weekMembers": "4 members",
  "show.breakfast": "Breakfast",
  "show.lunch": "Lunch",
  "show.dinner": "Dinner",
  "show.halfLegend": "Half meals are counted, not rounded away.",
  "show.depositsTitle": "Deposits that settle themselves.",
  "show.depositsBody":
    "Record a top-up once. Every member's running balance recalculates immediately.",
  "show.today": "Today",
  "show.yesterday": "Yesterday",
  "show.earlier": "10 Dec",
  "show.runningBalance": "Running balance",
  "show.bazarTitle": "Bazar costs, split fairly.",
  "show.bazarBody":
    "Log a grocery run or a utility bill. Meal costs follow the meals; fixed costs are prorated by days.",
  "show.bazarPhotoAlt":
    "A shared Bangladeshi meal of rice, dal, curries and flatbread on a wooden table.",
  "show.bazarChip": "Friday bazar · ৳3,850",
  "show.rateTitle": "A meal rate you can explain in one line.",
  "show.rateBody":
    "Meal expenses ÷ total meals. No hidden formulas, no spreadsheet archaeology.",
  "show.perMeal": "per meal",
  "show.mealCosts": "Meal costs",
  "show.totalMeals": "Total meals",
  "show.mealRateLabel": "Meal rate",
  "show.costMix": "Cost mix",
  "show.utilities": "Utilities",
  "show.settleTitle": "Month-end settlement, ready to share.",
  "show.settleBody":
    "Close the cycle and see who pays in and who gets a refund — down to the taka.",
  "show.member": "Member",
  "show.balance": "Balance",
  "show.reportsTitle": "Reports, exports and read-only links.",
  "show.reportsBody":
    "Share a statement as PDF, Excel, PNG or CSV. Give guests a read-only view when they need it.",
  "show.linkValue": "mealtrack.live/shared/8K2M4P",
  "show.readOnly": "Read-only",
  "show.noEdit": "No edit access",
  "show.historyTitle": "Archived cycles",
  "show.historyCycle1": "Cycle 11",
  "show.historyCycle2": "Cycle 10",
  "show.historyClosed": "Closed",

  // How it works
  "how.kicker": "How it works",
  "how.title": "From first meal to settled month.",
  "how.body": "Set up once. Then log what happens.",
  "how.step1Title": "Create your mess",
  "how.step1Body":
    "Sign up free, name the mess, and set the cycle. You become the manager.",
  "how.step2Title": "Invite your members",
  "how.step2Body":
    "Send one invite link in chat or by SMS. They open it, sign up, and join the mess.",
  "how.step3Title": "Log meals and costs",
  "how.step3Body":
    "Members mark their own meals. The manager records deposits, bazar runs and bills. The ledger stays current.",
  "how.footnote": "Members join free. The manager's account is free too.",
  "how.membersLabel": "4 members",
  "how.inviteBadge": "Invite",
  "how.inviteLinkLabel": "Invite link",
  "how.inviteLinkValue": "mealtrack.live/invite/rahim-villa",
  "how.readOnly": "Read-only",
  "how.joined": "3 joined",
  "how.inviteNote":
    "Anyone with the link can create an account and join. Members join free.",
  "how.sampleNote": "Illustrative invite",

  // Roles
  "roles.kicker": "Who it's for",
  "roles.title": "Two views. One set of numbers.",
  "roles.body":
    "The manager keeps the ledger clean. The member sees exactly where their money went.",
  "roles.managerEyebrow": "For the manager",
  "roles.managerTitle": "Run the month without chasing the math.",
  "roles.managerBody":
    "Open the cycle, keep the ledger tidy, and close with a settlement you can defend.",
  "roles.m1": "Track meals, deposits, bazar costs and utilities in one ledger.",
  "roles.m2": "See every member's balance before you close the cycle.",
  "roles.m3": "Export a PDF or Excel statement for the house meeting.",
  "roles.m4": "Control the read-only share link.",
  "roles.managerVisualLabel": "Cycle control",
  "roles.managerVisualValue": "Day 18 of 30",
  "roles.managerVisualSub": "4 members · 300 meals logged",
  "roles.managerCta": "Create a mess — free",
  "roles.memberEyebrow": "For the member",
  "roles.memberTitle": "See your numbers without asking.",
  "roles.memberBody":
    "No more chasing the manager for a total. Your meals, deposits and balance are always visible.",
  "roles.p1": "Join with the manager's invite link.",
  "roles.p2": "Mark your own meals, including half meals.",
  "roles.p3": "See your deposit, meal cost and utility share.",
  "roles.p4": "Know what you'll pay in or get back before the cycle closes.",
  "roles.memberVisualLabel": "Your balance",
  "roles.memberVisualSub": "Refund at cycle close",
  "roles.memberVisualMeta": "Your deposit",
  "roles.memberVisualNote": "Sample member · illustrative",
  "roles.memberCta": "Sign in to your mess",

  // One cycle, end to end
  "cycle.kicker": "One cycle, end to end",
  "cycle.title": "The math is the product.",
  "cycle.body":
    "A real mess cycle, shown step by step. Every figure follows the same rules MealTrack uses when you close the month.",
  "cycle.step1Title": "Open the cycle",
  "cycle.step1Body":
    "Set the start date, members and utility split. The ledger begins empty and shared.",
  "cycle.step2Title": "Log meals and costs",
  "cycle.step2Body":
    "Members mark meals. Bazar runs and utility bills go in as they happen.",
  "cycle.step3Title": "Close the cycle",
  "cycle.step3Body":
    "MealTrack calculates the meal rate and each member's share. Nothing is rounded until the end.",
  "cycle.step4Title": "Settle balances",
  "cycle.step4Body":
    "See who pays in and who gets a refund. Lock the cycle into read-only History.",
  "cycle.mathNote":
    "Meal costs follow meals eaten. Fixed costs are split equally or prorated by days in the mess, according to the mess setting.",
  "cycle.sheetTitle": "Rahman Villa · November 2026",
  "cycle.sheetSub": "4 members · 30 days · cycle closed",
  "cycle.closed": "Closed",
  "cycle.mealExpenses": "Meal expenses",
  "cycle.totalMeals": "Total meals",
  "cycle.mealRate": "Meal rate",
  "cycle.formulaMeal": "৳18,900 meal costs ÷ 300 meals = ৳63.00 per meal",
  "cycle.formulaUtility":
    "Utilities: ৳13,500 ÷ 4 members = ৳3,375 each (prorated if needed)",
  "cycle.member": "Member",
  "cycle.meals": "Meals",
  "cycle.cost": "Cost",
  "cycle.deposit": "Deposit",
  "cycle.balance": "Balance",
  "cycle.getsBack": "Gets back",
  "cycle.paysIn": "Pays in",
  "cycle.mealsLower": "meals",
  "cycle.costLower": "cost",
  "cycle.depositLower": "deposit",
  "cycle.fundShortLabel": "Fund shortfall",
  "cycle.fundShortValue": "৳900 to collect",
  "cycle.sampleNote": "Sample cycle · illustrative figures",

  // Trust and privacy
  "trust.kicker": "Privacy and resilience",
  "trust.title": "Private by default. Yours to export.",
  "trust.body":
    "MealTrack is a shared ledger, not a public scoreboard. Access follows roles, and sharing is something the manager chooses.",
  "trust.footnote":
    "Role-based access and read-only share links. Your mess data is not published.",
  "trust.membersTitle": "Members only",
  "trust.membersBody": "Your mess data is visible to its members, not the public.",
  "trust.shareTitle": "Read-only sharing",
  "trust.shareBody":
    "The manager can enable a Meal Code view for balances, and turn it off at any time.",
  "trust.exportTitle": "Export when you need it",
  "trust.exportBody":
    "Download statements as PDF, Excel, PNG or CSV. Your history stays yours.",
  "trust.offlineTitle": "Works on weak connections",
  "trust.offlineBody":
    "Log meals offline; queued changes sync when the connection returns.",

  // FAQ — Q&A comes from the shared source so it matches the JSON-LD exactly
  "faq.kicker": "FAQ",
  "faq.title": "Straight answers.",
  "faq.body": "The details that matter before you move your mess off paper.",
  "faq.note":
    "Still unsure? Sign in and ask your manager, or try a free mess of your own.",
  ...faqDictionaryEntries(LANDING_FAQS),

  // Final CTA
  "cta.kicker": "Start here",
  "cta.title": "Close your next cycle without the group-chat math.",
  "cta.sub":
    "Create your mess in a few minutes. It is free to start, private to your household, and settled to the taka.",
  "cta.button": "Create a mess — free",
  "cta.signIn": "Sign in",
  "cta.micro": "Free to start · No card · Members join free",

  // Footer
  "footer.brandLine":
    "The shared meal, deposit and settlement ledger for messes and shared households in Bangladesh.",
  "footer.reassurance": "Works offline · Free to start · Priced in BDT",
  "footer.product": "Product",
  "footer.account": "Account",
  "footer.features": "Features",
  "footer.oneCycle": "One cycle",
  "footer.howItWorks": "How it works",
  "footer.faq": "FAQ",
  "footer.createMess": "Create a mess",
  "footer.signIn": "Sign in",
  "footer.language": "Language",
  "footer.english": "English",
  "footer.bengali": "বাংলা",
  "footer.rights": "All rights reserved.",
  "footer.madeFor": "Made for shared kitchens in Bangladesh.",

  // Auth — left column
  "auth.trustedBy": "Trusted by hostels, messes & flatmates",
  "auth.headlineA": "Meal management,",
  "auth.headlineB": "made simple.",
  "auth.lede":
    "Track meals, split expenses, and settle balances — all in one secure shared workspace built for your mess.",
  "auth.card1Title": "Daily Meal Tracking",
  "auth.card1Desc":
    "Log breakfast, lunch & dinner per member. Auto-calculates your individual meal rate.",
  "auth.card2Title": "Transparent Shared Ledger",
  "auth.card2Desc":
    "Track deposits, grocery and utility bills in real time — everyone sees the same numbers.",
  "auth.card3Title": "Zero-Friction Settlement",
  "auth.card3Desc":
    "Close a cycle and instantly see who owes what. Archive finalized cycles in History.",
  "auth.compactLede":
    "Track meals, split expenses, and settle balances — all in one shared workspace.",

  // Auth — card chrome
  "auth.titleLogin": "Welcome back",
  "auth.titleSignup": "Create your account",
  "auth.titleForgot": "Reset your password",
  "auth.titleReset": "Choose a new password",
  "auth.modeSignIn": "Sign in",
  "auth.modeCreate": "Create account",
  "auth.backToSignIn": "Back to sign in",
  "auth.google": "Continue with Google",
  "auth.googleRedirecting": "Redirecting…",
  "auth.orUseEmail": "or use email",
  "auth.emailLabel": "Email",
  "auth.nameLabel": "Name",
  "auth.namePlaceholder": "Enter your full name",
  "auth.passwordLabel": "Password",
  "auth.newPasswordLabel": "New Password",
  "auth.passwordPlaceholder": "Enter your password",
  "auth.newPasswordPlaceholder": "Enter a new password",
  "auth.confirmPasswordPlaceholder": "Re-enter your password",
  "auth.confirmPasswordLabel": "Confirm Password",
  "auth.forgotPassword": "Forgot password?",
  "auth.hidePassword": "Hide password",
  "auth.showPassword": "Show password",

  // Auth — hints
  "auth.hintLogin": "Sign in with your email and password.",
  "auth.hintSignup": "Create your account with email and password.",
  "auth.hintForgot":
    "Enter your email address and we'll send you a password reset link.",
  "auth.hintReset":
    "Choose a strong new password, then use it the next time you sign in.",

  // Auth — submit buttons
  "auth.submitLogin": "Sign in with Email",
  "auth.submitSignup": "Create Account",
  "auth.submitForgot": "Send Reset Link",
  "auth.submitReset": "Update Password",
  "auth.processing": "Processing…",

  // Auth — resend
  "auth.resendButton": "Resend confirmation email",
  "auth.resending": "Sending confirmation…",

  // Auth — messages
  "auth.msgResetSent":
    "Password reset email sent. Check your inbox for the reset link.",
  "auth.msgPasswordUpdated":
    "Password updated. You can now log in with your new password.",
  "auth.msgAlreadyRegistered":
    "This email is already registered. Try logging in instead.",
  "auth.msgSignupConfirmSent":
    "Account created. Check your email to confirm your account.",
  "auth.msgSignedIn": "Account created. You are now signed in.",
  "auth.msgResendSent":
    "If this account needs confirmation, a new email has been sent.",
  "auth.recoveryMessage": "Set a new password for your account.",

  // Auth — validation
  "auth.vNameMissing": "Enter your name.",
  "auth.vEmailInvalid": "Enter a valid email address.",
  "auth.vPasswordShort": "Password must be at least 6 characters.",
  "auth.vPasswordsMismatch": "Passwords do not match.",

  // Auth — password strength
  "auth.strengthLabel": "Strength:",
  "auth.strengthWeak": "Weak",
  "auth.strengthGood": "Good",
  "auth.strengthStrong": "Strong",
  "auth.sixPlusChars": "✓ 6+ characters",
  "auth.atLeastSix": "At least 6 characters",

  // Auth — errors
  "auth.errEmailNotConfirmed":
    "Please confirm your email before signing in. You can request another confirmation email below.",
  "auth.errInvalidCredentials": "The email or password is incorrect.",
  "auth.errCreateFailed": "This account could not be verified. Check your email or try signing in.",
  "auth.errAlreadyExists": "This email is already registered. Try logging in instead.",
  "auth.errWeakPassword":
    "Choose a stronger password that meets the account password requirements.",
  "auth.errSignupDisabled":
    "New account registration is currently disabled. Contact the manager for access.",
  "auth.errRateLimit":
    "A reset email was requested recently. Please wait a little and try again.",
  "auth.errNetwork": "We could not reach the authentication service. Check your connection and try again.",
  "auth.errInvalidGrant":
    "The reset link is invalid or has expired. Request a new one.",
  "auth.errRedirect": "This app URL is not allowed in Supabase Auth redirect settings. Add it there or try again from the deployed app.",
  "auth.errGeneric": "Something went wrong. Please try again.",
} as const;

export default en;
