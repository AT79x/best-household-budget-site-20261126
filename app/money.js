// Money helpers for Rumah Tangga — DOM-free on purpose, so node --test can
// exercise them without a browser. Every amount is integer cents; rounding to
// cents happens once, at the parse boundary, never mid-sum.

/**
 * Parse a typed amount into integer cents.
 * Accepts "1234.56", "1,234.56", "1.234,56", "$45", "45", " 12,5 ".
 * Returns NaN for anything that is not a number.
 */
export function parseAmount(input) {
  if (typeof input === 'number') {
    return Number.isFinite(input) ? Math.round(input * 100) : NaN;
  }
  if (typeof input !== 'string') return NaN;
  let s = input.trim().replace(/[$€£¥\s]/g, '');
  if (s === '') return NaN;
  // A leading minus is allowed; anything else non-numeric rejects.
  const negative = s.startsWith('-');
  if (negative) s = s.slice(1);
  if (!/^[0-9.,]+$/.test(s)) return NaN;
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  let whole;
  if (lastDot !== -1 && lastComma !== -1) {
    // Both present: the last one is the decimal separator.
    if (lastDot > lastComma) {
      whole = s.slice(0, lastDot).replace(/,/g, '') + '.' + s.slice(lastDot + 1);
    } else {
      whole = s.slice(0, lastComma).replace(/\./g, '') + '.' + s.slice(lastComma + 1);
    }
  } else if (lastComma !== -1) {
    const after = s.slice(lastComma + 1);
    whole = after.length <= 2 ? s.slice(0, lastComma) + '.' + after : s.replace(/,/g, '');
  } else if (lastDot !== -1) {
    const after = s.slice(lastDot + 1);
    whole = after.length <= 2 ? s : s.replace(/\./g, '');
  } else {
    whole = s;
  }
  const value = Number(whole);
  if (!Number.isFinite(value)) return NaN;
  const cents = Math.round(value * 100);
  return negative ? -cents : cents;
}

/** Round a floating dollar value to integer cents (boundary only). */
export function toCents(dollars) {
  return Math.round(dollars * 100);
}

/** Sum integer cents, skipping rows whose amount is not a finite number. */
export function sumCents(rows) {
  let total = 0;
  for (const row of rows) {
    const cents = typeof row === 'number' ? row : row?.amountCents;
    if (Number.isFinite(cents)) total += Math.round(cents);
  }
  return total;
}

/** "2026-11-14" -> "2026-11". Anything else -> null. */
export function monthKey(dateStr) {
  if (typeof dateStr !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(dateStr);
  return m ? `${m[1]}-${m[2]}` : null;
}

/** Income and spending totals (cents) for one month. */
export function totalsForMonth(transactions, month) {
  let income = 0;
  let spent = 0;
  for (const t of transactions) {
    if (monthKey(t.date) !== month) continue;
    if (!Number.isFinite(t.amountCents)) continue;
    if (t.type === 'income') income += t.amountCents;
    else spent += t.amountCents;
  }
  return { income, spent };
}

/** Spending per category (cents) for one month, expense rows only. */
export function spentByCategory(transactions, month) {
  const out = {};
  for (const t of transactions) {
    if (t.type !== 'expense') continue;
    if (monthKey(t.date) !== month) continue;
    if (!Number.isFinite(t.amountCents)) continue;
    out[t.category] = (out[t.category] || 0) + t.amountCents;
  }
  return out;
}

/** All distinct months in the data, newest first ("2026-11"). */
export function monthsPresent(transactions) {
  const set = new Set();
  for (const t of transactions) {
    const k = monthKey(t.date);
    if (k) set.add(k);
  }
  return [...set].sort().reverse();
}

/** Format integer cents as "$1,234.56" (negative: "-$12.34"). */
export function formatUSD(cents) {
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const dollars = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, '0');
  const grouped = String(dollars).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}$${grouped}.${rest}`;
}

/** "2026-11" -> "November 2026". */
export function monthLabel(month) {
  const names = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const [y, m] = month.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return month;
  return `${names[m - 1]} ${y}`;
}

/** Whole days from dateA to dateB ("2026-11-18" -> "2026-11-27" is 9). */
export function daysBetween(a, b) {
  const pa = Date.parse(a + 'T00:00:00Z');
  const pb = Date.parse(b + 'T00:00:00Z');
  if (Number.isNaN(pa) || Number.isNaN(pb)) return NaN;
  return Math.round((pb - pa) / 86400000);
}

/** Today's date as "YYYY-MM-DD" in local time. */
export function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
