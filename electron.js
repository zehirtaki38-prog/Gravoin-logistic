const { app, BrowserWindow, Menu, screen, dialog } = require('electron');
const path = require('path');
const http = require('http');
const fs = require('fs');

function tryListDir(dir) {
    try {
        if (!fs.existsSync(dir)) return "Directory does not exist";
        return fs.readdirSync(dir).join(', ');
    } catch (e) {
        return "Error listing directory: " + e.message;
    }
}

const isDev = process.env.NODE_ENV === 'development';
const PORT = 4173; // منفذ عشوائي للتطبيق

let mainWindow;

// خادم ملفات بسيط للنسخة المحمولة
function startStaticServer() {
    if (isDev) return;

    const server = http.createServer((req, res) => {
        let safePath = path.normalize(req.url).replace(/^(\.\.[\/\\])+/, '');
        if (safePath === '/' || safePath === '\\') safePath = '/index.html';

        // قائمة المسارات المحتملة للبحث (Debug Mode)
        let possiblePaths = [
            path.join(__dirname, 'out', safePath), // المسار المتوقع
            path.join(__dirname, safePath),        // ربما في الجذر
            path.join(process.resourcesPath, 'app', 'out', safePath), // للتأكيد
            path.join(process.resourcesPath, 'out', safePath),
            path.join(process.cwd(), 'out', safePath),
            path.join(process.cwd(), 'resources', 'app', 'out', safePath)
        ];

        let filePath = null;
        for (const p of possiblePaths) {
            if (fs.existsSync(p) && fs.statSync(p).isFile()) {
                filePath = p;
                break;
            }
        }

        // البحث عن ملف HTML
        if (!filePath) {
            // هل هو ملف html ناقص الامتداد؟
            for (const p of possiblePaths) {
                if (fs.existsSync(p + '.html')) {
                    filePath = p + '.html';
                    break;
                }
            }
        }

        // العودة إلى index.html لـ SPA
        if (!filePath && !safePath.includes('.')) {
            // البحث عن index.html
            for (const p of [
                path.join(__dirname, 'out', 'index.html'),
                path.join(__dirname, 'index.html'),
                path.join(process.resourcesPath, 'app', 'out', 'index.html')
            ]) {
                if (fs.existsSync(p)) {
                    filePath = p;
                    break;
                }
            }
        }

        if (!filePath) {
            // إظهار رسالة خطأ تفصيلية للمستخدم
            if (!safePath.endsWith('.map') && !safePath.includes('favicon')) {
                // تجميع معلومات التشخيص
                const debugInfo = `
Requested: ${safePath}
Current Dir (__dirname): ${__dirname}
Resources Path: ${process.resourcesPath}

Searched in:
${possiblePaths.join('\n')}

Directory Contents of __dirname:
${tryListDir(__dirname)}

Directory Contents of resources/app:
${tryListDir(path.join(process.resourcesPath, 'app'))}
`;
                console.error(debugInfo);
                // لا نظهر Dialog لكل ملف مفقود (مثل الصور)، فقط للملفات الرئيسية
                if (safePath === '/index.html' || safePath === '/') {
                    dialog.showErrorBox('Debug: File Not Found', debugInfo);
                }
            }

            res.writeHead(404);
            res.end('File not found');
            return;
        }

        const ext = path.extname(filePath);
        const mimeTypes = {
            '.html': 'text/html',
            '.js': 'text/javascript',
            '.css': 'text/css',
            '.png': 'image/png',
            '.jpg': 'image/jpg',
            '.gif': 'image/gif',
            '.svg': 'image/svg+xml',
            '.json': 'application/json',
            '.ico': 'image/x-icon'
        };

        const contentType = mimeTypes[ext] || 'application/octet-stream';

        fs.readFile(filePath, (error, content) => {
            if (error) {
                res.writeHead(500);
                res.end('Error: ' + error.code);
            } else {
                res.writeHead(200, { 'Content-Type': contentType });
                res.end(content, 'utf-8');
            }
        });
    });

    server.listen(PORT, 'localhost', () => {
        console.log(`🚀 Static server running at http://localhost:${PORT}`);
    });
}

function createWindow() {
    console.log('👷 Creating window...');
    try {
        const primaryDisplay = screen.getPrimaryDisplay();
        const { width, height } = primaryDisplay.workAreaSize;

        const windowWidth = Math.floor(width * 0.9);
        const windowHeight = Math.floor(height * 0.9);

        const x = Math.floor((width - windowWidth) / 2);
        const y = Math.floor((height - windowHeight) / 2);

        mainWindow = new BrowserWindow({
            width: windowWidth,
            height: windowHeight,
            x: x,
            y: y,
            minWidth: 1200,
            minHeight: 700,
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                webSecurity: true,
                zoomFactor: 0.9
            },
            icon: path.join(__dirname, 'public', 'icon.png'),
            title: 'Carrier Bouezrfan',
            backgroundColor: '#ffffff',
            show: false,
            autoHideMenuBar: true,
            center: true
        });

        console.log('📂 Loading App...');

        if (isDev) {
            mainWindow.loadURL('http://localhost:3000').catch(e => console.error('Failed to load URL:', e));
        } else {
            // تحميل من الخادم المحلي بدلاً من الملف
            mainWindow.loadURL(`http://localhost:${PORT}`).catch(e => console.error('Failed to load URL:', e));
        }

        mainWindow.webContents.on('did-finish-load', () => {
            mainWindow.webContents.setZoomFactor(0.9);
        });

        mainWindow.once('ready-to-show', () => {
            mainWindow.show();
            console.log('✅ Window is ready and shown');
        });

        mainWindow.on('closed', () => {
            mainWindow = null;
        });
    } catch (e) {
        console.error('❌ Error in createWindow:', e);
    }
}

app.on('ready', () => {
    startStaticServer();
    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (mainWindow === null) {
        createWindow();
    }
});

process.on('uncaughtException', (error) => {
    console.error('🔥 Uncaught Exception:', error);
});
