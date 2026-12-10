/**
 * Single source of truth for product facts that appear in site copy.
 * Change a value here and it lands everywhere on both sites.
 *
 * Tier names are placeholders pending the beta naming poll (Decision Log, Aug 25 2026:
 * Mark/Signature vs Desk/Studio). Rename here and nowhere else.
 */
export const tiers = {
  basic: {
    name: 'Basic',
    price: 39,               // USD per month, standard rate (founding rates are not shown on sondor.ai)
    summary: 'One voice. The whole method.',
  },
  premium: {
    name: 'Premium',
    price: 59,
    summary: 'Unlimited brands, more Depth, and your existing recordings.',
  },
} as const;

/**
 * Annual billing. Ten months charged for twelve, which is the literal meaning of
 * "2 months free" and the reason the saving is never shown as a percentage
 * (Decision Log, "Referral program compensation", Aug 25 2026; the $390 and $590
 * figures confirmed Sep 22 2026).
 *
 * Derived from the monthly price rather than typed a second time, so the yearly
 * figure cannot drift away from the monthly one it is meant to be ten times.
 */
export const annual = {
  monthsCharged: 10,
  /** Always this phrasing. Never "17%", never any other percentage. */
  label: '2 months free',
} as const;

export const annualPrice = (monthlyPrice: number): number => monthlyPrice * annual.monthsCharged;

/**
 * Depth, the one currency for AI work beyond an ordinary session (Decision Log,
 * "One currency (1 Depth = 1 minute of transcription), weekly Depth 400 basic and
 * 700 premium, Depth packages $15/$25/$45...", Oct 8, 2026; the pricing page must
 * state each plan's weekly Depth and the per-minute transcription rate, and
 * showing the package prices publicly was approved Oct 9, 2026).
 *
 * THE NUMBERS ARE STARTING VALUES. They are expected to move once real usage is
 * measured, so every page renders them from here and a later change is one edit.
 */
export const depth = {
  weeklyBasic: 400,
  weeklyPremium: 700,
  /** Transcription spends Depth at this many per minute of audio. */
  perMinuteTranscription: 1,
  /** Premium only. Each package is full price for everyone, founding members included. */
  packages: [
    { amount: 500, price: 15 },
    { amount: 1000, price: 25 },
    { amount: 2000, price: 45 },
  ],
  /** Purchased Depth lasts this many days from the date of purchase. */
  packageDays: 30,
} as const;

const TRIAL_DAYS = 14;

export const trial = {
  days: TRIAL_DAYS,
  cardRequired: false,
  /** Where "Start your free trial" sends people. Payment and trial start live in the app, never on the website. */
  url: 'https://sondor.app',
  ctaLabel: 'Start your free trial',
  /**
   * The two lines under the trial button on sondor.ai: under the hero and every
   * closing band, and once under both Pricing cards (prompt 217, Logan's approved
   * copy, word for word).
   */
  ctaLines: [
    `${TRIAL_DAYS} days free. No credit card. All you need is a free Notion account.`,
    'Runs in a browser on any computer, Windows or Mac.',
  ],
} as const;

/**
 * The trial link with its ?from= tag (prompt 217). Each trial button on sondor.ai
 * has its own tag, such as site-hero; each phone panel link adds the method, such
 * as site-hero-copy. Website build 3 records the tag on the new account.
 */
export const trialHref = (tag: string): string => `${trial.url}/?from=${tag}`;

/**
 * The URL of one public verification page, shown as proof. While it is empty, the
 * footer's "Check a marked piece" link is not rendered (prompt 217).
 */
export const proof = {
  exampleVerifyUrl: '',
} as const;

/** The Windows installer, answered by functions/download/windows.js on sondor.ai. */
export const download = {
  windowsPath: '/download/windows',
} as const;

/**
 * Social links for @sondorapp in the sondor.ai footer. Only entries switched on
 * (and with a URL) render; with none on, the row does not render at all.
 */
export const social: readonly { name: string; url: string; on: boolean }[] = [
  // LOGAN: fill in the Facebook page URL, then switch it on.
  { name: 'Facebook', url: '', on: false },
  { name: 'Instagram', url: 'https://www.instagram.com/sondorapp', on: false },
  { name: 'TikTok', url: 'https://www.tiktok.com/@sondorapp', on: false },
  { name: 'X', url: 'https://x.com/sondorapp', on: false },
];

export const beta = {
  cap: 100,
  weeks: 4,
  weeksWord: 'four',
  foundingBasic: 29,
  foundingPremium: 39,
} as const;

export const contact = {
  email: 'hello@sondor.ai',
} as const;

export const urls = {
  main: 'https://sondor.ai',
  beta: 'https://beta.sondor.ai',
  app: 'https://sondor.app',
} as const;

export const tagline = 'Your words. Sharpened, never outsourced.';
