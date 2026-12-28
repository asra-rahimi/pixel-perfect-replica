import { Link } from "@tanstack/react-router";
import { Logo } from "./logo";

const BRANDS: [string, string][] = [
  ["ikco", "ایران‌خودرو"],
  ["saipa", "سایپا"],
  ["fownix", "فونیکس"],
  ["toyota", "تویوتا"],
  ["hyundai", "هیوندای"],
  ["kia", "کیا"],
];
const link = "text-silver transition-colors hover:text-primary";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t bg-card/60 lg:mt-36">
      <div className="wrap grid gap-12 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:py-20">
        <div>
          <Logo />
          <p className="mt-5 max-w-sm text-sm text-muted-foreground">
            مشخصات، قیمت و مقایسهٔ خودروهای بازار ایران، همراه با منبع هر عدد. وقتی دادهٔ مطمئنی نداریم،
            همان را می‌نویسیم.
          </p>
          <Link
            to="/about"
            hash="contact"
            className="mt-5 inline-block text-sm font-semibold text-primary underline-offset-8 hover:underline"
          >
            پیام به AutoTech
          </Link>
        </div>
        <nav aria-label="دسترسی سریع">
          <h2 className="mb-4 text-sm font-bold">دسترسی سریع</h2>
          <ul className="space-y-2.5 text-sm">
            <li><Link className={link} to="/cars">همهٔ خودروها</Link></li>
            <li><Link className={link} to="/prices">قیمت روز</Link></li>
            <li><Link className={link} to="/compare">مقایسهٔ خودرو</Link></li>
            <li><Link className={link} to="/engines">موتورها و سازگاری</Link></li>
            <li><Link className={link} to="/listings">آگهی‌های خودرو</Link></li>
          </ul>
        </nav>
        <nav aria-label="برندها">
          <h2 className="mb-4 text-sm font-bold">برندها</h2>
          <ul className="space-y-2.5 text-sm">
            {BRANDS.map(([id, name]) => (
              <li key={id}>
                <Link className={link} to="/brands/$id" params={{ id }}>{name}</Link>
              </li>
            ))}
            <li><Link className={link} to="/brands">همهٔ برندها</Link></li>
          </ul>
        </nav>
        <nav aria-label="حساب و راهنما">
          <h2 className="mb-4 text-sm font-bold">برای شما</h2>
          <ul className="space-y-2.5 text-sm">
            <li><Link className={link} to="/garage">گاراژ و یادآورها</Link></li>
            <li><Link className={link} to="/favorites">علاقه‌مندی‌ها</Link></li>
            <li><Link className={link} to="/cart">سبد خرید</Link></li>
            <li><Link className={link} to="/guide">راهنمای خودرو</Link></li>
            <li><Link className={link} to="/about">درباره و منابع</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t">
        <p className="wrap py-6 text-xs text-muted-foreground">
          قیمت‌ها گزارش منابع نام‌برده‌اند و پیشنهاد قطعی معامله نیستند. نشان‌ها و نام‌های تجاری متعلق به
          صاحبان آن‌هاست.
        </p>
      </div>
    </footer>
  );
}
