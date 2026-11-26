// views.js — the five pages of the site. Each view returns HTML for the
// current month; app.js mounts it and wires the controls.

import { CATEGORIES } from './data.js';
import {
  addToGoal,
  currentMonth,
  escapeHtml,
  formatDate,
  formatMoney,
  formatShort,
  incomeTotal,
  monthKeys,
  spentByCategory,
  spentTotal,
  state,
  topMerchants,
} from './store.js';
import { donutSvg } from './charts.js';

const ICONS = {
  home: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" fill="currentColor"/></svg>',
  list: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h10v2H4z" fill="currentColor"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm4 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z" fill="currentColor"/></svg>',
  target: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" fill="currentColor"/></svg>',
  chart: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 20V10h3v10zm6.5 0V4h3v16zM17 20v-7h3v7z" fill="currentColor"/></svg>',
};

export function navHtml(active) {
  const links = [
    ['#/', 'Dashboard', ICONS.home],
    ['#/transactions', 'Transactions', ICONS.list],
    ['#/budgets', 'Budgets', ICONS.wallet],
    ['#/goals', 'Goals', ICONS.target],
    ['#/reports', 'Reports', ICONS.chart],
  ];
  return links
    .map(
      ([href, label, icon]) =>
        `<a class="nav-link${active === href ? ' active' : ''}" href="${href}">${icon}<span>${label}</span></a>`,
    )
    .join('');
}

export function monthSwitcherHtml() {
  const keys = monthKeys();
  const index = keys.indexOf(state.month);
  const prev = keys[index - 1];
  const next = keys[index + 1];
  return `<div class="month-switcher" role="group" aria-label="Choose month">
    <button type="button" data-action="month-prev" ${prev ? '' : 'disabled'} aria-label="Previous month">‹</button>
    <span class="month-label">${escapeHtml(currentMonth().label)}</span>
    <button type="button" data-action="month-next" ${next ? '' : 'disabled'} aria-label="Next month">›</button>
  </div>`;
}

function statCard(label, value, sub) {
  return `<div class="stat"><p class="stat-label">${label}</p><p class="stat-value">${value}</p><p class="stat-sub">${sub}</p></div>`;
}

