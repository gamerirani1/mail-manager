# 📂 Mail Manager | مدیریت و دسته‌بندی جیمیل‌ها

<a name="فارسی"></a>
## 🇮🇷 راهنمای فارسی (Persian Documentation)

**مدیریت جیمیل‌ها** یک برنامه وب پیشرفته برای نگهداری، دسته‌بندی و مدیریت حساب‌های گوگل است. این سیستم امکان ثبت جیمیل‌های اصلی (Master) و زیرمجموعه (Sub)، سازماندهی در تگ‌ها و پوشه‌ها همراه با یادداشت‌های اختصاصی، مدیریت سطل بازیافت، قفل امنیتی و پشتیبان‌گیری خودکار را فراهم می‌کند.

### ✨ قابلیت‌های کلیدی برنامه

#### ۱. مدیریت ساختار درختی و سلسله‌مراتب (Master-Sub Tree Structure)
* **رابط بصری پویا:** نمایش ارتباطات بین ایمیل‌های مستر و ایمیل‌های زیرمجموعه متصل به آن‌ها در قالب ساختار درختی.
* **فیلترینگ پیشرفته چندبعدی:** فیلتر آنی جیمیل‌ها بر اساس نوع اکانت، تگ‌ها (با منطق AND/OR و حذف تگ)، پسوند دامنه‌ها و یادداشت‌ها.
* **انتساب دسته‌جمعی (Bulk Action):** اختصاص یا حذف سریع گروهی از حساب‌ها به تگ‌ها و کپی یا حذف دسته‌جمعی ایمیل‌ها.

#### ۲. امنیت و ورود بیومتریک (Passkeys & WebAuthn)
* **قفل پنل و پشتیبانی از WebAuthn:** امکان قفل کردن برنامه با نام کاربری/رمز عبور و ورود سریع با اثر انگشت، تشخیص چهره (FaceID) یا Windows Hello.
* **تشخیص هوشمند iFrame:** راهنمایی کاربر هنگام اجرا در فریم پیش‌نمایش برای باز کردن در تب جدید جهت پشتیبانی مرورگر از WebAuthn.

#### ۳. یکپارچه‌سازی و پشتیبان‌گیری با تلگرام (Telegram Integration)
* **پشتیبان‌گیری خودکار:** ارسال دوره‌ای و خودکار فایل پشتیبان کامل (JSON) به ربات تلگرام شخصی شما.
* **اعلان‌های ورود:** ارسال هشدارهای ورود موفق و تلاش‌های ناموفق به چت تلگرام در قالب پیام‌های HTML.

#### ۴. رابط کاربری تیره و روشن
* **طراحی واکنش‌گرا و پویا:** پشتیبانی از تم روز و شب با انیمیشن‌های روان `motion/react` و اسکرول‌بارهای سفارشی.
* **کپی سریع داده‌ها:** کپی آنی پسورد، ایمیل بازیابی یا یادداشت‌های تگ با یک کلیک و نمایش اعلان (Toast).

---

### 🛠️ فناوری‌های مورد استفاده (Tech Stack)

* **React 19 & TypeScript**
* **Vite & Express:** سرور یکپارچه با ذخیره‌سازی پایدار سمت سرور (`/api/state`).
* **Tailwind CSS v4**
* **Motion (`motion/react`):** انیمیشن‌های روان برای مودال‌ها، کارت‌ها و تغییر وضعیت‌ها.
* **Lucide React:** آیکون‌های وکتور.

---

### 🚀 نحوه راه‌اندازی و اجرا

1. نصب کتابخانه‌ها:
   ```bash
   npm install
   ```
2. اجرای برنامه در حالت توسعه:
   ```bash
   npm run dev
   ```
3. مراجعه به آدرس `http://localhost:3000`.

---

<a name="english"></a>
## 🇬🇧 English Documentation

**Mail Manager** is a full-stack web application designed to organize, categorize, and manage primary (Master) and subsidiary (Sub) Google accounts with folder tags, custom per-tag notes, trash recovery, biometric passkey lock, and automated Telegram backups.

### ✨ Key Features

#### 1. Hierarchical Master-Sub Relationship Tree
* **Dynamic Tree View:** Visually maps parent master accounts to their subsidiary sub-accounts.
* **Advanced Multi-Dimensional Filters:** Filter accounts in real-time by account type, tags (OR/AND + exclusion), email domains, and tag notes.
* **Bulk Tag Management:** Quickly assign/unassign tags across multiple accounts and perform bulk copy/delete actions.

#### 2. Biometric Passkey Security (WebAuthn)
* **Fingerprint & FaceID Unlock:** Lock the dashboard with credentials plus TouchID, FaceID, or Windows Hello.
* **iFrame Detection:** Guides users to open a standalone tab when running inside an embedded preview frame.

#### 3. Telegram Alerts & Auto-Backups
* **JSON Database Dispatches:** Periodically sends JSON backups directly to your Telegram bot/chat.
* **Login Alerts:** Sends formatted HTML notifications on successful and failed unlock attempts.

### 🛠️ Tech Stack

* **React 19 & TypeScript**
* **Vite & Express** with server-side JSON persistence (`/api/state`)
* **Tailwind CSS v4**
* **Motion (`motion/react`)**
* **Lucide React**

### 🚀 Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000`.

---

### 📄 License

MIT License.
