import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHead } from "@/components/page-head";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/guide")({
  head: () => pageHead("راهنمای خودرو", "راهنمای خواندن قیمت بازار و کارخانه، سال شمسی و میلادی، کد موتور و خرید خودروی کارکرده."),
  component: Guide,
});

const link = "text-primary underline underline-offset-4";
function Guide() {
  return (
    <>
      <PageHead title="راهنمای خودرو" lead="چند نکته که عددهای این سایت را درست بخوانید و پیش از خرید چیزی از قلم نیفتد." />
      <div className="wrap grid gap-12 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-20">
        <nav aria-label="فهرست راهنما" className="lg:sticky lg:top-28 lg:self-start">
          <ul className="space-y-3 text-sm">
            {[["price", "قیمت بازار و کارخانه"], ["year", "شمسی یا میلادی؟"], ["engine", "کد موتور به چه کار می‌آید"], ["used", "خرید خودروی کارکرده"], ["status", "وضعیت تأیید اطلاعات"]].map(([id, t]) => (
              <li key={id}><a href={`#${id}`} className="text-silver hover:text-primary">{t}</a></li>
            ))}
          </ul>
        </nav>
        <div className="max-w-2xl space-y-16 text-lg leading-loose text-silver [&_h2]:mb-4 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-foreground lg:[&_h2]:text-3xl">
          <section id="price">
            <h2>قیمت بازار و کارخانه</h2>
            <p>قیمت کارخانه نرخی است که خودروساز در طرح فروش اعلام می‌کند و معمولاً به قرعه‌کشی، نوبت یا شرایط ثبت‌نام وابسته است. قیمت بازار چیزی است که همان خودرو بدون نوبت معامله می‌شود.</p>
            <p className="mt-4">در <Link to="/prices" className={link}>جدول قیمت روز</Link> کنار هر عدد تاریخ و نام منبع را می‌بینید. منابع مختلف در یک روز ممکن است عددهای کمی متفاوت بدهند؛ پیش از معامله همیشه دوباره استعلام بگیرید.</p>
          </section>
          <section id="year">
            <h2>شمسی یا میلادی؟</h2>
            <p>خودروهای تولید یا مونتاژ ایران با سال شمسی ثبت شده‌اند و خودروهای وارداتی با سال میلادی، همان‌طور که در سندشان نوشته می‌شود. در فیلتر سال هر دو را می‌توانید بنویسید؛ ما فقط برای جست‌وجو معادل می‌گیریم و سال ثبت‌شده را تغییر نمی‌دهیم.</p>
            <p className="mt-4">سال تولید، سال مدل و سال ورود به کشور سه چیز جدا هستند. خودروی وارداتی ممکن است یک سال پس از تولید وارد شده باشد.</p>
          </section>
          <section id="engine">
            <h2>کد موتور به چه کار می‌آید</h2>
            <p>نام تیپ عوض می‌شود اما کد موتور می‌گوید زیر کاپوت دقیقاً چیست. دو خودرو با ظاهر متفاوت می‌توانند موتور یکسان داشته باشند و برعکس. از <Link to="/engines" className={link}>صفحهٔ موتورها</Link> ببینید هر کد روی کدام خودروها ثبت شده است.</p>
          </section>
          <section id="used">
            <h2>خرید خودروی کارکرده</h2>
            <ul className="list-disc space-y-3 ps-6">
              <li>اصالت شمارهٔ شاسی و موتور را با سند و کارت خودرو تطبیق دهید.</li>
              <li>خلافی، بدهی عوارض و ممنوعیت‌های قانونی را پیش از پرداخت استعلام کنید.</li>
              <li>رنگ، ستون‌ها، شاسی، موتور و گیربکس را به کارشناس بی‌طرف نشان دهید.</li>
              <li>خودرو را سرد روشن کنید و در مسیر آزاد و شهری برانید.</li>
              <li>تا انتقال سند، کل مبلغ را پرداخت نکنید.</li>
            </ul>
            <p className="mt-4">پس از خرید، برای بیمه و سرویس‌ها در <Link to="/garage" className={link}>گاراژ</Link> یادآور بگذارید.</p>
          </section>
          <section id="status">
            <h2>وضعیت تأیید اطلاعات</h2>
            <p>«تأییدشده» یعنی با سند رسمی سازنده تطبیق داده شده است. «تأیید نسبی» یعنی منبع مشخصی عددها را پشتیبانی می‌کند اما سند رسمی هنوز بررسی نشده. «ثبت نشده» یعنی منبع مطمئنی پیدا نکرده‌ایم و به‌جای حدس، جای خالی گذاشته‌ایم.</p>
          </section>
        </div>
      </div>
    </>
  );
}
