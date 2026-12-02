import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const holidays = require(path.join(rootDir, 'js', 'holidays.js'));
const themes = require(path.join(rootDir, 'js', 'themes.js'));
const calendar = require(path.join(rootDir, 'js', 'calendar.js'));
const pdfEngine = require(path.join(rootDir, 'js', 'pdf-engine.js'));

function verifyPdfStructure(ascii, expectedPages, label) {
  assert.ok(ascii.startsWith('%PDF-1.4\n'), `${label}: must start with %PDF-1.4`);
  assert.ok(ascii.endsWith('%%EOF\n'), `${label}: must end with %%EOF`);

  for (let i = 0; i < ascii.length; i++) {
    const code = ascii.charCodeAt(i);
    assert.ok(
      code <= 127,
      `${label}: non-ASCII byte 0x${code.toString(16)} at index ${i}`
    );
  }

  const countMatch = ascii.match(/\/Count\s+(\d+)\s*>>/);
  assert.ok(countMatch, `${label}: missing /Pages /Count`);
  assert.equal(Number(countMatch[1]), expectedPages, `${label}: /Count mismatch`);

  const mediaMatches = ascii.match(/\/MediaBox \[0 0 595\.28 841\.89\]/g) || [];
  assert.equal(mediaMatches.length, expectedPages, `${label}: /MediaBox count mismatch`);

  const startXrefMatch = ascii.match(/startxref\n(\d+)\n%%EOF\n$/);
  assert.ok(startXrefMatch, `${label}: missing startxref`);
  const xrefPos = Number(startXrefMatch[1]);
  assert.ok(ascii.slice(xrefPos, xrefPos + 5) === 'xref\n', `${label}: bad startxref`);

  const xrefBlock = ascii.slice(xrefPos, ascii.indexOf('\ntrailer\n', xrefPos));
  const lines = xrefBlock.split('\n');
  const totalEntries = Number(lines[1].split(' ')[1]);
  assert.equal(totalEntries, 1 + 5 + expectedPages * 2, `${label}: xref count mismatch`);
  assert.equal(lines[2], '0000000000 65535 f ', `${label}: free entry invalid`);

  for (let id = 1; id < totalEntries; id++) {
    const entry = lines[2 + id];
    assert.ok(/^\d{10} 00000 n $/.test(entry), `${label}: bad xref entry ${id}`);
    const offset = Number(entry.slice(0, 10));
    const prefix = `${id} 0 obj\n`;
    assert.equal(ascii.slice(offset, offset + prefix.length), prefix, `${label}: offset ${id}`);

    const objEnd = ascii.indexOf('\nendobj\n', offset);
    const objText = ascii.slice(offset, objEnd);
    const streamMarker = '>>\nstream\n';
    const smIdx = objText.indexOf(streamMarker);
    if (smIdx !== -1) {
      const lenMatch = objText.match(/\/Length (\d+)/);
      assert.ok(lenMatch, `${label}: missing /Length on ${id}`);
      const declaredLen = Number(lenMatch[1]);
      const streamStart = smIdx + streamMarker.length;
      const streamEnd = objText.lastIndexOf('\nendstream');
      assert.equal(streamEnd - streamStart, declaredLen, `${label}: /Length mismatch on ${id}`);
    }
  }
}

console.log('1. Checking Italian holidays & Pasquetta...');
const pasquettaExpected = {
  2025: '2025-04-21',
  2026: '2026-04-06',
  2027: '2027-03-29',
  2028: '2028-04-17'
};
for (const [yearStr, expectedIso] of Object.entries(pasquettaExpected)) {
  const map = holidays.getItalianHolidays(Number(yearStr));
  assert.equal(map[expectedIso], "Lunedì dell'Angelo");
}
assert.equal(holidays.getHolidayForDate('2026-12-08'), 'Immacolata Concezione');

console.log('2. Checking week alignment across all 4 agenda types...');
const singleDay = calendar.alignPeriodToWeeks('2026-11-20', '2026-11-20', 'settimanale-6');
assert.equal(singleDay.weeks.length, 1);
assert.equal(singleDay.alignedStartIso, '2026-11-16');
assert.equal(singleDay.alignedEndIso, '2026-11-21');

