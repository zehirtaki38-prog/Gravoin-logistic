# FEYDAP Dashboard - Desktop Application

## 🚀 تشغيل التطبيق

### التطوير (Development)
```bash
npm run electron:dev
```
هذا الأمر سيفتح التطبيق في وضع التطوير مع إمكانية التعديل المباشر.

### بناء التطبيق (Build)

#### لنظام Windows:
```bash
npm run electron:build:win
```
سيتم إنشاء ملف تثبيت في مجلد `dist/`

#### لنظام Mac:
```bash
npm run electron:build:mac
```

#### لنظام Linux:
```bash
npm run electron:build:linux
```

## 📦 الملفات المُنتجة

بعد البناء، ستجد:
- **Windows**: `dist/FEYDAP Dashboard Setup 1.0.0.exe`
- **Mac**: `dist/FEYDAP Dashboard-1.0.0.dmg`
- **Linux**: `dist/FEYDAP Dashboard-1.0.0.AppImage`

## ✨ المميزات

- ✅ يعمل بدون الحاجة لمتصفح
- ✅ قاعدة بيانات محلية (IndexedDB)
- ✅ لا يحتاج اتصال بالإنترنت
- ✅ تحديثات تلقائية (اختياري)
- ✅ أيقونة على سطح المكتب

## 🔧 المتطلبات

- Node.js 18 أو أحدث
- npm أو yarn

## 📝 ملاحظات

- حجم التطبيق النهائي: ~150-200 MB
- يعمل على Windows 10/11, macOS 10.13+, Ubuntu 18.04+
- البيانات محفوظة محلياً في مجلد المستخدم

## 🐛 حل المشاكل

إذا واجهت مشكلة في البناء:
```bash
# احذف المجلدات القديمة
rm -rf .next out dist

# أعد التثبيت
npm install

# جرب البناء مرة أخرى
npm run electron:build:win
```
