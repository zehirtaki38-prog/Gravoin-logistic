# نظام أرشفة الحمولات الشهرية
# Monthly Loads Archiving System

## 📋 نظرة عامة | Overview

تم إضافة نظام أرشفة تلقائي ويدوي للحمولات الشهرية. هذا النظام يسمح بتفريغ صفحة الحمولات في بداية كل شهر جديد ونقل حمولات الشهر السابق إلى الأرشيف.

An automatic and manual archiving system has been added for monthly loads. This system allows clearing the loads page at the beginning of each new month and moving the previous month's loads to the archive.

---

## 🎯 الميزات الرئيسية | Key Features

### 1. الأرشفة التلقائية | Auto-Archiving
- **التحقق التلقائي**: يتحقق النظام تلقائياً من الحاجة للأرشفة في أول 3 أيام من كل شهر
- **الأرشفة الذكية**: يتم أرشفة حمولات الشهر السابق فقط إذا لم تتم أرشفتها مسبقاً
- **الحفظ الآمن**: يتم حفظ جميع البيانات في قاعدة البيانات المحلية والسحابية

**Auto-Check**: The system automatically checks for archiving needs in the first 3 days of each month
**Smart Archiving**: Archives previous month's loads only if not already archived
**Safe Storage**: All data is saved in both local and cloud databases

### 2. الأرشفة اليدوية | Manual Archiving
- **زر الأرشفة**: زر مخصص في شريط الأدوات لأرشفة الحمولات
- **خياران للأرشفة**:
  - أرشفة الشهر السابق تلقائياً
  - أرشفة شهر محدد (اختيار الشهر والسنة)

**Archive Button**: Dedicated button in the toolbar for archiving loads
**Two Archiving Options**:
  - Auto-archive previous month
  - Archive specific month (select month and year)

### 3. عرض الأرشيف | Archive Viewing
- **صفحة الأرشيف**: صفحة مخصصة لعرض الحمولات المؤرشفة
- **التنظيم الشهري**: الحمولات منظمة حسب الأشهر
- **الإحصائيات**: إحصائيات تفصيلية لكل شهر مؤرشف
- **جدول الحمولات**: إمكانية عرض جدول الحمولات لكل شهر

**Archive Page**: Dedicated page for viewing archived loads
**Monthly Organization**: Loads organized by months
**Statistics**: Detailed statistics for each archived month
**Loads Table**: Ability to view loads table for each month

---

## 🚀 كيفية الاستخدام | How to Use

### الأرشفة اليدوية | Manual Archiving

1. **الوصول إلى زر الأرشفة**:
   - افتح صفحة الحمولات
   - ابحث عن زر "أرشفة الحمولات" في شريط الأدوات
   
   **Access Archive Button**:
   - Open the loads page
   - Look for the "Archive Loads" button in the toolbar

2. **اختيار طريقة الأرشفة**:
   
   **أ) أرشفة الشهر السابق تلقائياً**:
   - انقر على "أرشفة الشهر السابق"
   - سيتم أرشفة جميع حمولات الشهر الماضي
   
   **A) Auto-archive Previous Month**:
   - Click "Archive Previous Month"
   - All last month's loads will be archived
   
   **ب) أرشفة شهر محدد**:
   - اختر السنة من القائمة المنسدلة
   - اختر الشهر من القائمة المنسدلة
   - انقر على "أرشفة الشهر المحدد"
   
   **B) Archive Specific Month**:
   - Select year from dropdown
   - Select month from dropdown
   - Click "Archive This Month"

3. **التأكيد**:
   - سيتم عرض رسالة تأكيد عند نجاح الأرشفة
   - سيتم تحديث الصفحة تلقائياً
   
   **Confirmation**:
   - A confirmation message will appear on successful archiving
   - The page will refresh automatically

### عرض الأرشيف | Viewing Archives

1. **الوصول إلى صفحة الأرشيف**:
   - انقر على "Dashboard" في شريط الأدوات
   - اختر "Fichiers" (الملفات)
   
   **Access Archive Page**:
   - Click "Dashboard" in the toolbar
   - Select "Fichiers" (Files)

2. **عرض الأشهر المؤرشفة**:
   - سترى قائمة بجميع الأشهر التي تحتوي على حمولات مؤرشفة
   - كل شهر يعرض:
     - عدد الحمولات
     - الحجم الكلي (m³)
   
   **View Archived Months**:
   - You'll see a list of all months with archived loads
   - Each month displays:
     - Number of loads
     - Total volume (m³)

