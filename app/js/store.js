// store.js — household state: loads the seed ledger, keeps edits in
// localStorage, and answers every total the views need.

import { CATEGORIES, GOALS, HOUSEHOLD, MONTHS } from './data.js';

const STORAGE_KEY = 'rumah-kenanga-budget-v1';

function seedState() {
  const months = {};
  for (const m of MONTHS) {
    months[m.key] = {
      key: m.key,
      label: m.label,
      income: m.income.map((row) => ({ ...row })),
      transactions: m.transactions.map(([day, merchant, category, amount, note], i) => ({
        id: `${m.key}-${i + 1}`,
        date: `${m.key}-${String(day).padStart(2, '0')}`,
        merchant,
        category,
        amount,
        note: note || '',
      })),
    };
  }
  return {
    budgets: Object.fromEntries(CATEGORIES.map((c) => [c.id, c.budget])),
    months,
    goals: GOALS.map((g) => ({ ...g })),
    month: '2026-11',
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.months || !parsed.months['2026-11']) return seedState();
    return parsed;
  } catch (err) {
    return seedState();
  }
}

export const state = loadState();

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    // Storage full or blocked: the in-memory state still works for this visit.
  }
}

export function resetState() {
  const fresh = seedState();
  state.budgets = fresh.budgets;
  state.months = fresh.months;
  state.goals = fresh.goals;
  state.month = fresh.month;
  saveState();
}

export function monthKeys() {
  return Object.keys(state.months).sort();
}

export function currentMonth() {
  return state.months[state.month];
}

export function setMonth(key) {
  if (state.months[key]) {
    state.month = key;
    saveState();
  }
}

export function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) || { id, label: id, color: '#666666' };
}

export function incomeTotal(month) {
  return month.income.reduce((sum, row) => sum + row.amount, 0);
}

export function spentTotal(month) {
  return month.transactions.reduce((sum, t) => sum + t.amount, 0);
}

export function spentByCategory(month) {
  const totals = {};
  for (const c of CATEGORIES) totals[c.id] = 0;
  for (const t of month.transactions) {
    if (totals[t.category] === undefined) totals[t.category] = 0;
    totals[t.category] += t.amount;
  }
  return totals;
}

export function addTransaction(tx) {
  const month = currentMonth();
  const id = `${state.month}-${Date.now().toString(36)}`;
  month.transactions.push({ id, ...tx });
  month.transactions.sort((a, b) => a.date.localeCompare(b.date));
  saveState();
  return id;
}

export function updateTransaction(id, patch) {
  const month = currentMonth();
  const tx = month.transactions.find((t) => t.id === id);
  if (!tx) return false;
  Object.assign(tx, patch);
  month.transactions.sort((a, b) => a.date.localeCompare(b.date));
  saveState();
  return true;
}

export function deleteTransaction(id) {
  const month = currentMonth();
  const index = month.transactions.findIndex((t) => t.id === id);
  if (index < 0) return false;
  month.transactions.splice(index, 1);
  saveState();
  return true;
}

export function setBudget(categoryId, amount) {
  state.budgets[categoryId] = Math.max(0, Math.round(amount) || 0);
  saveState();
}

export function addToGoal(goalId, amount) {
  const goal = state.goals.find((g) => g.id === goalId);
  if (!goal) return false;
  goal.saved = Math.min(goal.target, goal.saved + Math.max(0, Math.round(amount) || 0));
  saveState();
  return true;
}

export function addGoal(name, target) {
  const id = `goal-${Date.now().toString(36)}`;
  state.goals.push({ id, name, target: Math.max(1, Math.round(target) || 1), saved: 0, note: '' });
  saveState();
  return id;
}

export function topMerchants(month, limit) {
  const totals = new Map();
  for (const t of month.transactions) {
    totals.set(t.merchant, (totals.get(t.merchant) || 0) + t.amount);
  }
  return [...totals.entries()]
    .map(([merchant, amount]) => ({ merchant, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit);
}

export function formatMoney(amount) {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export function formatShort(amount) {
  if (amount >= 1000000) return `Rp ${(amount / 1000000).toFixed(1)} jt`;
  if (amount >= 1000) return `Rp ${Math.round(amount / 1000)} rb`;
  return formatMoney(amount);
}

export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${day} ${names[month - 1]} ${year}`;
}

export function householdName() {
  return HOUSEHOLD.name;
}

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