export function dashboardView() {
  const month = currentMonth();
  const income = incomeTotal(month);
  const spent = spentTotal(month);
  const remaining = income - spent;
  const byCat = spentByCategory(month);
  const savingsRate = income > 0 ? Math.round(((byCat.savings || 0) / income) * 100) : 0;
  const topCats = CATEGORIES.map((c) => ({ ...c, spent: byCat[c.id] || 0 }))
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 6);
  const over = CATEGORIES.filter((c) => (byCat[c.id] || 0) > state.budgets[c.id] * 0.9)
    .sort((a, b) => (byCat[b.id] / state.budgets[b.id]) - (byCat[a.id] / state.budgets[a.id]));
  const recent = [...month.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  const goals = state.goals.slice(0, 2);

  return `
  <section class="hero">
    <div>
      <h1>Every rupiah has a job this month.</h1>
      <p class="lede">Income, spending, budgets and savings goals for the Kenanga household, in one place.</p>
    </div>
    <button type="button" class="btn primary" data-action="add-from-dashboard">Add a transaction</button>
  </section>

  <section class="stats" aria-label="Month summary">
    ${statCard('Income', formatMoney(income), `${month.income.length} sources this month`)}
    ${statCard('Spent', formatMoney(spent), `${month.transactions.length} transactions`)}
    ${statCard('Left over', formatMoney(remaining), remaining >= 0 ? 'under income' : 'over income')}
    ${statCard('Saved', formatMoney(byCat.savings || 0), `${savingsRate}% of income kept`)}
  </section>

  <div class="grid-two">
    <section class="panel" aria-label="Spending by category">
      <h2>Where the money went</h2>
      <div class="donut-wrap">
        <div class="donut">${donutSvg(topCats.map((c) => ({ value: c.spent, color: c.color })), 180)}</div>
        <ul class="legend">
          ${topCats.map((c) => `<li><span class="dot" style="background:${c.color}"></span><span class="legend-label">${c.label}</span><span class="legend-value">${formatShort(c.spent)}</span></li>`).join('')}
        </ul>
      </div>
      <p class="panel-foot"><a href="#/reports">See the full breakdown</a></p>
    </section>

    <section class="panel" aria-label="Budget watch">
      <h2>Budget watch</h2>
      ${over.length ? over.map((c) => {
        const spent = byCat[c.id] || 0;
        const budget = state.budgets[c.id];
        const pct = Math.round((spent / budget) * 100);
        return `<div class="watch-row">
          <div class="watch-head"><span>${c.label}</span><span>${pct}% of ${formatShort(budget)}</span></div>
          <div class="bar"><span class="${pct > 100 ? 'over' : 'near'}" style="width:${Math.min(pct, 100)}%"></span></div>
          <p class="watch-note">${spent > budget ? `${formatMoney(spent - budget)} over budget` : `${formatMoney(budget - spent)} left in this budget`}</p>
        </div>`;
      }).join('') : '<p class="empty-note">Every category is comfortably inside its budget this month.</p>'}
      <p class="panel-foot"><a href="#/budgets">Adjust budgets</a></p>
    </section>
  </div>

  <div class="grid-two">
    <section class="panel" aria-label="Recent transactions">
      <h2>Recent transactions</h2>
      <ul class="tx-list">
        ${recent.map((t) => `<li>
          <span class="tx-date">${formatDate(t.date)}</span>
          <span class="tx-main"><span class="tx-merchant">${escapeHtml(t.merchant)}</span><span class="tx-note">${escapeHtml(t.note)}</span></span>
          <span class="tx-amount">${formatMoney(t.amount)}</span>
        </li>`).join('')}
      </ul>
      <p class="panel-foot"><a href="#/transactions">See all ${month.transactions.length} transactions</a></p>
    </section>

    <section class="panel" aria-label="Savings goals">
      <h2>Savings goals</h2>
      ${goals.map((g) => {
        const pct = Math.round((g.saved / g.target) * 100);
        return `<div class="goal-mini">
          <div class="watch-head"><span>${escapeHtml(g.name)}</span><span>${pct}%</span></div>
          <div class="bar"><span style="width:${pct}%"></span></div>
          <p class="watch-note">${formatMoney(g.saved)} of ${formatMoney(g.target)}</p>
        </div>`;
      }).join('')}
      <p class="panel-foot"><a href="#/goals">Open all goals</a></p>
    </section>
  </div>`;
}