3. **عرض تفاصيل شهر معين**:
   - انقر على أيقونة الشهر المطلوب
   - سترى:
     - إحصائيات الشهر
     - توزيع المواد
     - إحصائيات الشركات
     - جدول الحمولات (اختياري)
   
   **View Month Details**:
   - Click on the desired month's icon
   - You'll see:
     - Month statistics
     - Material distribution
     - Company statistics
     - Loads table (optional)

---

## 🗄️ البنية التقنية | Technical Structure

### قاعدة البيانات | Database

تم إضافة جدولين جديدين:

**1. archived_loads**: لتخزين الحمولات المؤرشفة
```typescript
interface ArchivedLoad extends LocalLoad {
    archived_at: string;
    archive_month: number; // 1-12
    archive_year: number;
}
```

**2. archive_metadata**: لتتبع عمليات الأرشفة
```typescript
interface ArchiveMetadata {
    id?: number;
    month: number; // 1-12
    year: number;
    archived_at: string;
    loads_count: number;
    total_volume: number;
}
```

### الملفات الجديدة | New Files

1. **`lib/archive-manager.ts`**: وظائف إدارة الأرشفة
   - `archiveMonthLoads()`: أرشفة شهر محدد
   - `autoArchivePreviousMonth()`: أرشفة تلقائية للشهر السابق
   - `getArchivedLoads()`: الحصول على الحمولات المؤرشفة
   - `restoreArchivedLoads()`: استعادة الحمولات من الأرشيف

2. **`components/archive-button.tsx`**: زر الأرشفة مع واجهة المستخدم

### التحديثات على الملفات الموجودة | Updates to Existing Files

1. **`lib/db.ts`**: إضافة الجداول الجديدة
2. **`components/files-management.tsx`**: تحديث لعرض الحمولات المؤرشفة
3. **`components/loads-header.tsx`**: إضافة زر الأرشفة
4. **`components/loads-list.tsx`**: إضافة callback للأرشفة

---

## ⚠️ ملاحظات مهمة | Important Notes

1. **الأرشفة نهائية**: بمجرد أرشفة الحمولات، يتم حذفها من الصفحة الرئيسية
2. **الاستعادة**: يمكن استعادة الحمولات المؤرشفة باستخدام وظيفة `restoreArchivedLoads()`
3. **المزامنة**: يتم مزامنة الحذف مع السحابة إذا كان المستخدم متصلاً بالإنترنت
4. **الحماية**: لا يمكن أرشفة الشهر الحالي

**Archiving is Final**: Once loads are archived, they are removed from the main page
**Restoration**: Archived loads can be restored using `restoreArchivedLoads()`
**Synchronization**: Deletion is synced with cloud if user is online
**Protection**: Current month cannot be archived

---

## 🔄 سير العمل الموصى به | Recommended Workflow

### في بداية كل شهر | At the Beginning of Each Month

1. افتح صفحة الحمولات
2. انقر على زر "أرشفة الحمولات"
3. اختر "أرشفة الشهر السابق تلقائياً"
4. انتظر رسالة التأكيد
5. ابدأ بإدخال حمولات الشهر الجديد

**Open loads page**
**Click "Archive Loads" button**
**Select "Auto-archive Previous Month"**
**Wait for confirmation message**
**Start entering new month's loads**

---

## 🛠️ استكشاف الأخطاء | Troubleshooting

### المشكلة: لا يظهر زر الأرشفة
**الحل**: تأكد من أنك في صفحة الحمولات وليس في Dashboard

**Problem**: Archive button doesn't appear
**Solution**: Make sure you're on the loads page, not the Dashboard

### المشكلة: رسالة "تم أرشفة هذا الشهر مسبقاً"
**الحل**: الشهر المطلوب تمت أرشفته بالفعل. يمكنك عرضه من صفحة الأرشيف

**Problem**: "This month has already been archived" message
**Solution**: The requested month is already archived. You can view it from the archive page

### المشكلة: لا تظهر الحمولات المؤرشفة
**الحل**: تحقق من أن الأرشفة تمت بنجاح وأن قاعدة البيانات محدثة

**Problem**: Archived loads don't appear
**Solution**: Verify that archiving was successful and database is updated

---

## 📞 الدعم | Support

للمزيد من المساعدة، يرجى الاتصال بفريق التطوير.

For more help, please contact the development team.

---

**تاريخ الإنشاء | Creation Date**: 2026-02-02
**الإصدار | Version**: 1.0.0
