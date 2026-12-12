const SHEET_NAME = 'Log';
const TZ = 'Asia/Kolkata';

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || body.key !== secret) return reply({ ok: false, error: 'unauthorized' });
    if (body.action === 'list') return reply({ ok: true, rows: listRows() });

    const p = parse(body.text);
    if (p.error) return reply({ ok: false, error: p.error });

    const lock = LockService.getScriptLock();
    lock.waitLock(10000); // throws on timeout -> caught below
    try {
      const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
      if (!sh) throw new Error('sheet "' + SHEET_NAME + '" not found');
      const now = new Date();
      sh.appendRow([now, p.amount, safe(p.type), safe(p.notes)]);
      SpreadsheetApp.flush();
      const t = totals(sh, now);
      return reply({ ok: true, amount: p.amount, type: p.type, notes: p.notes, today: t.today, month: t.month });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return reply({ ok: false, error: String((err && err.message) || err) });
  }
}

// First number = amount (optional ₹ / Rs prefix, commas, max 2 decimals). Then: type, notes.
function parse(text) {
  text = String(text == null ? '' : text).trim();
  const m = text.match(/(?:₹|\brs\.?)?\s*(\d+(?:,\d+)*)(?:\.(\d+))?/i);
  if (!m) return { error: 'no amount found' };
  if (m[2] && m[2].length > 2) return { error: 'max 2 decimals' };
  const amount = Number(m[1].replace(/,/g, '') + (m[2] ? '.' + m[2] : ''));
  if (!(amount > 0)) return { error: 'amount must be > 0' };
  const words = (text.slice(0, m.index) + ' ' + text.slice(m.index + m[0].length))
    .replace(/^[\s,]+/, '')
    .split(/\s+/)
    .filter(String);
  // "250 lunch with team" -> type lunch, notes "with team"
  return { amount: amount, type: words[0] || '', notes: words.slice(1).join(' ') };
}

// Sums Amount for today and for this calendar month, both in IST.
function totals(sh, now) {
  const day = Utilities.formatDate(now, TZ, 'yyyy-MM-dd');
  const month = day.slice(0, 7);
  const t = { today: 0, month: 0 };
  const last = sh.getLastRow();
  if (last < 2) return t;
  sh.getRange(2, 1, last - 1, 2).getValues().forEach(function (r) {
    if (!(r[0] instanceof Date)) return;
    const d = Utilities.formatDate(r[0], TZ, 'yyyy-MM-dd');
    const amt = Number(r[1]) || 0;
    if (d.slice(0, 7) === month) t.month += amt;
    if (d === day) t.today += amt;
  });
  t.today = Math.round(t.today * 100) / 100;
  t.month = Math.round(t.month * 100) / 100;
  return t;
}

// All rows for the dashboard: { ts (ISO), amount, type, notes }.
function listRows() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sh) throw new Error('sheet "' + SHEET_NAME + '" not found');
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 4).getValues()
    .filter(function (r) { return r[0] instanceof Date; })
    .map(function (r) {
      return { ts: r[0].toISOString(), amount: Number(r[1]) || 0, type: String(r[2]), notes: String(r[3]) };
    });
}

// Leading = + - @ would make Sheets treat the text as a formula.
function safe(s) {
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function testParse() {
  function eq(input, want) {
    const got = JSON.stringify(parse(input));
    if (got !== JSON.stringify(want)) {
      throw new Error('parse(' + JSON.stringify(input) + ') = ' + got + ', want ' + JSON.stringify(want));
    }
  }
  eq('250 lunch', { amount: 250, type: 'lunch', notes: '' });
  eq('250 lunch with team', { amount: 250, type: 'lunch', notes: 'with team' });
  eq('₹1,250.50 groceries', { amount: 1250.5, type: 'groceries', notes: '' });
  eq('Rs 40 chai', { amount: 40, type: 'chai', notes: '' });
  eq('Rs 40 chai with amit', { amount: 40, type: 'chai', notes: 'with amit' });
  eq('500', { amount: 500, type: '', notes: '' });
  eq('lunch', { error: 'no amount found' });
  eq('0 test', { error: 'amount must be > 0' });
  eq('99.999 x', { error: 'max 2 decimals' });
  Logger.log('testParse: all 9 passed');
}
