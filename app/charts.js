// SVG charts, drawn by hand with no library and no network: every chart on
// the site is one of these two shapes.

import { escapeHtml, formatShort } from './format.js';

// Ranked horizontal bars. rows: [{label, value, href?, highlight?}].
// Values are shown at the end of each bar; the longest bar fills the track.
export function rankedBars(rows, { money = false, height = 26, gap = 8 } = {}) {
  const max = Math.max(...rows.map((r) => r.value));
  const width = 800;
  const labelWidth = 150;
  const valueWidth = 90;
  const barWidth = width - labelWidth - valueWidth;
  const totalHeight = rows.length * (height + gap) + gap;
  const bars = rows
    .map((r, i) => {
      const y = gap + i * (height + gap);
      const w = Math.max(2, (r.value / max) * barWidth);
      const label = `<text x="0" y="${y + height / 2 + 5}" class="chart-label">${escapeHtml(r.label)}</text>`;
      const rect = `<rect x="${labelWidth}" y="${y}" width="${w}" height="${height}" rx="3" class="${r.highlight ? 'bar-highlight' : 'bar'}"/>`;
      const val = `<text x="${labelWidth + w + 10}" y="${y + height / 2 + 5}" class="chart-value">${formatShort(r.value, money)}</text>`;
      const inner = label + rect + val;
      return r.href
        ? `<a href="${escapeHtml(r.href)}" class="chart-row">${inner}</a>`
        : `<g class="chart-row">${inner}</g>`;
    })
    .join('');
  return `<svg class="chart" viewBox="0 0 ${width} ${totalHeight}" role="img" aria-label="Ranked bar chart">${bars}</svg>`;
}

// One indicator, one country: value against the 24-country average and the
// highest value, as three labelled bars. Used on country pages.
export function valueAgainstPeers({ label, value, average, max, maxLabel, money }) {
  const rows = [
    { label, value, highlight: true },
    { label: '24-country average', value: average },
    { label: `Highest: ${maxLabel}`, value: max },
  ];
  return rankedBars(rows, { money, height: 24 });
}

// A thin inline bar for tables: value as a share of the column maximum.
export function miniBar(value, max) {
  const pct = Math.max(1.5, (value / max) * 100);
  return `<span class="mini-bar"><span style="width:${pct.toFixed(1)}%"></span></span>`;
}
