// Seed data for Rumah Tangga — the Rivera household, November 2026, USD.
// Every figure is fictional and original. All amounts are integer cents.
// The numbers reconcile: dashboard totals, budget table, reports and CSV all
// derive from this one transaction list (see BUILD.md for the arithmetic).

export const HOUSEHOLD = {
  name: 'Rivera household',
  members: 'Maya and Daniel Rivera, with Leo (9) and Ana (6)',
  month: '2026-11',
  currency: 'USD',
};

export const CATEGORIES = [
  'Housing',
  'Groceries',
  'Transport',
  'Utilities',
  'Dining out',
  'Kids & school',
  'Health',
  'Fun & misc',
];

// Monthly budget per category, in cents. Total: $3,980.00.
export const BUDGETS = {
  'Housing': 165000,
  'Groceries': 72000,
  'Transport': 38000,
  'Utilities': 31000,
  'Dining out': 24000,
  'Kids & school': 30000,
  'Health': 18000,
  'Fun & misc': 20000,
};

// 28 transactions. Income $6,090.00; spending $3,371.84.
// Per-category spending: Housing 1650.00, Groceries 596.20, Transport 199.70,
// Utilities 317.00, Dining out 159.05, Kids & school 192.30, Health 144.60,
// Fun & misc 112.99.
export const TRANSACTIONS = [
  { id: 't01', date: '2026-11-01', desc: 'Rent — Pine Court Apartments', category: 'Housing', amountCents: 165000, type: 'expense' },
  { id: 't02', date: '2026-11-01', desc: 'Maya Rivera — monthly salary', category: 'Income', amountCents: 485000, type: 'income' },
  { id: 't03', date: '2026-11-02', desc: 'Metro card top-up', category: 'Transport', amountCents: 3400, type: 'expense' },
  { id: 't04', date: '2026-11-03', desc: 'GreenMart groceries', category: 'Groceries', amountCents: 13240, type: 'expense' },
  { id: 't05', date: '2026-11-04', desc: 'School lunches — Lincoln Elementary', category: 'Kids & school', amountCents: 4500, type: 'expense' },
  { id: 't06', date: '2026-11-05', desc: 'Internet — NorthLink', category: 'Utilities', amountCents: 7900, type: 'expense' },
  { id: 't07', date: '2026-11-05', desc: 'Fuel — Shell on 5th', category: 'Transport', amountCents: 4800, type: 'expense' },
  { id: 't08', date: '2026-11-06', desc: 'Movie night — Cineplex', category: 'Fun & misc', amountCents: 3800, type: 'expense' },
  { id: 't09', date: '2026-11-07', desc: 'Dinner — Trattoria Alba', category: 'Dining out', amountCents: 4260, type: 'expense' },
  { id: 't10', date: '2026-11-08', desc: 'GreenMart groceries', category: 'Groceries', amountCents: 9875, type: 'expense' },
  { id: 't11', date: '2026-11-09', desc: 'Pharmacy — CVS', category: 'Health', amountCents: 2460, type: 'expense' },
  { id: 't12', date: '2026-11-10', desc: 'School books', category: 'Kids & school', amountCents: 6230, type: 'expense' },
  { id: 't13', date: '2026-11-11', desc: 'Parking — downtown garage', category: 'Transport', amountCents: 1850, type: 'expense' },
  { id: 't14', date: '2026-11-12', desc: 'Electric — City Power', category: 'Utilities', amountCents: 14200, type: 'expense' },
  { id: 't15', date: '2026-11-13', desc: 'Lunch — Banh Mi cart', category: 'Dining out', amountCents: 2840, type: 'expense' },
  { id: 't16', date: '2026-11-14', desc: 'GreenMart groceries', category: 'Groceries', amountCents: 15620, type: 'expense' },
  { id: 't17', date: '2026-11-15', desc: 'Daniel Rivera — part-time shifts', category: 'Income', amountCents: 124000, type: 'income' },
  { id: 't18', date: '2026-11-15', desc: 'Dentist — Dr. Patel', category: 'Health', amountCents: 12000, type: 'expense' },
  { id: 't19', date: '2026-11-16', desc: 'Fuel — Shell on 5th', category: 'Transport', amountCents: 5240, type: 'expense' },
  { id: 't20', date: '2026-11-17', desc: 'Soccer fee — Riverside Youth', category: 'Kids & school', amountCents: 8500, type: 'expense' },
  { id: 't21', date: '2026-11-19', desc: 'Dinner — Sushi Go', category: 'Dining out', amountCents: 5125, type: 'expense' },
  { id: 't22', date: '2026-11-20', desc: 'Phone — NorthLink Mobile', category: 'Utilities', amountCents: 9600, type: 'expense' },
  { id: 't23', date: '2026-11-21', desc: 'GreenMart groceries', category: 'Groceries', amountCents: 12155, type: 'expense' },
  { id: 't24', date: '2026-11-22', desc: 'Birthday gift for Ana', category: 'Fun & misc', amountCents: 4500, type: 'expense' },
  { id: 't25', date: '2026-11-23', desc: 'Lunch — taco truck', category: 'Dining out', amountCents: 3680, type: 'expense' },
  { id: 't26', date: '2026-11-24', desc: 'Fuel — Shell on 5th', category: 'Transport', amountCents: 4680, type: 'expense' },
  { id: 't27', date: '2026-11-25', desc: 'Board game — Toy Barn', category: 'Fun & misc', amountCents: 2999, type: 'expense' },
  { id: 't28', date: '2026-11-26', desc: 'GreenMart groceries', category: 'Groceries', amountCents: 8730, type: 'expense' },
];

