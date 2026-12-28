import type { Origin, VerificationStatus } from "./catalog-types";

export const ORIGINS: Record<Origin, string> = {
  iranian: "تولید داخل",
  assembled: "مونتاژی",
  imported: "وارداتی",
};
export const FUELS: Record<string, string> = {
  petrol: "بنزینی",
  cng: "دوگانه‌سوز",
  diesel: "دیزلی",
  hybrid: "هیبریدی",
  phev: "پلاگین‌هیبرید",
  electric: "برقی",
};
export const TRANSMISSIONS: Record<string, string> = { automatic: "اتوماتیک", manual: "دنده‌ای" };
export const BODIES: Record<string, string> = {
  sedan: "سدان",
  hatchback: "هاچ‌بک",
  crossover: "کراس‌اوور",
  suv: "شاسی‌بلند",
  coupe: "کوپه",
  pickup: "وانت و پیکاپ",
  mpv: "خانوادگی هفت‌نفره",
};
export const DRIVES: Record<string, string> = {
  fwd: "محرک جلو",
  rwd: "محرک عقب",
  awd: "چهارچرخ محرک دائم",
  "4wd": "دو دیفرانسیل",
};
export const ASPIRATIONS: Record<string, string> = {
  natural: "تنفس طبیعی",
  turbo: "توربوشارژ",
  electric: "موتور برقی",
};
export const CONDITIONS: Record<string, string> = {
  new: "صفر کیلومتر",
  like_new: "در حد صفر",
  used: "کارکرده",
  needs_repair: "نیازمند تعمیر",
};
export const CITIES = [
  "تهران",
  "کرج",
  "اصفهان",
  "شیراز",
  "مشهد",
  "تبریز",
  "رشت",
  "اهواز",
  "قم",
  "کرمان",
  "یزد",
  "ارومیه",
  "کرمانشاه",
  "همدان",
  "ساری",
  "بندرعباس",
];

export const VERIFICATION: Record<
  VerificationStatus,
  { label: string; hint: string; tone: "good" | "mid" | "low" }
> = {
  verified: { label: "تأییدشده", hint: "با سند رسمی سازنده تطبیق داده شده است.", tone: "good" },
  partially_verified: {
    label: "تأیید نسبی",
    hint: "بخشی از مشخصات با منبع زیر تطبیق دارد؛ سند رسمی سازنده هنوز بررسی نشده است.",
    tone: "mid",
  },
  conflicting: {
    label: "اختلاف منابع",
    hint: "منابع عددهای متفاوتی اعلام کرده‌اند.",
    tone: "low",
  },
  pending_review: {
    label: "در انتظار بررسی",
    hint: "منبع مشخص است اما عددهای فنی هنوز تأیید نشده‌اند.",
    tone: "low",
  },
  manual_entry_required: {
    label: "نیازمند ورود اطلاعات",
    hint: "برای مشخصات این تیپ هنوز منبع معتبری ثبت نشده است.",
    tone: "low",
  },
};
export const LISTING_STATUS = {
  pending: "در انتظار بررسی",
  active: "منتشرشده",
  rejected: "ردشده",
} as const;
