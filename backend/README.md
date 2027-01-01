# بک‌اند Python سایت AutoTech

Starlette (پایهٔ FastAPI) + SQLite. ترمینال اول (بک‌اند):

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

ترمینال دوم (فرانت، در پوشهٔ اصلی پروژه):

```powershell
$env:PY_API_URL="http://127.0.0.1:8000"
bun.cmd run dev
```

## وضعیت اتصال

- وصل شده: داده‌های خودروها (صفحهٔ اول، فهرست و جزئیات خودرو).
- آماده در API ولی هنوز وصل نشده به صفحه‌ها: ثبت‌نام و ورود، آگهی و عکس، درخواست خرید، تماس، پنل مدیریت.

مدیر کردن یک حساب (بعد از ثبت‌نام):

```powershell
.venv\Scripts\python.exe -m app.make_admin you@example.com
```

دیتابیس در `backend/var/` ساخته می‌شود و در گیت نمی‌رود. برای خواندن دوبارهٔ `data/seed.json` آن پوشه را پاک کنید (حساب‌ها و آگهی‌ها هم پاک می‌شوند).