// 6 recurring bills. Total due this month $2,043.00; paid $1,967.00;
// still to pay $76.00 (Water $58 overdue, Streaming $18 due Nov 28).
// A bill marked paid adds a transaction in the same month (same category).
export const BILLS = [
  { id: 'b1', name: 'Rent', category: 'Housing', amountCents: 165000, dueDay: 1, paid: true, paidDate: '2026-11-01', transactionId: 't01' },
  { id: 'b2', name: 'Internet — NorthLink', category: 'Utilities', amountCents: 7900, dueDay: 5, paid: true, paidDate: '2026-11-05', transactionId: 't06' },
  { id: 'b3', name: 'Electric — City Power', category: 'Utilities', amountCents: 14200, dueDay: 12, paid: true, paidDate: '2026-11-12', transactionId: 't14' },
  { id: 'b4', name: 'Phone — NorthLink Mobile', category: 'Utilities', amountCents: 9600, dueDay: 20, paid: true, paidDate: '2026-11-20', transactionId: 't22' },
  { id: 'b5', name: 'Water — City Water', category: 'Utilities', amountCents: 5800, dueDay: 18, paid: false, paidDate: null, transactionId: null },
  { id: 'b6', name: 'Streaming — River+', category: 'Fun & misc', amountCents: 1800, dueDay: 28, paid: false, paidDate: null, transactionId: null },
];

// 3 savings goals. "Saved" is cumulative; the monthly contribution is what
// the household sets aside each month. Contributions this month ($230) are in
// CONTRIBUTIONS and are subtracted from the month's leftover on the dashboard.
export const GOALS = [
  { id: 'g1', name: 'Emergency fund', targetCents: 500000, savedCents: 320000, monthlyCents: 15000, note: 'Six months of rent, for the unexpected.' },
  { id: 'g2', name: 'Summer trip', targetCents: 120000, savedCents: 64000, monthlyCents: 8000, note: 'A week at the coast in July.' },
  { id: 'g3', name: 'New bike for Leo', targetCents: 32000, savedCents: 18500, monthlyCents: 4000, note: 'Leo outgrew his old one in September.' },
];

export const CONTRIBUTIONS = [
  { id: 'c1', goalId: 'g1', date: '2026-11-10', amountCents: 15000 },
  { id: 'c2', goalId: 'g2', date: '2026-11-10', amountCents: 8000 },
];

// Recorded monthly totals, June–October 2026 (the household's own ledger).
// November is computed live from TRANSACTIONS, so the trend always agrees
// with the dashboard.
export const HISTORY = [
  { month: '2026-06', incomeCents: 580000, spentCents: 410000 },
  { month: '2026-07', incomeCents: 595000, spentCents: 395000 },
  { month: '2026-08', incomeCents: 610000, spentCents: 430000 },
  { month: '2026-09', incomeCents: 605000, spentCents: 380000 },
  { month: '2026-10', incomeCents: 615000, spentCents: 420000 },
];

export function seedState() {
  return {
    transactions: structuredClone(TRANSACTIONS),
    budgets: { ...BUDGETS },
    bills: structuredClone(BILLS),
    goals: structuredClone(GOALS),
    contributions: structuredClone(CONTRIBUTIONS),
    history: structuredClone(HISTORY),
  };
}
