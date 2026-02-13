# 📚 FEYDAP Dashboard - دليل المطور

## 🏗️ بنية المشروع

```
feydap-dashboard/
├── app/                      # Next.js App Router
│   ├── dashboard/           # صفحات Dashboard
│   │   ├── page.tsx        # الصفحة الرئيسية
│   │   ├── loads/          # صفحة الحمولات
│   │   └── operations/     # صفحة العمليات
│   ├── login/              # صفحة تسجيل الدخول
│   └── layout.tsx          # التخطيط الرئيسي
├── components/              # المكونات القابلة لإعادة الاستخدام
│   ├── ui/                 # مكونات Shadcn UI
│   ├── error-boundary.tsx  # معالجة الأخطاء
│   ├── search-bar.tsx      # شريط البحث
│   ├── export-excel-dialog.tsx  # تصدير Excel
│   └── register-load-dialog.tsx # تسجيل حمولة
├── lib/                     # المكتبات والأدوات
│   ├── supabase.ts         # عميل Supabase
│   ├── notifications.ts    # نظام الإشعارات
│   ├── audit-log.ts        # سجل التدقيق
│   ├── rate-limiter.ts     # تحديد المعدل
│   └── translations.ts     # الترجمات
├── contexts/                # React Contexts
│   └── language-context.tsx # سياق اللغة
└── public/                  # الملفات الثابتة
    └── manifest.json       # PWA Manifest

```

---

## 🔧 المكونات الرئيسية

### DashboardPage
**الملف**: `app/dashboard/page.tsx`
**الوصف**: الصفحة الرئيسية للوحة التحكم مع جميع الإحصائيات والرسوم البيانية.

**الميزات**:
- ✅ Real-time updates
- ✅ تحليلات متقدمة
- ✅ رسوم بيانية تفاعلية
- ✅ بحث وفلترة
- ✅ Animations

**الاستخدام**:
```tsx
import DashboardPage from '@/app/dashboard/page'

// يتم استدعاؤها تلقائياً عند /dashboard
```

**الحالات (States)**:
- `loading`: حالة التحميل
- `stats`: الإحصائيات الرئيسية
- `recentLoads`: آخر الحمولات
- `trendData`: بيانات الرسم البياني

---

### RegisterLoadDialog
**الملف**: `components/register-load-dialog.tsx`
**الوصف**: نافذة حوارية لتسجيل حمولة جديدة.

**Props**:
```typescript
interface RegisterLoadDialogProps {
  onSave?: (load: any) => void
  initialData?: any
  trigger?: React.ReactNode
}
```

**مثال**:
```tsx
<RegisterLoadDialog 
  onSave={(load) => console.log('New load:', load)}
/>
```

---

### ExportExcelDialog
**الملف**: `components/export-excel-dialog.tsx`
**الوصف**: تصدير البيانات إلى Excel.

**الميزات**:
- اختيار الفترة (يوم/أسبوع/شهر/الكل)
- أسماء أعمدة بالعربية
- تنسيق تلقائي

**مثال**:
```tsx
<ExportExcelDialog />
```

---

### SearchBar
**الملف**: `components/search-bar.tsx`
**الوصف**: شريط بحث قابل لإعادة الاستخدام.

**Props**:
```typescript
interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}
```

**مثال**:
```tsx
<SearchBar 
  value={searchQuery}
  onChange={setSearchQuery}
  placeholder="ابحث..."
/>
```

---

## 🔌 الأنظمة الأساسية

### نظام الإشعارات
**الملف**: `lib/notifications.ts`

**الاستخدام**:
```typescript
import { notifications } from '@/lib/notifications'

// إشعار نجاح
notifications.success('تم الحفظ بنجاح')

// إشعار خطأ
notifications.error('حدث خطأ')

// إشعار تحذير
notifications.warning('تحذير!')

// إشعارات مخصصة
notifications.lowProductivity(25) // انخفاض 25%
notifications.newLoad('A-123') // حمولة جديدة
notifications.dataExported('Excel')
```

---

### سجل التدقيق (Audit Log)
**الملف**: `lib/audit-log.ts`

**الاستخدام**:
```typescript
import { auditLog } from '@/lib/audit-log'

// تسجيل إنشاء حمولة
await auditLog.logCreateLoad('load-123', loadData, userId)

// تسجيل تحديث
await auditLog.logUpdateLoad('load-123', changes, userId)

// تسجيل حذف
await auditLog.logDeleteLoad('load-123', loadData, userId)

// تسجيل تصدير
await auditLog.logExport('Excel', 'today', 50, userId)

// جلب السجلات
const logs = await auditLog.getRecentLogs(50)
```

**إعداد قاعدة البيانات**:
```sql
CREATE TABLE audit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  user_id TEXT,
  user_email TEXT,
  ip_address TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW()
);
```

---

### Real-time Updates
**الملف**: `app/dashboard/page.tsx`

