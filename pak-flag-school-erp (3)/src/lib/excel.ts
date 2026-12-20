import * as XLSX from 'xlsx';

export function exportToExcel(
  fileName: string,
  sheetName: string,
  rows: Array<Record<string, string | number>>,
): void {
  try {
    const safeRows = rows.length > 0 ? rows : [{Notice: 'No records available to export'}];
    const worksheet = XLSX.utils.json_to_sheet(safeRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, (sheetName || 'Sheet1').slice(0, 31));
    const safeName = fileName.toLowerCase().endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;

    // Prefer Blob download with delayed revoke for WebView / mobile / iframe compatibility
    if (typeof document !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const wbOut = XLSX.write(workbook, {bookType: 'xlsx', type: 'array'}) as ArrayBuffer;
      const blob = new Blob([wbOut], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = safeName;
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => {
        try {
          URL.revokeObjectURL(url);
        } catch (err) {
          console.error('Excel URL cleanup error:', err);
        }
      }, 15000);
      return;
    }

    XLSX.writeFile(workbook, safeName);
  } catch (err) {
    console.error('exportToExcel failed:', err);
    throw err instanceof Error ? err : new Error('Failed to export Excel file.');
  }
}

export async function parseExcelFile(file: File): Promise<Array<Record<string, unknown>>> {
  try {
    const buf = await file.arrayBuffer();
    const workbook = XLSX.read(buf, {type: 'array'});
    const firstSheet = workbook.SheetNames[0];
    if (!firstSheet) return [];
    const worksheet = workbook.Sheets[firstSheet];
    return XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet);
  } catch (err) {
    console.error('parseExcelFile failed:', err);
    throw err instanceof Error ? err : new Error('Failed to read Excel file.');
  }
}
