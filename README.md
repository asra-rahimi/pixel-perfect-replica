# AutoTech — سایت خودرو، قیمت روز و مقایسه

<div dir="rtl">

سایتی فارسی و راست‌چین برای دیدن مشخصات فنی، قیمت روز (با نام منبع) و مقایسهٔ خودروهای داخلی، مونتاژی و وارداتی بازار ایران، همراه با آگهی خرید و فروش.

## امکانات

- فهرست و جزئیات خودروها، برندها و موتورها
- قیمت بازار و کارخانه با تاریخچه و منبع
- مقایسه، علاقه‌مندی‌ها، گاراژ و سبد درخواست خرید
- ثبت آگهی با عکس، حساب کاربری و پنل مدیریت

## فناوری‌ها

| بخش | ابزار |
|---|---|
| فرانت‌اند | React 19، TanStack Start، TypeScript، Tailwind CSS |
| بک‌اند فعلی سایت | Supabase (از طریق Lovable Cloud) |
| بک‌اند Python (در حال توسعه) | Starlette، SQLite، Pydantic، JWT |

## وضعیت بک‌اند Python

- [x] داده‌های خودرو (صفحهٔ اول، فهرست و جزئیات) به سایت وصل است
- [x] API ثبت‌نام و ورود، آگهی، عکس، درخواست خرید، تماس و مدیریت
- [ ] اتصال صفحه‌های مربوط به این APIها

## اجرا روی کامپیوتر

پیش‌نیازها: [Node.js](https://nodejs.org) نسخهٔ ۲۲، [Bun](https://bun.sh) و [Python](https://www.python.org/downloads/) ۳٫۱۰ یا بالاتر. دستورها برای PowerShell ویندوز هستند.

### ۱. دریافت پروژه

</div>

```powershell
git clone https://github.com/asra-rahimi/pixel-perfect-replica.git
cd pixel-perfect-replica
git switch python-backend
```

<div dir="rtl">

### ۲. بک‌اند (ترمینال اول)

</div>

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn app.main:app --port 8001
```

<div dir="rtl">

### ۳. فرانت‌اند (ترمینال دوم، در پوشهٔ اصلی)

</div>

```powershell
$env:PY_API_URL="http://127.0.0.1:8001"
bun.cmd install
bun.cmd run dev
```

<div dir="rtl">

سایت در <http://localhost:8080> باز می‌شود. عکس‌ها از سرور Lovable خوانده می‌شوند و اینترنت لازم دارند.

بدون `SUPABASE_SERVICE_ROLE_KEY`، بخش‌های آگهی، خرید، تماس و مدیریت روی کامپیوتر شخصی کار نمی‌کنند.

## تست

</div>

```powershell
cd backend
.venv\Scripts\python.exe -m pip install pytest
.venv\Scripts\python.exe -m pytest
```

<div dir="rtl">

## ساختار پروژه

</div>

```
├── src/        فرانت‌اند و توابع سمت سرور
├── backend/    بک‌اند Python (جزئیات در backend/README.md)
├── data/       داده‌های اولیهٔ خودروها
├── drizzle/    ساختار دیتابیس Supabase
└── public/     فایل‌های ثابت
```
