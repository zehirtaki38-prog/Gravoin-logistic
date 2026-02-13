import { format } from 'date-fns'

export interface Load {
    id: string
    receipt_id: string
    driver: string
    truck: string
    date: string
    time: string
    type: string
    volume: string | number
    company?: string
}

interface ExportOptions {
    loads: Load[]
    language: 'ar' | 'fr' | 'en'
    company?: 'ABDRAHIM' | 'FEDAB'
    texts: {
        title: string
        reportDate: string
        totalLoads: string
        totalVolume: string
        receipt: string
        truck: string
        driver: string
        time: string
        volume: string
        type: string
        date: string
        total: string
        monthlyVolume: string // New text field
    }
    monthlyVolume?: number // New data field
    monthlyLoadsCount?: number
    todayLoadsCount?: number
}

export async function exportLoadsToPDFFast({ loads, language, company, texts, monthlyVolume, monthlyLoadsCount, todayLoadsCount }: ExportOptions) {
    if (typeof window === 'undefined') return;

    try {
        const { default: html2pdf } = await import('html2pdf.js');

        // دالة لتنسيق الوقت
        const formatTime = (time: string) => {
            if (!time) return '---';
            return time.substring(0, 5);
        };

        // حساب الإحصائيات العامة للملف بالكامل
        const totalVolume = loads.reduce((sum, item) => {
            const vol = parseFloat(item.volume?.toString() || '0');
            return sum + (isNaN(vol) ? 0 : vol);
        }, 0);

        // تجميع الحمولات حسب التاريخ (Normalizing to YYYY-MM-DD to avoid duplicates/misses)
        const loadsByDate = loads.reduce((acc, load) => {
            const date = load.date ? load.date.split('T')[0] : '---';
            if (!acc[date]) acc[date] = [];
            acc[date].push(load);
            return acc;
        }, {} as Record<string, Load[]>);

        // فرز التواريخ تنازلياً (String comparison for YYYY-MM-DD is more stable)
        const sortedDates = Object.keys(loadsByDate).sort((a, b) => {
            if (a === '---') return 1;
            if (b === '---') return -1;
            return b.localeCompare(a);
        });

        // بناء عنصر HTML
        const element = document.createElement('div');
        element.style.width = '210mm'; // عرض A4
        element.style.backgroundColor = '#ffffff';
        element.style.fontFamily = 'Arial, sans-serif';
        element.dir = 'ltr';

        let htmlContent = '';

        // إضافة خط Cairo للعربية
        htmlContent += `
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap');
            </style>
        `;

        // --- الصفحة الأولى: لوحة المعلومات التنفيذية الفاخرة (Premium Executive Dashboard) ---
        htmlContent += `
            <div style="background-color: #ffffff; padding: 20px 45px 10px 45px;">
                <!-- الجزء العلوي: العنوان واسم الشركة -->
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px;">
                    <div style="text-align: left;">
                        <h1 style="color: #1e3a8a; margin: 0; font-size: 38px; font-weight: 950; letter-spacing: -1px; text-transform: uppercase; line-height: 1;">RAPPORT DE LIVRAISON</h1>
                        <div style="color: #64748b; font-size: 14px; font-weight: 800; margin-top: 10px; text-transform: uppercase; letter-spacing: 0.5px;">
                            GRAVION LOGISTICS - SYSTÈME DE GESTION DES CHARGES
                        </div>
                    </div>
                    ${company ? `
                        <div style="background: #1e3a8a; color: white; padding: 15px 40px; border-radius: 12px; text-align: center; box-shadow: 0 4px 15px rgba(30, 58, 138, 0.2);">
                            <div style="font-size: 24px; font-weight: 900; letter-spacing: 1px;">${company}</div>
                        </div>
                    ` : ''}
                </div>

                <!-- شريط الإحصائيات الرئيسي (KPI Summary Grid) -->
                <div style="display: flex; gap: 15px; margin-bottom: 25px;">
                    <!-- كرت الحمولات المختارة -->
                    <div style="flex: 1; background: #ffffff; border-radius: 18px; padding: 20px; border: 1px solid #e2e8f0; box-shadow: 0 2px 8px rgba(0,0,0,0.02); position: relative; overflow: hidden;">
                        <div style="position: absolute; left: 0; top: 0; height: 100%; width: 4px; background: #3b82f6;"></div>
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                             <div style="color: #64748b; font-size: 10px; font-weight: 800; text-transform: uppercase;">BONS AUJOURD'HUI</div>
                             <div style="color: #10b981; font-size: 10px; font-weight: 800; text-transform: uppercase;">VOLUME DU JOUR</div>
                        </div>
                        <div style="display: flex; gap: 15px; align-items: baseline;">
                            <span style="color: #1e3a8a; font-size: 32px; font-weight: 950; line-height: 1;">${loads.length}</span>
                            <span style="color: #94a3b8; font-size: 12px; font-weight: 800;">Bons</span>
                            <span style="color: #10b981; font-size: 20px; font-weight: 900; margin-left: auto;">${totalVolume.toFixed(2).replace('.', ',')} <span style="font-size: 10px;">m³</span></span>
                        </div>
                    </div>
                </div>

                <!-- شريط الأداء الشهري التراكمي (Prominent Blue Section) -->
                <div style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); border-radius: 20px; padding: 25px; margin-bottom: 25px; color: white; box-shadow: 0 10px 25px rgba(30, 58, 138, 0.15); display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center; gap: 15px;">
                        <!-- Fixed Icon: Bar Chart for Analytics -->
                        <div style="background: rgba(255,255,255,0.2); width: 45px; height: 45px; border-radius: 12px; display: flex; align-items: center; justify-content: center;">
                            <div style="display: flex; align-items: flex-end; gaps: 4px; height: 20px;">
                                <div style="width: 5px; height: 12px; background: white; border-radius: 2px; margin-right: 3px;"></div>
                                <div style="width: 5px; height: 20px; background: white; border-radius: 2px; margin-right: 3px;"></div>
                                <div style="width: 5px; height: 16px; background: white; border-radius: 2px;"></div>
                            </div>
                        </div>
                        <div>
                            <div style="font-size: 12px; font-weight: 800; text-transform: uppercase; opacity: 0.8; letter-spacing: 0.5px;">PERFORMANCE MENSUELLE (CUMUL)</div>
                            <!-- formatted number without forced locale spacing -->
                            <div style="font-size: 24px; font-weight: 900; margin-top: 2px;">${(monthlyVolume || 0).toFixed(2).replace('.', ',')} <span style="font-size: 14px; opacity: 0.7;">m³</span></div>
                        </div>
                    </div>
                    <div style="text-align: right; border-left: 1px solid rgba(255,255,255,0.2); padding-left: 25px;">
                        <div style="font-size: 11px; font-weight: 700; opacity: 0.8; margin-bottom: 2px;">TOTAL BONS MOIS</div>
                        <div style="font-size: 28px; font-weight: 950; line-height: 1;">${monthlyLoadsCount || 0}</div>
                    </div>
                </div>

                <!-- تحليل المواد المصغر (New Card Design) -->
                <div style="margin-bottom: 30px;">
                    <div style="color: #64748b; font-size: 11px; font-weight: 900; text-transform: uppercase; margin-bottom: 15px; display: flex; align-items: center; gap: 8px;">
                        <span style="display: inline-block; width: 6px; height: 6px; background: #64748b; border-radius: 50%;"></span>
                        RÉPARTITION DES MATÉRIAUX
                    </div>
                    <div style="display: flex; gap: 15px; flex-wrap: wrap;">
                        ${(() => {
                const statsByType = loads.reduce((acc, load) => {
                    const type = (load.type || '---').trim();
                    if (!acc[type]) acc[type] = { count: 0, volume: 0 };
                    acc[type].count++;
                    acc[type].volume += parseFloat(load.volume?.toString() || '0');
                    return acc;
                }, {} as Record<string, { count: number, volume: number }>);

                return Object.entries(statsByType).map(([type, stats]) => {
                    const percentage = Math.round((stats.volume / totalVolume) * 100);
                    return `
                                    <div style="flex: 1; min-width: 140px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 15px; box-shadow: 0 4px 10px rgba(0,0,0,0.02);">
                                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                                            <div style="font-weight: 900; color: #1e3a8a; font-size: 14px;">${type}</div>
                                            <div style="background: #f0f9ff; color: #0284c7; font-size: 10px; font-weight: 800; padding: 4px 8px; border-radius: 6px;">${percentage}%</div>
                                        </div>
                                        <div style="font-size: 20px; font-weight: 900; color: #0f172a; margin-bottom: 10px;">
                                            ${stats.volume.toFixed(1).replace('.', ',')} <span style="font-size: 11px; color: #94a3b8; font-weight: 700;">m³</span>
                                        </div>
                                        <div style="height: 6px; background: #f1f5f9; border-radius: 3px; overflow: hidden; width: 100%;">
                                            <div style="width: ${percentage}%; height: 100%; background: #0284c7; border-radius: 3px;"></div>
                                        </div>
                                    </div>
                                `;
                }).join('');
            })()}
                    </div>
                </div>

                </div>
            </div>
        `;

        // --- صفحات الحمولات اليومية (تدفق مستمر) ---
        sortedDates.forEach((date) => {
            const dayLoads = loadsByDate[date];

            const formattedDate = date !== '---' ? (() => {
                const [y, m, d] = date.split('-').map(Number);
                return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
            })() : '---';

            const dayVolume = dayLoads.reduce((sum, load) => sum + parseFloat(load.volume?.toString() || '0'), 0);

            htmlContent += `
                <div style="padding: 0 30px 40px 30px; position: relative; page-break-inside: auto;">
                    <!-- عنوان اليوم -->
                    <div style="text-align: center; border-bottom: 3px solid #1e3a8a; margin-bottom: 25px; padding-bottom: 15px;">
                        <h3 style="color: #1e3a8a; margin: 0 0 8px 0; font-size: 22px; font-weight: 900; text-transform: uppercase;">📅 ${formattedDate}</h3>
                        <div style="font-size: 15px; font-weight: 700; color: #64748b; display: flex; justify-content: center; align-items: center;">
                            <span style="background: #eef2ff; padding: 5px 25px; border-radius: 10px; border: 1px solid #e0e7ff; display: inline-flex; align-items: center; justify-content: center; min-height: 30px; text-align: center;">
                                ${dayLoads.length} BONS | <span style="color: #059669; margin-left: 5px;">${dayVolume.toFixed(2)} m³</span>
                            </span>
                        </div>
                    </div>

                    <table style="width: 100%; border-collapse: separate; border-spacing: 0; border: 2px solid #1e3a8a; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.03);">
                        <thead>
                            <tr style="background-color: #1e3a8a; color: white;">
                                <th style="padding: 15px 10px; font-size: 13px; text-align: center; vertical-align: middle; border-right: 1px solid rgba(255,255,255,0.2);">N° BON</th>
                                <th style="padding: 15px 10px; font-size: 13px; text-align: center; vertical-align: middle; border-right: 1px solid rgba(255,255,255,0.2);">CAMION</th>
                                <th style="padding: 15px 10px; font-size: 13px; text-align: center; vertical-align: middle; border-right: 1px solid rgba(255,255,255,0.2);">CHAUFFEUR</th>
                                <th style="padding: 15px 10px; font-size: 13px; text-align: center; vertical-align: middle; border-right: 1px solid rgba(255,255,255,0.2);">TYPE</th>
                                <th style="padding: 15px 10px; font-size: 13px; text-align: center; vertical-align: middle; border-right: 1px solid rgba(255,255,255,0.2);">VOLUME</th>
                                <th style="padding: 15px 10px; font-size: 13px; text-align: center; vertical-align: middle;">HEURE</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${dayLoads.map((l, lIndex) => `
                                <tr style="background-color: ${lIndex % 2 === 0 ? '#ffffff' : '#f8fafc'}; page-break-inside: avoid;">
                                    <td style="padding: 12px 10px; text-align: center; vertical-align: middle; font-weight: 800; font-size: 15px; border-bottom: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; color: #1e293b;">${l.receipt_id || '---'}</td>
                                    <td style="padding: 12px 10px; text-align: center; vertical-align: middle; font-weight: 700; font-size: 14px; border-bottom: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; color: #1e3a8a;">${l.truck || '---'}</td>
                                    <td style="padding: 12px 10px; text-align: center; vertical-align: middle; font-weight: 600; font-size: 15px; border-bottom: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; font-family: 'Cairo', 'Arial Unicode MS', 'Tahoma', sans-serif;">${l.driver || '---'}</td>
                                    <td style="padding: 12px 10px; text-align: center; vertical-align: middle; font-weight: 700; font-size: 13px; border-bottom: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; color: #d97706;">${l.type || '---'}</td>
                                    <td style="padding: 12px 10px; text-align: center; vertical-align: middle; font-weight: 800; font-size: 16px; border-bottom: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; color: #059669;">${l.volume}</td>
                                    <td style="padding: 12px 10px; text-align: center; vertical-align: middle; font-weight: 600; font-size: 14px; border-bottom: 1px solid #e2e8f0;">${formatTime(l.time)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        });

        // تذييل الصفحة الأخير (Footer)
        htmlContent += `
            <div style="margin-top: 20px; text-align: center; border-top: 2px dashed #94a3b8; padding: 40px 0 60px 0; background-color: #f8fafc;">
                <div style="font-size: 18px; font-weight: 900; color: #1e3a8a; letter-spacing: 1px;">GRAVION LOGISTICS — SYSTÈME DE GESTION</div>
                <div style="color: #64748b; font-size: 13px; margin-top: 8px; font-weight: 600;">
                    Document généré automatiquement le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </div>
            </div>
        `;

        element.innerHTML = htmlContent;

        const opt = {
            margin: 0,
            filename: `Rapport_Charges_${company || 'Gravion'}_${format(new Date(), 'yyyy-MM-dd')}.pdf`,
            image: { type: 'jpeg' as const, quality: 0.98 },
            html2canvas: {
                scale: 2.5,
                useCORS: true,
                letterRendering: true,
                windowWidth: 1200
            },
            jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const },
            pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
        };

        // تشغيل التصدير
        await html2pdf().set(opt).from(element).save();

    } catch (err: any) {
        console.error("PDF Error:", err);
        alert("Erreur lors de la génération: " + (err?.message || "Erreur inconnue"));
    }
}