const week7 = calendar.alignPeriodToWeeks('2026-11-22', '2026-11-22', 'settimanale-7');
assert.equal(week7.weeks.length, 1);
assert.equal(week7.alignedStartIso, '2026-11-16');
assert.equal(week7.alignedEndIso, '2026-11-22');

const week5 = calendar.alignPeriodToWeeks('2026-11-20', '2026-11-20', 'settimanale-5');
assert.equal(week5.weeks.length, 1);
assert.equal(week5.alignedEndIso, '2026-11-20');

const dailyFullYear = calendar.alignPeriodToWeeks('2026-01-01', '2026-12-31', 'giornaliera');
assert.equal(dailyFullYear.weeks.length, 26);
assert.equal(dailyFullYear.wasCapped, true);

console.log('3. Checking layout geometry, dynamic header sizing & custom colors...');
const baseCfg = {
  agendaType: 'settimanale-6',
  duplexMode: 'fronte-retro',
  bindingMargin: 15,
  startMinutes: 450,
  endMinutes: 1200,
  stepMinutes: 15,
  companyName: 'Studio Rossi S.r.l.',
  companySubtitle: 'Tel. 0564 123456',
  headerTitle: 'Agenda Appuntamenti',
  theme: 'blu',
  customColors: {
    primary: '#0f766e',
    dayName: '#b91c1c',
    dayNum: '#1e293b',
    times: '#111827',
    holiday: '#be123c',
    grid: '#64748b'
  },
  fontFamily: 'sans',
  dayNameSize: 8.0,
  dayNumSize: 13,
  dayNameUppercase: true,
  timeSize: 'medium',
  timeBold: true,
  timePosition: 'inline',
  showHolidays: true,
  showWeekNumber: true,
  alternateHours: true,
  showNotes: false
};

const resolvedTheme = themes.resolveTheme(baseCfg);
assert.equal(resolvedTheme.primary, '#0f766e');
assert.equal(resolvedTheme.accentText, '#b91c1c');
assert.equal(resolvedTheme.dayNumText, '#1e293b');
assert.equal(resolvedTheme.timeHourText, '#111827');
assert.equal(resolvedTheme.holidayText, '#be123c');
assert.equal(resolvedTheme.borderHour, '#64748b');

const oddLayout = themes.computeLayout(baseCfg, 1, 3);
const evenLayout = themes.computeLayout(baseCfg, 2, 3);
assert.equal(oddLayout.slotCount, 51);
assert.equal(oddLayout.timeColW, 0);
assert.ok(Math.abs(oddLayout.dayColW * 3 - oddLayout.contentW) < 0.001);
assert.equal(oddLayout.marginLeft, 15);
assert.equal(evenLayout.marginRight, 15);

const largeHeaderLayout = themes.computeLayout({ ...baseCfg, dayNameSize: 11.5, dayNumSize: 18 }, 1, 3);
assert.ok(largeHeaderLayout.dayHeaderH >= 14.5, 'Day header should auto-expand for large font sizes');
assert.ok(largeHeaderLayout.rowH > 4.5, 'Slots must still fit cleanly with large header');

console.log('4. Generating & validating PDFs for all 4 agenda types & custom options...');
// A. settimanale-6 (4 weeks = 8 pages) with custom company + colors + inline times
const fourWeeks = calendar.alignPeriodToWeeks('2026-11-16', '2026-12-12', 'settimanale-6');
const frPages = calendar.buildDocumentPages(fourWeeks.weeks, baseCfg);
assert.equal(frPages.length, 8);
const frPdf = pdfEngine.generateAgendaPdf(frPages, baseCfg);
verifyPdfStructure(frPdf.ascii, 8, 'settimanale-6 custom');
assert.ok(frPdf.ascii.includes('(Studio Rossi S.r.l.) Tj'), 'Missing companyName in PDF');
assert.ok(frPdf.ascii.includes('Tel. 0564 123456'), 'Missing companySubtitle in PDF');
assert.ok(!frPdf.ascii.includes('(ORA) Tj'), 'Inline mode should not draw ORA column');
assert.equal((frPdf.ascii.match(/\(08:00\) Tj/g) || []).length, 24);

