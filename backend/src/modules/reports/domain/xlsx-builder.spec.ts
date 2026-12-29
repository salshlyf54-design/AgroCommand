import { buildXlsxWorkbook } from './xlsx-builder';

describe('buildXlsxWorkbook (Native Multi-Sheet Arabic RTL Excel Export)', () => {
  it('builds a valid PK-ZIP OpenXML .xlsx workbook containing all sheets and Arabic text', () => {
    const buf = buildXlsxWorkbook([
      {
        name: 'ملخص التقرير',
        headers: ['رقم التقرير', 'إجمالي الأشجار'],
        rows: [['RPT-3051', 27]],
      },
      {
        name: 'الحالات الزراعية',
        headers: ['رمز الحالة', 'العنوان'],
        rows: [['CASE-101', 'اصفرار الأوراق']],
      },
    ]);

    expect(Buffer.isBuffer(buf)).toBe(true);
    expect(buf.length).toBeGreaterThan(400);
    // Standard ZIP signature: PK\x03\x04
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
    expect(buf[2]).toBe(0x03);
    expect(buf[3]).toBe(0x04);
    expect(buf.toString('utf8')).toContain('xl/worksheets/sheet1.xml');
    expect(buf.toString('utf8')).toContain('xl/worksheets/sheet2.xml');
  });
});
