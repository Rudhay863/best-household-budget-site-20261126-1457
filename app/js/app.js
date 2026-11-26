// app.js — boot, hash routing, and wiring for every control on the site.

import {
  addGoal,
  addToGoal,
  addTransaction,
  currentMonth,
  deleteTransaction,
  setBudget,
  setMonth,
  monthKeys,
  state,
  updateTransaction,
} from './store.js';
import { dashboardView, transactionsView, budgetsView, goalsView, reportsView, navHtml, monthSwitcherHtml, reportChartData } from './views.js';
import { drawBarChart, drawTrendChart } from './charts.js';

const viewRoot = document.getElementById('view');
const navRoot = document.getElementById('nav');
const monthRoot = document.getElementById('month-switcher');

const filter = { query: '', category: '', showForm: false, editing: '' };

function route() {
  return window.location.hash.replace(/^#/, '') || '/';
}

function render() {
  const path = route();
  const page = path === '/' ? 'dashboard' : path.slice(1);
  const active = path === '/' ? '#/' : `#${path}`;
  navRoot.innerHTML = navHtml(active);
  monthRoot.innerHTML = monthSwitcherHtml();

  if (path === '/') {
    viewRoot.innerHTML = dashboardView();
  } else if (path === '/transactions') {
    viewRoot.innerHTML = transactionsView(filter);
    wireTransactions();
  } else if (path === '/budgets') {
    viewRoot.innerHTML = budgetsView();
    wireBudgets();
  } else if (path === '/goals') {
    viewRoot.innerHTML = goalsView();
    wireGoals();
  } else if (path === '/reports') {
    viewRoot.innerHTML = reportsView();
    const data = reportChartData();
    const trend = document.getElementById('trend-chart');
    if (trend) drawTrendChart(trend, data.months);
    const cats = document.getElementById('category-chart');
    if (cats) drawBarChart(cats, data.rows);
  } else {
    viewRoot.innerHTML = dashboardView();
  }
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      filter.showForm = false;
      filter.editing = '';
    });
  });
}

function wireTransactions() {
  const form = document.getElementById('tx-form');
  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const tx = {
        date: String(data.get('date')),
        merchant: String(data.get('merchant')).trim(),
        category: String(data.get('category')),
        amount: Math.round(Number(data.get('amount'))),
        note: String(data.get('note') || '').trim(),
      };
      if (!tx.merchant || !tx.amount || tx.amount <= 0) return;
      const editingId = form.dataset.editing;
      if (editingId) updateTransaction(editingId, tx);
      else addTransaction(tx);
      filter.showForm = false;
      filter.editing = '';
      render();
    });
  }
  const search = document.getElementById('tx-search');
  if (search) {
    search.addEventListener('input', () => {
      filter.query = search.value;
      const pos = search.selectionStart;
      render();
      const again = document.getElementById('tx-search');
      if (again) {
        again.focus();
        again.setSelectionRange(pos, pos);
      }
    });
  }
  const category = document.getElementById('tx-category');
  if (category) {
    category.addEventListener('change', () => {
      filter.category = category.value;
      render();
    });
  }
}

function wireBudgets() {
  document.querySelectorAll('.budget-form').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const amount = Number(new FormData(form).get('budget'));
      setBudget(form.dataset.category, amount);
      render();
    });
  });
}

function wireGoals() {
  document.querySelectorAll('.goal-form').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const amount = Number(new FormData(form).get('funds'));
      if (amount > 0) addToGoal(form.dataset.goal, amount);
      render();
    });
  });
  const newGoal = document.getElementById('new-goal-form');
  if (newGoal) {
    newGoal.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(newGoal);
      const name = String(data.get('name')).trim();
      const target = Number(data.get('target'));
      if (name && target > 0) {
        addGoal(name, target);
        render();
      }
    });
  }
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  if (action === 'month-prev' || action === 'month-next') {
    const keys = monthKeys();
    const index = keys.indexOf(state.month);
    const next = action === 'month-prev' ? keys[index - 1] : keys[index + 1];
    if (next) {
      setMonth(next);
      render();
    }
  } else if (action === 'add-from-dashboard') {
    filter.showForm = true;
    filter.editing = '';
    window.location.hash = '#/transactions';
    render();
  } else if (action === 'show-add-form') {
    filter.showForm = true;
    filter.editing = '';
    render();
    const first = document.querySelector('#tx-form input');
    if (first) first.focus();
  } else if (action === 'hide-form') {
    filter.showForm = false;
    filter.editing = '';
    render();
  } else if (action === 'edit-tx') {
    filter.editing = button.dataset.id;
    filter.showForm = true;
    render();
    const first = document.querySelector('#tx-form input');
    if (first) first.focus();
  } else if (action === 'delete-tx') {
    const month = currentMonth();
    const tx = month.transactions.find((t) => t.id === button.dataset.id);
    if (tx && window.confirm(`Delete "${tx.merchant}" (${tx.amount.toLocaleString('id-ID')} rupiah)?`)) {
      deleteTransaction(button.dataset.id);
      render();
    }
  }
});

document.getElementById('reset-data').addEventListener('click', () => {
  if (window.confirm('Reset all budgets, transactions and goals to the original November figures?')) {
    localStorage.removeItem('rumah-kenanga-budget-v1');
    window.location.hash = '#/';
    window.location.reload();
  }
});

window.addEventListener('hashchange', render);
render();
