import { Purchase } from '@/hooks/usePurchases';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

export const exportPurchasesToCSV = (purchases: Purchase[]) => {
  const BOM = '\uFEFF';
  const headers = ['المورد', 'التاريخ', 'المنتج', 'الكمية', 'سعر الوحدة', 'الإجمالي', 'ملاحظات'];
  
  const rows: string[][] = [];
  
  for (const p of purchases) {
    for (const item of p.items) {
      rows.push([
        p.supplierName,
        format(p.purchaseDate, 'yyyy-MM-dd'),
        item.productName,
        item.quantity.toString(),
        item.unitCost.toString(),
        item.totalCost.toString(),
        p.notes || '',
      ]);
    }
  }

  const csvContent = BOM + [headers.join(','), ...rows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');
  
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `purchases_${format(new Date(), 'yyyy-MM-dd')}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};

export const exportPurchasesToPrintablePDF = (purchases: Purchase[]) => {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const totalAll = purchases.reduce((s, p) => s + p.totalAmount, 0);
  const totalItems = purchases.reduce((s, p) => s + p.items.reduce((si, i) => si + i.quantity, 0), 0);

  const tableRows = purchases.flatMap(p =>
    p.items.map((item, i) => `
      <tr>
        ${i === 0 ? `<td rowspan="${p.items.length}" style="vertical-align:top;font-weight:bold">${p.supplierName}</td>` : ''}
        ${i === 0 ? `<td rowspan="${p.items.length}" style="vertical-align:top">${format(p.purchaseDate, 'dd/MM/yyyy')}</td>` : ''}
        <td>${item.productName}</td>
        <td style="text-align:center">${item.quantity}</td>
        <td style="text-align:center">${item.unitCost.toLocaleString()}</td>
        <td style="text-align:center;font-weight:bold">${item.totalCost.toLocaleString()}</td>
      </tr>
    `)
  ).join('');

  printWindow.document.write(`
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="utf-8">
      <title>تقرير المشتريات</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; padding: 20px; direction: rtl; }
        h1 { text-align: center; margin-bottom: 5px; font-size: 22px; }
        .subtitle { text-align: center; color: #666; margin-bottom: 20px; font-size: 13px; }
        .stats { display: flex; justify-content: center; gap: 30px; margin-bottom: 20px; }
        .stat { text-align: center; padding: 10px 20px; background: #f5f5f5; border-radius: 8px; }
        .stat-value { font-size: 18px; font-weight: bold; color: #333; }
        .stat-label { font-size: 11px; color: #888; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        th { background: #333; color: white; padding: 8px 12px; text-align: right; }
        td { padding: 6px 12px; border-bottom: 1px solid #ddd; }
        tr:nth-child(even) { background: #fafafa; }
        tfoot td { font-weight: bold; background: #f0f0f0; border-top: 2px solid #333; }
        @media print { body { padding: 0; } .no-print { display: none; } }
      </style>
    </head>
    <body>
      <h1>تقرير المشتريات</h1>
      <p class="subtitle">تاريخ التقرير: ${format(new Date(), 'dd MMMM yyyy', { locale: ar })}</p>
      <div class="stats">
        <div class="stat"><div class="stat-value">${purchases.length}</div><div class="stat-label">عملية شراء</div></div>
        <div class="stat"><div class="stat-value">${totalItems}</div><div class="stat-label">إجمالي القطع</div></div>
        <div class="stat"><div class="stat-value">${totalAll.toLocaleString()} د.ع</div><div class="stat-label">إجمالي المبلغ</div></div>
      </div>
      <table>
        <thead>
          <tr>
            <th>المورد</th>
            <th>التاريخ</th>
            <th>المنتج</th>
            <th style="text-align:center">الكمية</th>
            <th style="text-align:center">سعر الوحدة</th>
            <th style="text-align:center">الإجمالي</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
        <tfoot>
          <tr>
            <td colspan="3">المجموع الكلي</td>
            <td style="text-align:center">${totalItems}</td>
            <td></td>
            <td style="text-align:center">${totalAll.toLocaleString()} د.ع</td>
          </tr>
        </tfoot>
      </table>
      <br>
      <button class="no-print" onclick="window.print()" style="padding:10px 30px;font-size:14px;cursor:pointer;border:none;background:#333;color:white;border-radius:8px;">طباعة / حفظ PDF</button>
    </body>
    </html>
  `);
  printWindow.document.close();
};