export function transactionsView(filter) {
  const month = currentMonth();
  const query = (filter.query || '').toLowerCase();
  const rows = [...month.transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((t) => (!filter.category || t.category === filter.category)
      && (!query || t.merchant.toLowerCase().includes(query) || (t.note || '').toLowerCase().includes(query)));
  const editing = filter.editing ? month.transactions.find((t) => t.id === filter.editing) : null;

  return `
  <section class="page-head">
    <div>
      <h1>Transactions</h1>
      <p class="lede">${month.transactions.length} transactions in ${escapeHtml(month.label)}.</p>
    </div>
    <button type="button" class="btn primary" data-action="show-add-form">Add transaction</button>
  </section>

  <form class="tx-form ${filter.showForm || editing ? '' : 'hidden'}" id="tx-form" data-editing="${editing ? editing.id : ''}">
    <h2>${editing ? 'Edit transaction' : 'New transaction'}</h2>
    <div class="form-grid">
      <label>Date<input type="date" name="date" required value="${editing ? editing.date : state.month + '-26'}"></label>
      <label>Merchant<input type="text" name="merchant" required maxlength="80" placeholder="e.g. Pasar Cihapit" value="${editing ? escapeHtml(editing.merchant) : ''}"></label>
      <label>Category
        <select name="category">
          ${CATEGORIES.map((c) => `<option value="${c.id}" ${editing && editing.category === c.id ? 'selected' : ''}>${c.label}</option>`).join('')}
        </select>
      </label>
      <label>Amount (Rp)<input type="number" name="amount" required min="1" step="1000" placeholder="250000" value="${editing ? editing.amount : ''}"></label>
      <label class="wide">Note<input type="text" name="note" maxlength="120" placeholder="What was this for?" value="${editing ? escapeHtml(editing.note) : ''}"></label>
    </div>
    <div class="form-actions">
      <button type="submit" class="btn primary">${editing ? 'Save changes' : 'Add transaction'}</button>
      <button type="button" class="btn" data-action="hide-form">Cancel</button>
    </div>
  </form>

  <div class="filters">
    <label class="search-label">Search<input type="search" id="tx-search" placeholder="Search merchant or note" value="${escapeHtml(filter.query || '')}" aria-label="Search transactions"></label>
    <label>Category
      <select id="tx-category">
        <option value="">All categories</option>
        ${CATEGORIES.map((c) => `<option value="${c.id}" ${filter.category === c.id ? 'selected' : ''}>${c.label}</option>`).join('')}
      </select>
    </label>
    <p class="filter-count">${rows.length} shown</p>
  </div>

  ${rows.length ? `<table class="tx-table">
    <thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th class="num">Amount</th><th><span class="visually-hidden">Actions</span></th></tr></thead>
    <tbody>
      ${rows.map((t) => `<tr>
        <td>${formatDate(t.date)}</td>
        <td><span class="tx-merchant">${escapeHtml(t.merchant)}</span>${t.note ? `<span class="tx-note">${escapeHtml(t.note)}</span>` : ''}</td>
        <td><span class="chip" style="border-color:${categoryColor(t.category)};color:${categoryColor(t.category)}">${categoryLabel(t.category)}</span></td>
        <td class="num">${formatMoney(t.amount)}</td>
        <td class="row-actions">
          <button type="button" class="link-btn" data-action="edit-tx" data-id="${t.id}">Edit</button>
          <button type="button" class="link-btn danger" data-action="delete-tx" data-id="${t.id}">Delete</button>
        </td>
      </tr>`).join('')}
    </tbody>
  </table>` : `<p class="empty-note">No transactions match this filter. Try clearing the search or choosing another category.</p>`}`;
}

function categoryLabel(id) {
  const c = CATEGORIES.find((x) => x.id === id);
  return c ? c.label : id;
}

function categoryColor(id) {
  const c = CATEGORIES.find((x) => x.id === id);
  return c ? c.color : '#666666';
}

export function budgetsView() {
  const month = currentMonth();
  const byCat = spentByCategory(month);
  const totalBudget = CATEGORIES.reduce((s, c) => s + state.budgets[c.id], 0);
  const totalSpent = spentTotal(month);

  return `
  <section class="page-head">
    <div>
      <h1>Budgets</h1>
      <p class="lede">Monthly limits per category. Change an amount and save it — it applies from this month on.</p>
    </div>
    <p class="budget-total">Total budget <strong>${formatMoney(totalBudget)}</strong> · spent <strong>${formatMoney(totalSpent)}</strong></p>
  </section>

  <div class="budget-grid">
    ${CATEGORIES.map((c) => {
      const spent = byCat[c.id] || 0;
      const budget = state.budgets[c.id];
      const pct = budget > 0 ? Math.round((spent / budget) * 100) : 0;
      const status = spent > budget ? 'over' : pct >= 90 ? 'near' : 'ok';
      return `<article class="panel budget-card">
        <div class="budget-head">
          <h2><span class="dot" style="background:${c.color}"></span>${c.label}</h2>
          <span class="budget-pct ${status}">${pct}%</span>
        </div>
        <p class="budget-figures"><strong>${formatMoney(spent)}</strong> of ${formatMoney(budget)}</p>
        <div class="bar"><span class="${status}" style="width:${Math.min(pct, 100)}%"></span></div>
        <p class="watch-note">${spent > budget ? `${formatMoney(spent - budget)} over budget` : `${formatMoney(budget - spent)} remaining`}</p>
        <form class="budget-form" data-category="${c.id}">
          <label>Monthly budget (Rp)<input type="number" name="budget" min="0" step="50000" value="${budget}" required></label>
          <button type="submit" class="btn">Save</button>
        </form>
      </article>`;
    }).join('')}
  </div>`;
}

export function goalsView() {
  return `
  <section class="page-head">
    <div>
      <h1>Savings goals</h1>
      <p class="lede">Money set aside for the things that matter. Add funds whenever there is spare cash.</p>
    </div>
  </section>

  <div class="budget-grid">
    ${state.goals.map((g) => {
      const pct = Math.round((g.saved / g.target) * 100);
      const left = g.target - g.saved;
      return `<article class="panel goal-card">
        <h2>${escapeHtml(g.name)}</h2>
        ${g.note ? `<p class="goal-note">${escapeHtml(g.note)}</p>` : ''}
        <p class="budget-figures"><strong>${formatMoney(g.saved)}</strong> of ${formatMoney(g.target)}</p>
        <div class="bar big"><span style="width:${pct}%"></span></div>
        <p class="watch-note">${pct}% funded · ${left > 0 ? `${formatMoney(left)} to go` : 'fully funded'}</p>
        <form class="goal-form" data-goal="${g.id}">
          <label>Add funds (Rp)<input type="number" name="funds" min="1000" step="1000" placeholder="100000" required></label>
          <button type="submit" class="btn">Add funds</button>
        </form>
      </article>`;
    }).join('')}
  </div>

  <section class="panel new-goal">
    <h2>Start a new goal</h2>
    <form id="new-goal-form" class="form-grid">
      <label>Goal name<input type="text" name="name" required maxlength="60" placeholder="e.g. New laptop"></label>
      <label>Target amount (Rp)<input type="number" name="target" required min="1000" step="100000" placeholder="5000000"></label>
      <button type="submit" class="btn primary">Create goal</button>
    </form>
  </section>`;
}

export function reportsView() {
  const month = currentMonth();
  const byCat = spentByCategory(month);
  const rows = CATEGORIES.map((c) => ({ label: c.label, value: byCat[c.id] || 0, color: c.color }))
    .sort((a, b) => b.value - a.value)
    .filter((r) => r.value > 0);
  const merchants = topMerchants(month, 5);
  const biggest = [...month.transactions].sort((a, b) => b.amount - a.amount)[0];
  const months = monthKeys().map((key) => {
    const m = state.months[key];
    return { label: m.label.split(' ')[0].slice(0, 3), income: incomeTotal(m), spent: spentTotal(m) };
  });

  return `
  <section class="page-head">
    <div>
      <h1>Reports</h1>
      <p class="lede">Three months of income against spending, and where this month's money went.</p>
    </div>
  </section>

  <div class="grid-two">
    <section class="panel">
      <h2>Income vs spending</h2>
      <canvas id="trend-chart" width="640" height="300" aria-label="Bar chart of income and spending for three months"></canvas>
      <p class="chart-legend"><span class="swatch income"></span>Income <span class="swatch spent"></span>Spent</p>
      <table class="month-table">
        <thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spent</th><th class="num">Left over</th></tr></thead>
        <tbody>
          ${months.map((m, i) => {
            const key = monthKeys()[i];
            const mm = state.months[key];
            return `<tr class="${key === state.month ? 'current' : ''}"><td>${escapeHtml(mm.label)}</td><td class="num">${formatMoney(m.income)}</td><td class="num">${formatMoney(m.spent)}</td><td class="num">${formatMoney(m.income - m.spent)}</td></tr>`;
          }).join('')}
        </tbody>
      </table>
    </section>

    <section class="panel">
      <h2>Spending by category — ${escapeHtml(month.label)}</h2>
      <canvas id="category-chart" width="640" height="360" aria-label="Bar chart of spending by category"></canvas>
    </section>
  </div>

  <div class="grid-two">
    <section class="panel">
      <h2>Top merchants this month</h2>
      <ol class="merchant-list">
        ${merchants.map((m, i) => `<li><span class="rank">${i + 1}</span><span class="merchant-name">${escapeHtml(m.merchant)}</span><span class="merchant-amount">${formatMoney(m.amount)}</span></li>`).join('')}
      </ol>
    </section>

    <section class="panel">
      <h2>Biggest single expense</h2>
      <p class="big-expense">${escapeHtml(biggest.merchant)}</p>
      <p class="big-amount">${formatMoney(biggest.amount)}</p>
      <p class="watch-note">${formatDate(biggest.date)} · ${categoryLabel(biggest.category)}${biggest.note ? ` · ${escapeHtml(biggest.note)}` : ''}</p>
      <p class="panel-foot"><a href="#/transactions">Review all transactions</a></p>
    </section>
  </div>`;
}

// Kept for the reports view's chart data; app.js reads it after mounting.
export function reportChartData() {
  const month = currentMonth();
  const byCat = spentByCategory(month);
  const rows = CATEGORIES.map((c) => ({ label: c.label, value: byCat[c.id] || 0, color: c.color }))
    .sort((a, b) => b.value - a.value)
    .filter((r) => r.value > 0);
  const months = monthKeys().map((key) => {
    const m = state.months[key];
    return { label: m.label.split(' ')[0].slice(0, 3), income: incomeTotal(m), spent: spentTotal(m) };
  });
  return { rows, months };
}

export { addToGoal };
