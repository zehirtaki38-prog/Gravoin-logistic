# دليل اختبار الأرشفة | Archive Testing Guide

## 🧪 كيفية اختبار نظام الأرشفة

### الطريقة 1: اختبار يدوي (للمطورين)

افتح Console في المتصفح واكتب:

```javascript
// استيراد الوظائف
import { archiveMonthLoads } from './lib/archive-manager'

// أرشفة يناير 2026
await archiveMonthLoads(1, 2026)
```

### الطريقة 2: استخدام DevTools

1. افتح DevTools (F12)
2. اذهب إلى Console
3. اكتب:

```javascript
// الوصول إلى قاعدة البيانات
const db = await import('./lib/db').then(m => m.db)

// عرض جميع الحمولات الحالية
const loads = await db.loads.toArray()
console.log('Current loads:', loads.length, loads)

// أرشفة شهر معين (مثال: يناير 2026)
const archiveManager = await import('./lib/archive-manager')
const result = await archiveManager.archiveMonthLoads(1, 2026)
console.log('Archive result:', result)

// عرض الحمولات المؤرشفة
const archived = await db.archived_loads.toArray()
console.log('Archived loads:', archived.length, archived)
```

### الطريقة 3: تغيير تاريخ النظام

1. غير تاريخ الكمبيوتر إلى 1 مارس 2026
2. افتح التطبيق
3. سيتم أرشفة فبراير تلقائياً

### الطريقة 4: إضافة زر اختبار مؤقت

أضف هذا الكود في `loads-header.tsx`:

```tsx
// زر اختبار مؤقت
<GlassButton
    size="sm"
    onClick={async () => {
        const { archiveMonthLoads } = await import('@/lib/archive-manager')
        const result = await archiveMonthLoads(1, 2026)
        alert(result.message)
        window.location.reload()
    }}
>
    Test Archive
</GlassButton>
```

---

## 📊 التحقق من البيانات

### عرض الحمولات المؤرشفة:

```javascript
const db = await import('./lib/db').then(m => m.db)
const archived = await db.archived_loads.toArray()
console.table(archived)
```

### عرض معلومات الأرشفة:

```javascript
const metadata = await db.archive_metadata.toArray()
console.table(metadata)
```

---

## ⚠️ ملاحظات مهمة

1. **لا يمكن أرشفة الشهر الحالي**
2. **الأرشفة التلقائية تعمل في أول 3 أيام من الشهر فقط**
3. **يجب أن تكون هناك حمولات في الشهر المراد أرشفته**

---

**تاريخ الإنشاء**: 2026-02-02
