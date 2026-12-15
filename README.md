# MeetEdu — منصة الاجتماعات الخاصة

منصة لجدولة الاجتماعات الخاصة بين المعلمين والطلاب مع لوحة تحكم وتقويم تفاعلي.

A private meeting scheduling platform for teachers and students with dashboards and an Outlook-style calendar.

---

## المتطلبات / Requirements

| Tool | Version |
|------|---------|
| Node.js | v18 or higher |
| npm | v9 or higher |
| MongoDB Atlas | Free account |

---

## التثبيت / Installation

### 1. استنساخ المشروع / Clone the project

```bash
git clone https://github.com/your-username/meetEdu.git
cd meetEdu
```

### 2. تثبيت الحزم / Install dependencies

```bash
npm install
```

### 3. إعداد المتغيرات البيئية / Setup environment variables

```bash
cp .env.example .env
```

افتح ملف `.env` وعدّل القيم التالية:

Open `.env` and fill in the following:

```env
PORT=3000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/meetEdu?retryWrites=true&w=majority
JWT_SECRET=choose_a_long_random_secret_string
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

#### كيف تحصل على MONGODB_URI / How to get MONGODB_URI

1. اذهب إلى [mongodb.com/atlas](https://www.mongodb.com/atlas) وأنشئ حساباً مجانياً
   Go to [mongodb.com/atlas](https://www.mongodb.com/atlas) and create a free account
2. أنشئ Cluster مجاني (Free Shared M0)
   Create a free cluster (Free Shared M0)
3. من قائمة **Database** → **Connect** → **Connect your application** انسخ الرابط
   From **Database** → **Connect** → **Connect your application**, copy the URI
4. استبدل `<username>` و `<password>` ببيانات المستخدم الذي أنشأته
   Replace `<username>` and `<password>` with your DB user credentials

---

## تشغيل المشروع محلياً / Run Locally

### وضع التطوير / Development mode (auto-restart on changes)

```bash
npm run dev
```

### وضع الإنتاج / Production mode

```bash
npm start
```

افتح المتصفح على / Open your browser at:

```
http://localhost:3000
```

---

## هيكل المشروع / Project Structure

```
meetEdu/
├── server/
│   ├── config/
│   │   └── db.js              # اتصال قاعدة البيانات / DB connection
│   ├── controllers/
│   │   └── authController.js  # منطق تسجيل الدخول / Auth logic
│   ├── middleware/
│   │   └── auth.js            # حماية المسارات / Route protection
│   ├── models/
│   │   ├── User.js            # المستخدم (admin/teacher/student)
│   │   ├── Class.js           # الصف الدراسي
│   │   ├── Subject.js         # المادة الدراسية
│   │   ├── Meeting.js         # الاجتماع
│   │   └── Availability.js    # أوقات توفر المعلم
│   ├── routes/
│   │   └── auth.js            # مسارات المصادقة
│   └── server.js              # نقطة الدخول الرئيسية
├── public/
│   ├── css/                   # ملفات التنسيق
│   ├── js/                    # JavaScript للواجهة
│   ├── pages/                 # صفحات HTML
│   └── fonts/                 # الخطوط
├── .env.example               # نموذج المتغيرات البيئية
├── .gitignore
├── package.json
└── README.md
```

---

## الأدوار / Roles

| الدور / Role | الصلاحيات / Permissions |
|---|---|
| **Admin** | إدارة الصفوف والمواد والمستخدمين / Manage classes, subjects, users |
| **Teacher** | تحديد أوقات التوفر وإدارة الاجتماعات / Set availability, manage meetings |
| **Student** | حجز اجتماعات مع معلمي صفه / Book meetings with class teachers |

---

## API Endpoints

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | تسجيل مستخدم جديد / Register |
| POST | `/api/auth/login` | تسجيل الدخول / Login |
| POST | `/api/auth/logout` | تسجيل الخروج / Logout |
| GET | `/api/auth/me` | بيانات المستخدم الحالي / Current user |

---

## الاستضافة المجانية / Free Hosting

| Service | Purpose | Link |
|---------|---------|------|
| **Render.com** | Backend (Node.js) | [render.com](https://render.com) |
| **MongoDB Atlas** | Database | [mongodb.com/atlas](https://www.mongodb.com/atlas) |

### نشر على Render / Deploy to Render
1. ادفع الكود إلى GitHub / Push code to GitHub
2. اذهب إلى [render.com](https://render.com) وأنشئ **New Web Service**
3. اربطه بـ GitHub repo
4. اضبط المتغيرات البيئية في **Environment Variables**
5. اضبط **Start Command** على: `npm start`

---

## اللغة / Language

الموقع يعمل بالعربية افتراضياً مع دعم اللغة الإنجليزية.
The site defaults to Arabic with English language support.
Toggle is available in the navbar (AR / EN).

---

## المرحلة الحالية / Current Phase

- [x] هيكل المشروع / Project structure
- [x] نماذج قاعدة البيانات / DB models
- [x] المصادقة / Authentication (register, login, logout)
- [x] لوحة تحكم المدير / Admin panel (classes, subjects, users, meetings)
- [x] إعداد ملف المعلم / Teacher setup + availability
- [x] لوحة المعلم / Teacher dashboard + calendar
- [x] إعداد ملف الطالب / Student setup
- [x] حجز الاجتماعات / Meeting booking flow
- [x] لوحة الطالب / Student dashboard + calendar
- [ ] النشر / Deployment
