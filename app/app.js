import {
  parseAmount, sumCents, monthKey, totalsForMonth, spentByCategory,
  monthsPresent, formatUSD, monthLabel, daysBetween, todayStr,
} from './money.js';
import { seedState, HOUSEHOLD, CATEGORIES } from './data.js';

const STORE_KEY = 'rumahtangga-v1';
const MONTH = HOUSEHOLD.month; // The ledger month: November 2026.

const CATEGORY_COLORS = {
  'Housing': '#1b2a22',
  'Groceries': '#0e6b3a',
  'Transport': '#4a7a96',
  'Utilities': '#8a6100',
  'Dining out': '#b3261e',
  'Kids & school': '#6b4e9b',
  'Health': '#2e7d6b',
  'Fun & misc': '#c07a2a',
};

// ---------- state ----------

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions)) return seedState();
    return parsed;
  } catch {
    return seedState();
  }
}

let state = loadState();

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or unavailable: the page still works for this visit.
  }
}

function uid(prefix) {
  return prefix + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ---------- derived figures (one source of truth: state.transactions) ----------

function monthStats() {
  const { income, spent } = totalsForMonth(state.transactions, MONTH);
  const byCat = spentByCategory(state.transactions, MONTH);
  const setAside = sumCents(state.contributions.filter((c) => monthKey(c.date) === MONTH));
  const left = income - spent - setAside;
  const budgetTotal = sumCents(Object.values(state.budgets));
  const savingsRate = income > 0 ? Math.round((left / income) * 1000) / 10 : 0;
  return { income, spent, setAside, left, byCat, budgetTotal, savingsRate };
}

function billStatus(bill) {
  if (bill.paid) return { kind: 'paid', label: 'Paid' };
  const due = `2026-11-${String(bill.dueDay).padStart(2, '0')}`;
  const diff = daysBetween(todayStr(), due);
  if (diff < 0) return { kind: 'over', label: `Overdue by ${-diff} day${-diff === 1 ? '' : 's'}` };
  if (diff === 0) return { kind: 'due', label: 'Due today' };
  return { kind: 'due', label: `Due in ${diff} day${diff === 1 ? '' : 's'}` };
}

// ---------- routing ----------

const ROUTES = ['', 'budget', 'transactions', 'bills', 'goals', 'reports', 'about'];

function currentRoute() {
  const hash = location.hash.replace(/^#\/?/, '');
  return ROUTES.includes(hash) ? hash : '';
}

function render() {
  const route = currentRoute();
  document.querySelectorAll('.nav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.route === route);
  });
  const app = document.getElementById('app');
  const views = {
    '': renderDashboard,
    'budget': renderBudget,
    'transactions': renderTransactions,
    'bills': renderBills,
    'goals': renderGoals,
    'reports': renderReports,
    'about': renderAbout,
  };
  app.innerHTML = (views[route] || renderDashboard)();
  renderSideSummary();
  window.scrollTo(0, 0);
}

function renderSideSummary() {
  const s = monthStats();
  const el = document.getElementById('side-summary');
  if (!el) return;
  el.innerHTML =
    `<strong>${monthLabel(MONTH)}</strong><br>` +
    `Left this month: <strong>${formatUSD(s.left)}</strong><br>` +
    `Savings rate: <strong>${s.savingsRate}%</strong>`;
}

window.addEventListener('hashchange', render);

// ---------- shared bits ----------

function categoryBar(cat, spent, budget) {
  const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
  const remaining = budget - spent;
  const over = remaining < 0;
  return `<div class="bar-row">
    <div class="bar-head"><span>${esc(cat)}</span>
      <span class="bar-amount">${formatUSD(spent)} of ${formatUSD(budget)}</span></div>
    <div class="bar-track"><div class="bar-fill${over ? ' over' : ''}" style="width:${pct}%"></div></div>
    <div class="bar-sub">${over ? `Over budget by ${formatUSD(-remaining)}` : `${formatUSD(remaining)} left · ${pct}% used`}</div>
  </div>`;
}

function goalBar(goal) {
  const pct = goal.targetCents > 0 ? Math.min(100, Math.round((goal.savedCents / goal.targetCents) * 100)) : 0;
  const remaining = goal.targetCents - goal.savedCents;
  return `<div class="bar-row">
    <div class="bar-head"><span>${esc(goal.name)}</span>
      <span class="bar-amount">${formatUSD(goal.savedCents)} saved of ${formatUSD(goal.targetCents)}</span></div>
    <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
    <div class="bar-sub">${remaining > 0 ? `${formatUSD(remaining)} to go · ${pct}% saved` : `Goal reached · ${pct}% saved`}</div>
  </div>`;
}

function upcomingBills() {
  const rows = state.bills
    .map((b) => ({ bill: b, status: billStatus(b) }))
    .filter(({ status }) => status.kind !== 'paid')
    .sort((a, b) => a.bill.dueDay - b.bill.dueDay);
  if (rows.length === 0) {
    return '<p class="muted">Every bill this month is paid. Nothing is due.</p>';
  }
  return rows.map(({ bill, status }) => `
    <div class="bill-row">
      <div><div class="bill-name">${esc(bill.name)}</div>
        <div class="bill-meta">Due Nov ${bill.dueDay} · ${esc(bill.category)}</div></div>
      <div class="bill-right">
        <span class="flag flag-${status.kind === 'over' ? 'over' : 'due'}">${esc(status.label)}</span>
        <span class="bill-amount">${formatUSD(bill.amountCents)}</span>
      </div>
    </div>`).join('');
}

// ---------- dashboard ----------

function renderDashboard() {
  const s = monthStats();
  const goalRows = state.goals.map((g) => goalBar(g)).join('');
  return `
  <h1 class="page-title">November 2026, at a glance</h1>
  <p class="page-sub">The Rivera household — ${esc(HOUSEHOLD.members)}. Every figure below
  is computed from this month's transactions, so the ledger always agrees with itself.</p>

  <div class="section">
    <div class="ledger">
      <div class="ledger-row"><span class="ledger-label">Money in</span>
        <span class="ledger-amount in">${formatUSD(s.income)}</span></div>
      <div class="ledger-row"><span class="ledger-label">Money out</span>
        <span class="ledger-amount">${formatUSD(s.spent)}</span></div>
      <div class="ledger-row"><span class="ledger-label">Set aside for goals</span>
        <span class="ledger-amount">${formatUSD(s.setAside)}</span></div>
      <div class="ledger-row total"><span class="ledger-label">Left this month</span>
        <span class="ledger-amount">${formatUSD(s.left)}</span></div>
    </div>
    <p class="ledger-note">Savings rate ${s.savingsRate}% of income.
    Budgeted ${formatUSD(s.budgetTotal)} of ${formatUSD(s.income)} income;
    ${formatUSD(s.income - s.budgetTotal)} is unbudgeted.</p>
  </div>

  <div class="cols">
    <div class="section">
      <h2 class="section-title">Spending by category</h2>
      ${CATEGORIES.map((c) => categoryBar(c, s.byCat[c] || 0, state.budgets[c] || 0)).join('')}
      <p style="margin:16px 0 0"><a href="#/budget">See the full budget table</a></p>
    </div>
    <div class="section">
      <h2 class="section-title">Bills still to pay</h2>
      ${upcomingBills()}
      <p style="margin:16px 0 0"><a href="#/bills">See all bills</a></p>
    </div>
  </div>

  <div class="section">
    <h2 class="section-title">Savings goals</h2>
    ${goalRows}
    <p style="margin:16px 0 0"><a href="#/goals">Add money to a goal</a> ·
    <button class="btn btn-small" data-action="add-tx" type="button">Add an expense</button></p>
  </div>`;
}

// ---------- budget ----------

function renderBudget() {
  const s = monthStats();
  const rows = CATEGORIES.map((cat) => {
    const budget = state.budgets[cat] || 0;
    const spent = s.byCat[cat] || 0;
    const remaining = budget - spent;
    const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
    return `<tr>
      <td>${esc(cat)}</td>
      <td class="amount" data-budget-cell="${esc(cat)}">${formatUSD(budget)}</td>
      <td class="amount">${formatUSD(spent)}</td>
      <td class="amount ${remaining < 0 ? 'over' : 'in'}">${formatUSD(remaining)}</td>
      <td style="min-width:140px"><div class="bar-track"><div class="bar-fill${remaining < 0 ? ' over' : ''}" style="width:${pct}%"></div></div></td>
      <td>${remaining < 0
        ? `<span class="flag flag-over">Over by ${formatUSD(-remaining)}</span>`
        : `<span class="flag flag-left">${formatUSD(remaining)} left</span>`}</td>
      <td><button class="btn btn-small btn-quiet" data-action="edit-budget" data-cat="${esc(cat)}" type="button">Edit</button></td>
    </tr>`;
  }).join('');
  return `
  <h1 class="page-title">Budget vs actual</h1>
  <p class="page-sub">What the household planned to spend in November, against what it
  actually spent. Edit any budget — the dashboard updates straight away.</p>
  <div class="section">
    <div class="table-wrap">
      <table>
        <thead><tr><th>Category</th><th class="amount">Budgeted</th><th class="amount">Spent</th>
        <th class="amount">Remaining</th><th>Progress</th><th>Status</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr class="row-total">
          <td>Total</td>
          <td class="amount">${formatUSD(s.budgetTotal)}</td>
          <td class="amount">${formatUSD(s.spent)}</td>
          <td class="amount">${formatUSD(s.budgetTotal - s.spent)}</td>
          <td></td><td></td><td></td>
        </tr></tfoot>
      </table>
    </div>
    <p class="muted small" style="margin:14px 0 0">Utilities is over budget by $7.00:
    the phone bill came in higher than planned. Everything else is inside its budget.</p>
  </div>`;
}

// ---------- transactions ----------

let txFilter = { category: 'all', month: MONTH, sort: 'date-desc' };

function visibleTransactions() {
  let list = state.transactions.slice();
  if (txFilter.category !== 'all') list = list.filter((t) => t.category === txFilter.category);
  if (txFilter.month !== 'all') list = list.filter((t) => monthKey(t.date) === txFilter.month);
  const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  if (txFilter.sort === 'date-desc') list.sort((a, b) => byDate(b, a));
  else if (txFilter.sort === 'date-asc') list.sort(byDate);
  else if (txFilter.sort === 'amount-desc') list.sort((a, b) => b.amountCents - a.amountCents);
  else if (txFilter.sort === 'amount-asc') list.sort((a, b) => a.amountCents - b.amountCents);
  return list;
}

function renderTransactions() {
  const months = monthsPresent(state.transactions);
  const list = visibleTransactions();
  const rows = list.map((t) => `<tr>
    <td>${esc(t.date)}</td>
    <td>${esc(t.desc)}${t.type === 'income' ? ' <span class="flag flag-left">Income</span>' : ''}</td>
    <td>${esc(t.category)}</td>
    <td class="amount ${t.type === 'income' ? 'in' : ''}">${t.type === 'income' ? '+' : '−'}${formatUSD(t.amountCents)}</td>
    <td>
      <button class="btn btn-small btn-quiet" data-action="edit-tx" data-id="${t.id}" type="button">Edit</button>
      <button class="btn btn-small btn-quiet" data-action="delete-tx" data-id="${t.id}" type="button">Delete</button>
    </td>
  </tr>`).join('');
  const visibleSpent = sumCents(list.filter((t) => t.type === 'expense'));
  const visibleIncome = sumCents(list.filter((t) => t.type === 'income'));
  return `
  <h1 class="page-title">Transactions</h1>
  <p class="page-sub">Every dollar in and out, in one list. Add, edit or delete a row —
  the dashboard, budget and reports all update from the same list.</p>
  <div class="section">
    <div class="toolbar">
      <div class="field">
        <label for="f-category">Category</label>
        <select id="f-category">
          <option value="all">All categories</option>
          ${CATEGORIES.map((c) => `<option value="${esc(c)}" ${txFilter.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
          <option value="Income" ${txFilter.category === 'Income' ? 'selected' : ''}>Income</option>
        </select>
      </div>
      <div class="field">
        <label for="f-month">Month</label>
        <select id="f-month">
          <option value="all" ${txFilter.month === 'all' ? 'selected' : ''}>All months</option>
          ${months.map((m) => `<option value="${m}" ${txFilter.month === m ? 'selected' : ''}>${monthLabel(m)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="f-sort">Sort by</label>
        <select id="f-sort">
          <option value="date-desc" ${txFilter.sort === 'date-desc' ? 'selected' : ''}>Newest first</option>
          <option value="date-asc" ${txFilter.sort === 'date-asc' ? 'selected' : ''}>Oldest first</option>
          <option value="amount-desc" ${txFilter.sort === 'amount-desc' ? 'selected' : ''}>Largest amount first</option>
          <option value="amount-asc" ${txFilter.sort === 'amount-asc' ? 'selected' : ''}>Smallest amount first</option>
        </select>
      </div>
      <button class="btn btn-primary" data-action="add-tx" type="button">Add expense</button>
      <button class="btn" data-action="export-csv" type="button">Export CSV</button>
    </div>
    ${list.length === 0 ? `
      <div class="empty">
        <p>No transactions match these filters.</p>
        <button class="btn" data-action="reset-filters" type="button">Show all transactions</button>
      </div>` : `
    <div class="table-wrap">
      <table>
        <thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="amount">Amount</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr class="row-total">
          <td colspan="3">Visible rows: ${list.length} — money in ${formatUSD(visibleIncome)}, money out ${formatUSD(visibleSpent)}</td>
          <td class="amount">${formatUSD(visibleIncome - visibleSpent)}</td>
          <td></td>
        </tr></tfoot>
      </table>
    </div>`}
  </div>`;
}

// ---------- bills ----------

function renderBills() {
  const totalDue = sumCents(state.bills);
  const paid = sumCents(state.bills.filter((b) => b.paid));
  const rows = [...state.bills]
    .sort((a, b) => a.dueDay - b.dueDay)
    .map((b) => {
      const status = billStatus(b);
      return `<div class="bill-row">
        <div><div class="bill-name">${esc(b.name)}</div>
          <div class="bill-meta">Due Nov ${b.dueDay} · ${esc(b.category)}${b.paid && b.paidDate ? ` · paid ${esc(b.paidDate)}` : ''}</div></div>
        <div class="bill-right">
          <span class="flag flag-${status.kind === 'paid' ? 'paid' : status.kind === 'over' ? 'over' : 'due'}">${esc(status.label)}</span>
          <span class="bill-amount">${formatUSD(b.amountCents)}</span>
          ${b.paid
            ? `<button class="btn btn-small btn-quiet" data-action="mark-unpaid" data-id="${b.id}" type="button">Mark unpaid</button>`
            : `<button class="btn btn-small btn-primary" data-action="mark-paid" data-id="${b.id}" type="button">Mark paid</button>`}
        </div>
      </div>`;
    }).join('');
  return `
  <h1 class="page-title">Bills &amp; recurring</h1>
  <p class="page-sub">The bills that come every month. Marking a bill paid records it as a
  transaction in November, so the dashboard and budget stay in step.</p>
  <div class="section">
    <div class="ledger" style="margin-bottom:16px">
      <div class="ledger-row"><span class="ledger-label">Due this month</span>
        <span class="ledger-amount">${formatUSD(totalDue)}</span></div>
      <div class="ledger-row"><span class="ledger-label">Paid so far</span>
        <span class="ledger-amount in">${formatUSD(paid)}</span></div>
      <div class="ledger-row total"><span class="ledger-label">Still to pay</span>
        <span class="ledger-amount">${formatUSD(totalDue - paid)}</span></div>
    </div>
    ${rows}
  </div>`;
}

// ---------- goals ----------

function renderGoals() {
  const s = monthStats();
  const cards = state.goals.map((g) => {
    const pct = g.targetCents > 0 ? Math.min(100, Math.round((g.savedCents / g.targetCents) * 100)) : 0;
    const remaining = g.targetCents - g.savedCents;
    return `<div class="goal">
      <div class="goal-head"><h3 class="goal-name">${esc(g.name)}</h3>
        <span class="bar-amount">${formatUSD(g.savedCents)} of ${formatUSD(g.targetCents)}</span></div>
      <p class="goal-note">${esc(g.note)} Monthly contribution: ${formatUSD(g.monthlyCents)}.</p>
      <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      <div class="goal-amounts"><span>${pct}% saved</span><span>${remaining > 0 ? `${formatUSD(remaining)} to go` : 'Goal reached'}</span></div>
      <div class="goal-add">
        <div class="field">
          <label for="goal-amt-${g.id}">Add money ($)</label>
          <input id="goal-amt-${g.id}" type="text" inputmode="decimal" placeholder="e.g. 50.00" autocomplete="off">
        </div>
        <button class="btn btn-primary" data-action="add-goal-money" data-id="${g.id}" type="button">Add money</button>
      </div>
      <p class="form-error" id="goal-err-${g.id}" role="alert" hidden></p>
    </div>`;
  }).join('');
  return `
  <h1 class="page-title">Savings goals</h1>
  <p class="page-sub">Three things the household is saving for. Adding money moves it out of
  this month's leftover (${formatUSD(s.left)} left) and into the goal.</p>
  <div class="section">${cards}</div>`;
}

// ---------- reports ----------

function donutSVG(byCat) {
  const total = sumCents(Object.values(byCat));
  const entries = CATEGORIES.map((c) => ({ cat: c, value: byCat[c] || 0 })).filter((e) => e.value > 0);
  if (total <= 0 || entries.length === 0) return '<p class="muted">No spending yet this month.</p>';
  const cx = 110, cy = 110, r = 88, inner = 52;
  let angle = -Math.PI / 2;
  const paths = entries.map(({ cat, value }) => {
    const frac = value / total;
    const a0 = angle;
    const a1 = angle + frac * Math.PI * 2;
    angle = a1;
    const large = frac > 0.5 ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const xi1 = cx + inner * Math.cos(a1), yi1 = cy + inner * Math.sin(a1);
    const xi0 = cx + inner * Math.cos(a0), yi0 = cy + inner * Math.sin(a0);
    return `<path d="M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} L ${xi1.toFixed(1)} ${yi1.toFixed(1)} A ${inner} ${inner} 0 ${large} 0 ${xi0.toFixed(1)} ${yi0.toFixed(1)} Z" fill="${CATEGORY_COLORS[cat]}"><title>${esc(cat)}: ${formatUSD(value)}</title></path>`;
  }).join('');
  return `<svg viewBox="0 0 220 220" width="220" height="220" role="img" aria-label="Spending by category, November 2026">
    ${paths}
    <text x="110" y="106" text-anchor="middle" font-size="17" font-weight="700" fill="#1b2a22">${formatUSD(total)}</text>
    <text x="110" y="126" text-anchor="middle" font-size="11" fill="#4a5a51">in November</text>
  </svg>`;
}

function trendSVG() {
  const months = [...state.history, {
    month: MONTH,
    incomeCents: totalsForMonth(state.transactions, MONTH).income,
    spentCents: totalsForMonth(state.transactions, MONTH).spent,
  }];
  const max = Math.max(...months.flatMap((m) => [m.incomeCents, m.spentCents]));
  const W = 520, H = 220, base = 190, top = 16;
  const groupW = W / months.length;
  const barW = 26;
  const bars = months.map((m, i) => {
    const x = i * groupW + (groupW - barW * 2 - 8) / 2;
    const ih = Math.round(((m.incomeCents / max) * (base - top)));
    const sh = Math.round(((m.spentCents / max) * (base - top)));
    const label = monthLabel(m.month).split(' ')[0].slice(0, 3);
    return `<rect x="${x.toFixed(0)}" y="${base - ih}" width="${barW}" height="${ih}" fill="#0e6b3a"><title>${monthLabel(m.month)} income ${formatUSD(m.incomeCents)}</title></rect>
    <rect x="${(x + barW + 8).toFixed(0)}" y="${base - sh}" width="${barW}" height="${sh}" fill="#1b2a22"><title>${monthLabel(m.month)} spent ${formatUSD(m.spentCents)}</title></rect>
    <text x="${(i * groupW + groupW / 2).toFixed(0)}" y="208" text-anchor="middle" font-size="11" fill="#4a5a51">${label}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} 220" width="100%" role="img" aria-label="Monthly income and spending, June to November 2026">
    <line x1="0" y1="${base}" x2="${W}" y2="${base}" stroke="#1b2a22" stroke-width="1.5"/>
    ${bars}
  </svg>
  <p class="small muted" style="margin:8px 0 0"><span style="color:#0e6b3a">■</span> Money in &nbsp; <span style="color:#1b2a22">■</span> Money out &nbsp;·&nbsp; June–October are the household's recorded monthly totals; November is computed live from the transaction list.</p>`;
}

function renderReports() {
  const s = monthStats();
  const entries = CATEGORIES
    .map((c) => ({ cat: c, value: s.byCat[c] || 0 }))
    .sort((a, b) => b.value - a.value);
  const top = entries[0];
  const topShare = s.spent > 0 ? Math.round((top.value / s.spent) * 1000) / 10 : 0;
  const legend = entries.map(({ cat, value }) => {
    const share = s.spent > 0 ? Math.round((value / s.spent) * 1000) / 10 : 0;
    return `<li><span><span class="swatch" style="background:${CATEGORY_COLORS[cat]}"></span>${esc(cat)}</span>
      <span class="num">${formatUSD(value)} · ${share}%</span></li>`;
  }).join('');
  return `
  <h1 class="page-title">Reports</h1>
  <p class="page-sub">Where November's money went, and how the last six months compare.
  Everything here is drawn from the same transaction list as the dashboard.</p>
  <div class="chart-grid">
    <div class="section">
      <h2 class="section-title">Spending by category</h2>
      ${donutSVG(s.byCat)}
      <ul class="legend">${legend}</ul>
    </div>
    <div class="section">
      <h2 class="section-title">Six months: money in vs money out</h2>
      ${trendSVG()}
    </div>
  </div>
  <div class="section" style="margin-top:20px">
    <h2 class="section-title">What stands out</h2>
    <p class="insight">${esc(top.cat)} is the biggest spend at ${formatUSD(top.value)} — ${topShare}% of all spending this month. Housing is rent, so the biggest flexible spend is groceries at ${formatUSD(s.byCat['Groceries'] || 0)}.</p>
    <p class="insight">Utilities is the only category over budget, by $7.00, after the phone bill came in higher than planned.</p>
    <p class="insight">November is the lowest-spending month since June — ${formatUSD(s.spent)} against a six-month average of ${formatUSD(Math.round((sumCents(state.history.map((h) => h.spentCents)) + s.spent) / 6))}.</p>
    <p style="margin:16px 0 0"><button class="btn" data-action="export-csv" type="button">Export transactions as CSV</button></p>
  </div>`;
}

// ---------- about ----------

function renderAbout() {
  const s = monthStats();
  return `
  <h1 class="page-title">About this ledger</h1>
  <p class="page-sub">What the figures are, how the math works, and where your data lives.</p>
  <div class="section">
    <h2 class="section-title">The household</h2>
    <dl class="kv">
      <dt>Family</dt><dd>${esc(HOUSEHOLD.members)}.</dd>
      <dt>Month</dt><dd>${monthLabel(MONTH)}.</dd>
      <dt>Income</dt><dd>Maya's salary ($4,850.00, Nov 1) and Daniel's part-time shifts ($1,240.00, Nov 15) — ${formatUSD(s.income)} in total.</dd>
      <dt>Spending</dt><dd>${state.transactions.filter((t) => t.type === 'expense').length} expense transactions across ${CATEGORIES.length} categories, ${formatUSD(s.spent)} in total.</dd>
      <dt>Bills</dt><dd>6 recurring bills; ${formatUSD(sumCents(state.bills.filter((b) => b.paid)))} paid, ${formatUSD(sumCents(state.bills.filter((b) => !b.paid)))} still to pay.</dd>
    </dl>
  </div>
  <div class="section">
    <h2 class="section-title">How the math works</h2>
    <p>Every amount is stored as whole cents, so adding a column never drifts by a
    stray cent. Amounts are rounded to cents once, when you type them in — never
    in the middle of a sum. The dashboard, the budget table, the reports and the
    CSV export all read the same transaction list, so they cannot disagree with
    each other. Marking a bill paid writes a transaction for it; adding money to a
    goal moves it out of the month's leftover.</p>
    <p class="muted">This is a household tool, not financial advice. It does not tell you
    what to buy, sell or invest in.</p>
  </div>
  <div class="section">
    <h2 class="section-title">Your data</h2>
    <p>Everything you add, edit or delete is stored only in this browser's local
    storage, on this device. Nothing is sent anywhere — the site makes no network
    requests at all. Clearing your browser data clears the ledger.</p>
    <p>
      <button class="btn" data-action="reset-sample" type="button">Restore sample data</button>
      <button class="btn btn-danger" data-action="clear-all" type="button">Clear everything</button>
    </p>
    <p class="muted small">Restoring the sample data replaces your changes with the Rivera
    household's November figures. Clearing everything empties the transaction list;
    budgets and goals stay as they are.</p>
  </div>`;
}

// ---------- transaction dialog ----------

let editingId = null;

function openTxDialog(tx) {
  const dlg = document.getElementById('tx-dialog');
  const form = document.getElementById('tx-form');
  const err = document.getElementById('tx-error');
  err.hidden = true;
  editingId = tx ? tx.id : null;
  document.getElementById('tx-dialog-title').textContent = tx ? 'Edit transaction' : 'Add a transaction';
  document.getElementById('tx-desc').value = tx ? tx.desc : '';
  document.getElementById('tx-amount').value = tx ? (tx.amountCents / 100).toFixed(2) : '';
  document.getElementById('tx-date').value = tx ? tx.date : todayStr();
  const catSel = document.getElementById('tx-category');
  catSel.innerHTML = [...CATEGORIES, 'Income'].map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  catSel.value = tx ? tx.category : 'Groceries';
  document.getElementById('tx-type').value = tx ? tx.type : 'expense';
  dlg.showModal();
}

function closeTxDialog() {
  document.getElementById('tx-dialog').close();
}

document.getElementById('tx-cancel').addEventListener('click', closeTxDialog);

document.getElementById('tx-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const err = document.getElementById('tx-error');
  const desc = document.getElementById('tx-desc').value.trim();
  const amount = parseAmount(document.getElementById('tx-amount').value);
  const date = document.getElementById('tx-date').value;
  const category = document.getElementById('tx-category').value;
  const type = document.getElementById('tx-type').value;
  if (!desc) { err.textContent = 'Please say what it was.'; err.hidden = false; return; }
  if (!Number.isFinite(amount) || amount <= 0) { err.textContent = 'Please enter an amount above $0, like 42.60.'; err.hidden = false; return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { err.textContent = 'Please pick a date.'; err.hidden = false; return; }
  if (editingId) {
    const tx = state.transactions.find((t) => t.id === editingId);
    if (tx) Object.assign(tx, { desc, amountCents: amount, date, category, type });
  } else {
    state.transactions.push({ id: uid('u'), date, desc, category, amountCents: amount, type });
  }
  save();
  closeTxDialog();
  render();
});

// ---------- confirm dialog ----------

let confirmAction = null;

function askConfirm(text, action) {
  document.getElementById('confirm-text').textContent = text;
  confirmAction = action;
  document.getElementById('confirm-dialog').showModal();
}

document.getElementById('confirm-cancel').addEventListener('click', () => {
  document.getElementById('confirm-dialog').close();
});
document.getElementById('confirm-ok').addEventListener('click', () => {
  document.getElementById('confirm-dialog').close();
  if (confirmAction) { const fn = confirmAction; confirmAction = null; fn(); }
});

// ---------- CSV export ----------

function exportCSV(rows, filename) {
  const escCell = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [['Date', 'Description', 'Category', 'Type', 'Amount ($)'].map(escCell).join(',')];
  for (const t of rows) {
    lines.push([t.date, t.desc, t.category, t.type, (t.amountCents / 100).toFixed(2)].map(escCell).join(','));
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- actions (event delegation) ----------

document.getElementById('app').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;

  if (action === 'add-tx') openTxDialog(null);
  else if (action === 'edit-tx') {
    const tx = state.transactions.find((t) => t.id === id);
    if (tx) openTxDialog(tx);
  } else if (action === 'delete-tx') {
    const tx = state.transactions.find((t) => t.id === id);
    if (!tx) return;
    askConfirm(`Delete "${tx.desc}" (${formatUSD(tx.amountCents)})? This cannot be undone.`, () => {
      state.transactions = state.transactions.filter((t) => t.id !== id);
      // A deleted bill transaction unlinks the bill.
      for (const b of state.bills) {
        if (b.transactionId === id) { b.transactionId = null; b.paid = false; b.paidDate = null; }
      }
      save();
      render();
    });
  } else if (action === 'edit-budget') {
    const cat = btn.dataset.cat;
    const cell = document.querySelector(`[data-budget-cell="${CSS.escape(cat)}"]`);
    if (!cell || cell.querySelector('input')) return;
    const current = (state.budgets[cat] / 100).toFixed(2);
    cell.innerHTML = `<input type="text" inputmode="decimal" value="${current}" aria-label="Budget for ${esc(cat)}" style="width:110px;text-align:right;font:inherit;padding:4px 6px">`;
    const input = cell.querySelector('input');
    input.focus();
    input.select();
    const commit = (ok) => {
      if (ok) {
        const value = parseAmount(input.value);
        if (Number.isFinite(value) && value >= 0) {
          state.budgets[cat] = value;
          save();
        }
      }
      render();
    };
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') commit(true);
      if (ev.key === 'Escape') commit(false);
    });
    input.addEventListener('blur', () => commit(true));
  } else if (action === 'mark-paid') {
    const bill = state.bills.find((b) => b.id === id);
    if (!bill || bill.paid) return;
    const tx = {
      id: uid('u'), date: todayStr(), desc: bill.name,
      category: bill.category, amountCents: bill.amountCents, type: 'expense',
    };
    state.transactions.push(tx);
    bill.paid = true;
    bill.paidDate = todayStr();
    bill.transactionId = tx.id;
    save();
    render();
  } else if (action === 'mark-unpaid') {
    const bill = state.bills.find((b) => b.id === id);
    if (!bill || !bill.paid) return;
    if (bill.transactionId) {
      state.transactions = state.transactions.filter((t) => t.id !== bill.transactionId);
    }
    bill.paid = false;
    bill.paidDate = null;
    bill.transactionId = null;
    save();
    render();
  } else if (action === 'add-goal-money') {
    const goal = state.goals.find((g) => g.id === id);
    if (!goal) return;
    const input = document.getElementById(`goal-amt-${id}`);
    const errEl = document.getElementById(`goal-err-${id}`);
    const amount = parseAmount(input.value);
    const s = monthStats();
    if (!Number.isFinite(amount) || amount <= 0) {
      errEl.textContent = 'Please enter an amount above $0, like 50.00.';
      errEl.hidden = false;
      return;
    }
    if (amount > s.left) {
      errEl.textContent = `That is more than the ${formatUSD(s.left)} left this month.`;
      errEl.hidden = false;
      return;
    }
    goal.savedCents += amount;
    state.contributions.push({ id: uid('c'), goalId: id, date: todayStr(), amountCents: amount });
    save();
    render();
  } else if (action === 'export-csv') {
    exportCSV(visibleTransactions(), 'rumah-tangga-transactions.csv');
  } else if (action === 'reset-filters') {
    txFilter = { category: 'all', month: MONTH, sort: 'date-desc' };
    render();
  } else if (action === 'reset-sample') {
    askConfirm('Restore the sample data? Your changes will be replaced with the Rivera household\u2019s November figures.', () => {
      state = seedState();
      txFilter = { category: 'all', month: MONTH, sort: 'date-desc' };
      save();
      render();
    });
  } else if (action === 'clear-all') {
    askConfirm('Clear everything? This empties the transaction list and marks all bills unpaid. Budgets and goals stay as they are.', () => {
      state.transactions = [];
      state.contributions = [];
      for (const b of state.bills) { b.paid = false; b.paidDate = null; b.transactionId = null; }
      save();
      render();
    });
  }
});

document.getElementById('app').addEventListener('change', (e) => {
  if (e.target.id === 'f-category') { txFilter.category = e.target.value; render(); }
  if (e.target.id === 'f-month') { txFilter.month = e.target.value; render(); }
  if (e.target.id === 'f-sort') { txFilter.sort = e.target.value; render(); }
});

// ---------- boot ----------

render();
