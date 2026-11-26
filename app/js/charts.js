// charts.js — small hand-drawn charts: a horizontal bar chart on canvas
// and a donut chart as inline SVG. No library, no network.

export function drawBarChart(canvas, rows, options) {
  const opts = { value: (r) => r.value, label: (r) => r.label, color: (r) => r.color, ...options };
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  if (!rows.length) return;
  const max = Math.max(...rows.map(opts.value), 1);
  const labelWidth = 118;
  const barHeight = 20;
  const gap = 12;
  const barArea = width - labelWidth - 90;
  rows.forEach((row, i) => {
    const y = 8 + i * (barHeight + gap);
    const barWidth = Math.max(2, (opts.value(row) / max) * barArea);
    ctx.fillStyle = '#33413a';
    ctx.font = '12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(truncateLabel(opts.label(row), 17), 0, y + barHeight / 2);
    ctx.fillStyle = opts.color(row);
    roundRect(ctx, labelWidth, y, barWidth, barHeight, 5);
    ctx.fill();
    ctx.fillStyle = '#33413a';
    ctx.textAlign = 'left';
    ctx.fillText(shortMoney(opts.value(row)), labelWidth + barWidth + 8, y + barHeight / 2);
  });
  canvas.style.height = `${8 + rows.length * (barHeight + gap)}px`;
}

function truncateLabel(text, maxChars) {
  return text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
}

function shortMoney(amount) {
  if (amount >= 1000000) return `Rp ${(amount / 1000000).toFixed(1)} jt`;
  return `Rp ${Math.round(amount / 1000)} rb`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function donutSvg(segments, size) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = size / 2 - 14;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const arcs = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const frac = s.value / total;
      const dash = `${(frac * circumference).toFixed(1)} ${(circumference - frac * circumference).toFixed(1)}`;
      const dashOffset = (-offset * circumference).toFixed(1);
      offset += frac;
      return `<circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${s.color}" stroke-width="26" stroke-dasharray="${dash}" stroke-dashoffset="${dashOffset}" />`;
    })
    .join('');
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category chart">${arcs}</svg>`;
}

export function drawTrendChart(canvas, months) {
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  const max = Math.max(...months.flatMap((m) => [m.income, m.spent]), 1);
  const padLeft = 8;
  const padBottom = 26;
  const padTop = 12;
  const chartWidth = width - padLeft * 2;
  const chartHeight = height - padTop - padBottom;
  const groupWidth = chartWidth / months.length;
  const barWidth = Math.min(34, (groupWidth - 24) / 2);
  months.forEach((m, i) => {
    const x = padLeft + i * groupWidth + (groupWidth - barWidth * 2 - 8) / 2;
    const incomeHeight = (m.income / max) * chartHeight;
    const spentHeight = (m.spent / max) * chartHeight;
    ctx.fillStyle = '#1e5c46';
    roundRect(ctx, x, padTop + chartHeight - incomeHeight, barWidth, incomeHeight, 4);
    ctx.fill();
    ctx.fillStyle = '#c96f3f';
    roundRect(ctx, x + barWidth + 8, padTop + chartHeight - spentHeight, barWidth, spentHeight, 4);
    ctx.fill();
    ctx.fillStyle = '#33413a';
    ctx.font = '12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(m.label, padLeft + i * groupWidth + groupWidth / 2, height - 20);
  });
}