// B. settimanale-7 (1 week = 2 pages: 3 cols front + 4 cols back with DOMENICA) + Serif font + column ORA
const cfg7 = {
  ...baseCfg,
  agendaType: 'settimanale-7',
  fontFamily: 'serif',
  timePosition: 'column',
  dayNameUppercase: false
};
const pages7 = calendar.buildDocumentPages(week7.weeks, cfg7);
assert.equal(pages7.length, 2);
assert.equal(pages7[0].columns.length, 3);
assert.equal(pages7[1].columns.length, 4);
const pdf7 = pdfEngine.generateAgendaPdf(pages7, cfg7);
verifyPdfStructure(pdf7.ascii, 2, 'settimanale-7 serif column');
assert.ok(pdf7.ascii.includes('/BaseFont /Times-Bold'), 'Expected Times-Bold font in serif PDF');
assert.ok(pdf7.ascii.includes('(ORA) Tj'), 'Expected ORA column header when timePosition=column');
assert.ok(pdf7.ascii.includes('(Domenica) Tj'), 'Expected lowercase-mixed Domenica in PDF');

// C. settimanale-5 (1 week + libro mode = 4 pages: Cover, Lun-Mer, Gio-Ven+Note, Notes) + Mono font
const cfg5 = {
  ...baseCfg,
  agendaType: 'settimanale-5',
  duplexMode: 'libro',
  fontFamily: 'mono',
  showNotes: true
};
const pages5 = calendar.buildDocumentPages(week5.weeks, cfg5);
assert.equal(pages5.length, 4);
assert.equal(pages5[2].columns[2].kind, 'notes-col');
const pdf5 = pdfEngine.generateAgendaPdf(pages5, cfg5);
verifyPdfStructure(pdf5.ascii, 4, 'settimanale-5 libro mono');
assert.ok(pdf5.ascii.includes('/BaseFont /Courier-Bold'), 'Expected Courier-Bold font in mono PDF');
assert.ok(pdf5.ascii.includes('(NOTE SETTIMANA) Tj'), 'Expected NOTE SETTIMANA column header');
assert.ok(pdf5.ascii.includes('(STUDIO ROSSI S.R.L.) Tj'), 'Expected companyName on Cover page');

// D. giornaliera (1 week = 6 pages, 1 day per page)
const dailyWeek = calendar.alignPeriodToWeeks('2026-11-16', '2026-11-21', 'giornaliera');
const dailyPages = calendar.buildDocumentPages(dailyWeek.weeks, { ...baseCfg, agendaType: 'giornaliera' });
assert.equal(dailyPages.length, 6);
assert.equal(dailyPages[0].columns.length, 1);
const dailyPdf = pdfEngine.generateAgendaPdf(dailyPages, { ...baseCfg, agendaType: 'giornaliera' });
verifyPdfStructure(dailyPdf.ascii, 6, 'giornaliera 1 week');
assert.equal((dailyPdf.ascii.match(/\(08:00\) Tj/g) || []).length, 6);

// E. Single-line day headers (inline-num-first & inline-day-first, left/center/right)
const inlineNumCfg = {
  ...baseCfg,
  dayHeaderLayout: 'inline-num-first',
  dayHeaderAlign: 'right'
};
const inlineNumLayout = themes.computeLayout(inlineNumCfg, 1, 3);
assert.equal(inlineNumLayout.dayHeaderLayout, 'inline-num-first');
assert.equal(inlineNumLayout.dayHeaderAlign, 'right');
assert.ok(inlineNumLayout.dayHeaderH < oddLayout.dayHeaderH, '1-line header should be more compact than 2-line');
const inlineNumPdf = pdfEngine.generateAgendaPdf(frPages, inlineNumCfg);
verifyPdfStructure(inlineNumPdf.ascii, 8, 'inline-num-first right');
assert.ok(inlineNumPdf.ascii.includes('(LUNED\\314) Tj'), 'Missing LUNEDI in inline-num-first PDF');

const inlineDayCfg = {
  ...baseCfg,
  dayHeaderLayout: 'inline-day-first',
  dayHeaderAlign: 'left'
};
const inlineDayPdf = pdfEngine.generateAgendaPdf(frPages, inlineDayCfg);
verifyPdfStructure(inlineDayPdf.ascii, 8, 'inline-day-first left');

console.log(
  `ALL CHECKS PASSED! Verified: 4 agenda types, custom colors, 3 font families, 1-line/2-line aligned headers (${oddLayout.rowH.toFixed(2)} mm / ${inlineNumLayout.rowH.toFixed(2)} mm), company branding, PDFs (8p, 2p, 4p, 6p).`
);