**الآلية**:
```typescript
useEffect(() => {
  const channel = supabase
    .channel('loads-changes')
    .on('postgres_changes', 
      { event: 'INSERT', schema: 'public', table: 'loads' }, 
      (payload) => {
        notifications.newLoad(payload.new.truck)
        fetchDashboardData()
      }
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}, [])
```

---

## 🎨 التصميم والأنماط

### نظام الألوان
```typescript
const typeColors = {
  "Sand": "hsl(var(--chart-1))",
  "رمل": "hsl(var(--chart-1))",
  "0/4": "hsl(var(--chart-2))",
  "0/8": "hsl(var(--chart-3))",
}
```

### Animations
```typescript
import { motion } from 'framer-motion'

<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.2 }}
>
  {/* Content */}
</motion.div>
```

---

## 🌐 تعدد اللغات

### استخدام الترجمات
```typescript
import { useLanguage } from '@/contexts/language-context'

function MyComponent() {
  const { t, language, setLanguage } = useLanguage()
  
  return (
    <div>
      <h1>{t("appTitle")}</h1>
      <button onClick={() => setLanguage('ar')}>العربية</button>
    </div>
  )
}
```

### إضافة ترجمة جديدة
**الملف**: `lib/translations.ts`
```typescript
export const translations = {
  ar: {
    myNewKey: "النص بالعربية"
  },
  en: {
    myNewKey: "Text in English"
  },
  fr: {
    myNewKey: "Texte en français"
  }
}
```

---

## 📊 قاعدة البيانات (Supabase)

### الجداول الرئيسية

#### loads
```sql
CREATE TABLE loads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  truck TEXT NOT NULL,
  driver TEXT NOT NULL,
  type TEXT NOT NULL,
  volume NUMERIC NOT NULL,
  date DATE NOT NULL,
  time TIME NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### audit_logs (اختياري)
```sql
CREATE TABLE audit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  details JSONB,
  user_id TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 🚀 PWA (Progressive Web App)

### التثبيت
التطبيق الآن قابل للتثبيت على الأجهزة المحمولة!

### الميزات
- ✅ يعمل Offline (مع التخزين المؤقت)
- ✅ قابل للتثبيت على الشاشة الرئيسية
- ✅ أيقونات مخصصة
- ✅ دعم RTL

### الإعدادات
**الملف**: `public/manifest.json`
```json
{
  "name": "FEYDAP Dashboard",
  "short_name": "FEYDAP",
  "start_url": "/dashboard",
  "display": "standalone",
  "dir": "rtl",
  "lang": "ar"
}
```

---

## 🧪 الاختبارات (Testing)

### إعداد Jest
```bash
npm install --save-dev jest @testing-library/react @testing-library/jest-dom
```

### مثال اختبار
```typescript
import { render, screen } from '@testing-library/react'
import DashboardPage from '@/app/dashboard/page'

describe('DashboardPage', () => {
  it('should render stats cards', () => {
    render(<DashboardPage />)
    expect(screen.getByText('Total Loads')).toBeInTheDocument()
  })
})
```

---

## 🔒 الأمان

### Row Level Security (RLS)
**في Supabase**:
```sql
ALTER TABLE loads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own loads"
ON loads FOR SELECT
USING (auth.uid() = user_id);
```

### Rate Limiting
**الملف**: `lib/rate-limiter.ts`
- 60 طلب في الدقيقة لكل IP
- يمكن تخصيصه حسب الحاجة

---

## 📦 البناء والنشر

### Development
```bash
npm run dev
```

### Production Build
```bash
npm run build
npm start
```

### Environment Variables
```env
NEXT_PUBLIC_SUPABASE_URL=your-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key
```

---

## 🐛 معالجة الأخطاء

### Error Boundary
**الملف**: `components/error-boundary.tsx`

**الاستخدام**:
```tsx
import { ErrorBoundary } from '@/components/error-boundary'

<ErrorBoundary>
  <YourComponent />
</ErrorBoundary>
```

---

## 📈 مراقبة الأداء

### Performance Monitoring
```typescript
useEffect(() => {
  const start = performance.now()
  fetchData().then(() => {
    console.log(`Load time: ${performance.now() - start}ms`)
  })
}, [])
```

---

## 🎯 أفضل الممارسات

1. **استخدم TypeScript** لجميع الملفات الجديدة
2. **أضف JSDoc** للدوال المعقدة
3. **استخدم useMemo** للعمليات الثقيلة
4. **استخدم useCallback** للدوال المُمررة كـ props
5. **اختبر الكود** قبل النشر
6. **راجع الأداء** باستخدام Chrome DevTools
7. **استخدم Audit Logs** لتتبع التغييرات
8. **فعّل RLS** في الإنتاج

---

## 📞 الدعم

للمساعدة أو الأسئلة:
- راجع الكود المصدري
- تحقق من console.log للأخطاء
- راجع Supabase logs

---

**آخر تحديث**: 22 ديسمبر 2025
**الإصدار**: 2.0.0
