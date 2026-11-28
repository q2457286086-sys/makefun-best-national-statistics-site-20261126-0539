// HTML for every page, built from the World Bank figures in data.js.
// Every value is escaped before it goes into the page; every link works.

import { COUNTRIES, INDICATORS } from './data.js';
import { escapeHtml, formatCompact, formatFull, formatValue, formatValueWithYear } from './format.js';
import { miniBar, rankedBars, valueAgainstPeers } from './charts.js';

const INDICATOR_CODES = Object.keys(INDICATORS);
const POP = 'SP.POP.TOTL';
const GDP = 'NY.GDP.MKTP.CD';
const GDPCAP = 'NY.GDP.PCAP.CD';

function valueOf(country, indicator) {
  const entry = country.v[indicator];
  return entry ? entry[0] : null;
}

function rankOf(country, indicator) {
  const ranked = COUNTRIES.filter((c) => valueOf(c, indicator) !== null).sort(
    (a, b) => valueOf(b, indicator) - valueOf(a, indicator),
  );
  return ranked.findIndex((c) => c.code === country.code) + 1;
}

function averageOf(indicator) {
  const vals = COUNTRIES.map((c) => valueOf(c, indicator)).filter((v) => v !== null);
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function maxOf(indicator) {
  const ranked = COUNTRIES.filter((c) => valueOf(c, indicator) !== null).sort(
    (a, b) => valueOf(b, indicator) - valueOf(a, indicator),
  );
  return ranked[0];
}

function topList(indicator, n) {
  return COUNTRIES.filter((c) => valueOf(c, indicator) !== null)
    .sort((a, b) => valueOf(b, indicator) - valueOf(a, indicator))
    .slice(0, n);
}

function countryLink(country) {
  return `<a href="#/country/${country.code}">${escapeHtml(country.name)}</a>`;
}

// ---------- home ----------

export function home() {
  const totalPop = COUNTRIES.reduce((a, c) => a + (valueOf(c, POP) ?? 0), 0);
  const totalGdp = COUNTRIES.reduce((a, c) => a + (valueOf(c, GDP) ?? 0), 0);
  const byPop = topList(POP, 5);
  const byGdpCap = topList(GDPCAP, 5);
  const byLife = topList('SP.DYN.LE00.IN', 5);
  const popRows = byPop.map((c) => ({ label: c.name, value: valueOf(c, POP), href: `#/country/${c.code}` }));
  const gdpCapRows = byGdpCap.map((c) => ({ label: c.name, value: valueOf(c, GDPCAP), href: `#/country/${c.code}`, money: true }));
  const lifeRows = byLife.map((c) => ({ label: c.name, value: valueOf(c, 'SP.DYN.LE00.IN'), href: `#/country/${c.code}` }));
  const cards = INDICATOR_CODES.map(
    (code) => `<a class="indicator-card" href="#/indicator/${code}">
      <span class="card-label">${escapeHtml(INDICATORS[code].label)}</span>
      <span class="card-leader">Highest: ${escapeHtml(maxOf(code).name)} — ${formatValue(code, valueOf(maxOf(code), code))}</span>
      <span class="card-unit">${escapeHtml(INDICATORS[code].unit)}</span>
    </a>`,
  ).join('');
  return `<section class="hero">
  <p class="kicker">24 countries · 8 indicators · World Bank data, 2023–2024</p>
  <h1>How do the world&rsquo;s largest countries compare?</h1>
  <p class="lede">Population, GDP, life expectancy, unemployment, internet use and more — for the 24 most populous
  countries on Earth, ranked, charted and comparable side by side.</p>
  <div class="hero-stats">
    <div><strong>${formatCompact(totalPop)}</strong><span>people live in these 24 countries</span></div>
    <div><strong>${formatCompact(totalGdp, true)}</strong><span>combined GDP, current US$</span></div>
    <div><strong>${formatValue('SP.DYN.LE00.IN', averageOf('SP.DYN.LE00.IN'))} years</strong><span>average life expectancy</span></div>
  </div>
</section>
<section class="rank-duo">
  <div>
    <h2>Largest populations</h2>
    ${rankedBars(popRows)}
    <p><a href="#/countries">See all 24 countries &rarr;</a></p>
  </div>
  <div>
    <h2>Richest per person</h2>
    ${rankedBars(gdpCapRows, { money: true })}
    <p><a href="#/indicator/${GDPCAP}">GDP per capita, ranked &rarr;</a></p>
  </div>
</section>
<section>
  <h2>Longest lives</h2>
  ${rankedBars(lifeRows)}
  <p><a href="#/indicator/SP.DYN.LE00.IN">Life expectancy, ranked &rarr;</a></p>
</section>
<section>
  <h2>Browse by indicator</h2>
  <div class="card-grid">${cards}</div>
</section>
<section class="cta-band">
  <h2>Pick any two countries and compare them</h2>
  <p>Every indicator, side by side, with bars. No account, no download.</p>
  <p><a class="button" href="#/compare">Compare countries &rarr;</a></p>
</section>`;
}

// ---------- countries table ----------

const TABLE_COLUMNS = [
  { code: POP, label: 'Population', short: 'Population' },
  { code: GDP, label: 'GDP', short: 'GDP' },
  { code: GDPCAP, label: 'GDP per capita', short: 'GDP / person' },
  { code: 'SP.DYN.LE00.IN', label: 'Life expectancy', short: 'Life exp.' },
  { code: 'SL.UEM.TOTL.ZS', label: 'Unemployment', short: 'Unempl.' },
  { code: 'IT.NET.USER.ZS', label: 'Internet users', short: 'Internet' },
];

export function countriesTable(state) {
  const query = (state.query ?? '').trim().toLowerCase();
  const sortCode = state.sort ?? POP;
  const dir = state.dir === 'asc' ? 1 : -1;
  let rows = COUNTRIES.filter((c) => !query || c.name.toLowerCase().includes(query));
  rows = rows.slice().sort((a, b) => {
    const va = valueOf(a, sortCode);
    const vb = valueOf(b, sortCode);
    if (va === null && vb === null) return 0;
    if (va === null) return 1;
    if (vb === null) return -1;
    return (va - vb) * dir;
  });
  const maxes = {};
  for (const col of TABLE_COLUMNS) maxes[col.code] = valueOf(maxOf(col.code), col.code);
  const headers = TABLE_COLUMNS.map((col) => {
    const active = col.code === sortCode;
    const nextDir = active && dir === -1 ? 'asc' : 'desc';
    const arrow = active ? (dir === -1 ? ' ↓' : ' ↑') : '';
    return `<th><a href="#/countries?sort=${col.code}&dir=${nextDir}${query ? `&q=${encodeURIComponent(query)}` : ''}">${col.short}${arrow}</a></th>`;
  }).join('');
  const body = rows
    .map((c) => {
      const cells = TABLE_COLUMNS.map((col) => {
        const v = valueOf(c, col.code);
        if (v === null) return '<td class="num">—</td>';
        return `<td class="num">${formatValue(col.code, v)} ${miniBar(v, maxes[col.code])}</td>`;
      }).join('');
      return `<tr><td>${countryLink(c)}</td>${cells}</tr>`;
    })
    .join('');
  const empty = rows.length === 0 ? `<p>No country matches &ldquo;${escapeHtml(state.query)}&rdquo;. <a href="#/countries">Clear the search</a>.</p>` : '';
  return `<h1>Countries</h1>
<p class="lede">All 24 countries in this explorer, sorted by ${escapeHtml(INDICATORS[sortCode].label)}.
Click a column heading to re-sort; click a country for its full profile.</p>
<form class="search" action="#/countries" method="get" onsubmit="return false;">
  <label for="q">Search countries</label>
  <input id="q" name="q" type="search" value="${escapeHtml(state.query ?? '')}" placeholder="Type a country name…" autocomplete="off">
  <button type="button" id="search-btn">Search</button>
  <a class="button-quiet" href="#/countries">Clear</a>
</form>
${empty}
<table class="data-table">
  <thead><tr><th>Country</th>${headers}</tr></thead>
  <tbody>${body}</tbody>
</table>
<p class="table-note">${rows.length} of 24 countries shown. Figures are the latest available for 2023–2024.
&ldquo;—&rdquo; means the World Bank published no value.</p>`;
}

// ---------- country detail ----------

export function countryDetail(country) {
  const cards = INDICATOR_CODES.map((code) => {
    const entry = country.v[code];
    const rank = entry ? rankOf(country, code) : null;
    const counted = COUNTRIES.filter((c) => valueOf(c, code) !== null).length;
    const chart = entry
      ? valueAgainstPeers({
          label: country.name,
          value: entry[0],
          average: averageOf(code),
          max: valueOf(maxOf(code), code),
          maxLabel: maxOf(code).name,
          money: code === GDP || code === GDPCAP,
        })
      : '<p class="no-data">No value published for this country.</p>';
    return `<article class="stat-card">
    <h3><a href="#/indicator/${code}">${escapeHtml(INDICATORS[code].label)}</a></h3>
    <p class="stat-value">${entry ? formatValueWithYear(code, entry, INDICATORS) : '—'}</p>
    <p class="stat-rank">${rank ? `Ranked #${rank} of ${counted}` : 'Not ranked'}</p>
    ${chart}
  </article>`;
  }).join('');
  const pop = valueOf(country, POP);
  const gdp = valueOf(country, GDP);
  return `<p><a href="#/countries">&larr; All countries</a></p>
<h1>${escapeHtml(country.name)}</h1>
<p class="lede">${pop ? `${formatFull(pop)} people` : 'Population not published'}${gdp ? ` · GDP ${formatCompact(gdp, true)}` : ''}.
Every indicator below is the latest World Bank figure for 2023–2024, with its year.</p>
<div class="stat-grid">${cards}</div>
<p><a class="button" href="#/compare?a=${country.code}&b=USA">Compare ${escapeHtml(country.name)} with the United States &rarr;</a>
<a class="button-quiet" href="#/compare?a=${country.code}&b=CHN">or with China &rarr;</a></p>`;
}

// ---------- indicators ----------

export function indicatorsIndex() {
  const items = INDICATOR_CODES.map((code) => {
    const top = topList(code, 3);
    const topNames = top.map((c) => `${escapeHtml(c.name)} (${formatValue(code, valueOf(c, code))})`).join(', ');
    return `<article class="indicator-row">
    <h2><a href="#/indicator/${code}">${escapeHtml(INDICATORS[code].label)}</a></h2>
    <p class="muted">${escapeHtml(INDICATORS[code].unit)} · ${COUNTRIES.filter((c) => valueOf(c, code) !== null).length} of 24 countries covered</p>
    <p>Highest: ${topNames}.</p>
  </article>`;
  }).join('');
  return `<h1>Indicators</h1>
<p class="lede">Eight measures of national life, each ranked across the 24 countries. Pick one to see the full ranking and chart.</p>
${items}`;
}

const INDICATOR_NOTES = {
  'SP.POP.TOTL': 'Total population counts all residents, regardless of citizenship. India overtook China as the most populous country in 2023.',
  'NY.GDP.MKTP.CD': 'Gross domestic product is the value of everything produced inside a country in a year, in current US dollars.',
  'NY.GDP.PCAP.CD': 'GDP divided by population. It is a rough gauge of average income, not of how that income is shared.',
  'SP.DYN.LE00.IN': 'Life expectancy at birth: how long a newborn would live if today\u2019s death rates stayed the same.',
  'SL.UEM.TOTL.ZS': 'The share of the labour force without work but available for and seeking employment.',
  'IT.NET.USER.ZS': 'The share of people who used the internet in the last three months, from any device.',
  'SE.ADT.LITR.ZS': 'The share of people aged 15 and over who can read and write a short, simple statement about everyday life.',
  'SH.DYN.MORT': 'The probability that a newborn dies before age five, per 1,000 live births. Lower is better.',
};

export function indicatorDetail(code) {
  const meta = INDICATORS[code];
  const ranked = topList(code, 24);
  const rows = ranked.map((c) => ({
    label: c.name,
    value: valueOf(c, code),
    href: `#/country/${c.code}`,
  }));
  const table = ranked
    .map((c, i) => `<tr><td>${i + 1}</td><td>${countryLink(c)}</td><td class="num">${formatValue(code, valueOf(c, code))}</td><td class="num">${c.v[code][1]}</td></tr>`)
    .join('');
  return `<p><a href="#/indicators">&larr; All indicators</a></p>
<h1>${escapeHtml(meta.label)}</h1>
<p class="lede">${escapeHtml(INDICATOR_NOTES[code] ?? '')}</p>
<p class="muted">Unit: ${escapeHtml(meta.unit)} · ${ranked.length} of 24 countries covered ·
Highest: ${escapeHtml(ranked[0].name)} (${formatValue(code, valueOf(ranked[0], code))}) ·
Average: ${formatValue(code, averageOf(code))}</p>
<h2>Ranking</h2>
${rankedBars(rows, { money: code === GDP || code === GDPCAP })}
<table class="data-table">
  <thead><tr><th>#</th><th>Country</th><th>Value</th><th>Year</th></tr></thead>
  <tbody>${table}</tbody>
</table>`;
}

// ---------- compare ----------

export function compare(state) {
  const a = COUNTRIES.find((c) => c.code === state.a) ?? COUNTRIES.find((c) => c.code === 'IND');
  const b = COUNTRIES.find((c) => c.code === state.b) ?? COUNTRIES.find((c) => c.code === 'CHN');
  const ctry = COUNTRIES.find((c) => c.code === state.c);
  const picked = ctry ? [a, b, ctry] : [a, b];
  const options = (selected) =>
    COUNTRIES.map((c) => `<option value="${c.code}"${c.code === selected ? ' selected' : ''}>${escapeHtml(c.name)}</option>`).join('');
  const rows = INDICATOR_CODES.map((code) => {
    const max = valueOf(maxOf(code), code);
    const cells = picked
      .map((p) => {
        const v = valueOf(p, code);
        if (v === null) return '<td class="num">—</td>';
        return `<td class="num">${formatValue(code, v)}<br>${miniBar(v, max)}</td>`;
      })
      .join('');
    return `<tr><th scope="row"><a href="#/indicator/${code}">${escapeHtml(INDICATORS[code].label)}</a><br><span class="muted">${escapeHtml(INDICATORS[code].unit)}</span></th>${cells}</tr>`;
  }).join('');
  const headCells = picked.map((p) => `<th>${countryLink(p)}</th>`).join('');
  return `<h1>Compare countries</h1>
<p class="lede">Pick two or three countries. Every indicator appears side by side, with bars scaled to the highest of the 24.</p>
<form class="compare-pickers" action="#/compare" method="get" onsubmit="return false;">
  <label>Country A <select id="cmp-a">${options(a.code)}</select></label>
  <label>Country B <select id="cmp-b">${options(b.code)}</select></label>
  <label>Country C (optional) <select id="cmp-c"><option value="">— none —</option>${options(ctry ? ctry.code : '')}</select></label>
  <button type="button" id="compare-btn">Compare</button>
</form>
<table class="data-table compare-table">
  <thead><tr><th>Indicator</th>${headCells}</tr></thead>
  <tbody>${rows}</tbody>
</table>
<p class="table-note">Bars are scaled to the highest value among all 24 countries, so the same bar length means the same value on every row.</p>`;
}

// ---------- about ----------

export function about() {
  return `<h1>About the data</h1>
<p class="lede">Atlas of Nations is built on the World Bank&rsquo;s open data, the most widely used
source for comparable national statistics.</p>
<h2>What is covered</h2>
<ul>
  <li><strong>24 countries</strong> — the most populous countries with data for at least 6 of the 8 indicators.</li>
  <li><strong>8 indicators</strong> — population, GDP, GDP per capita, life expectancy at birth, unemployment rate,
  internet users, adult literacy rate, and under-5 mortality.</li>
  <li><strong>Latest available year</strong> — each figure is the newest the World Bank published for 2023 or 2024,
  and the year is shown next to every value.</li>
</ul>
<h2>What the numbers mean</h2>
<p>GDP is in current US dollars, so it moves with exchange rates as well as with real output.
GDP per capita divides that by population. Life expectancy assumes today&rsquo;s death rates stay the same.
Unemployment counts people without work who are available for and seeking it.</p>
<h2>What is missing</h2>
<p>A few cells are blank: the World Bank had no recent value — for example, several high-income countries do not
report an adult literacy rate because it is near-universal and no longer surveyed. A blank never means zero.</p>
<h2>Source</h2>
<p>World Bank Open Data API (api.worldbank.org), indicators SP.POP.TOTL, NY.GDP.MKTP.CD, NY.GDP.PCAP.CD,
SP.DYN.LE00.IN, SL.UEM.TOTL.ZS, IT.NET.USER.ZS, SE.ADT.LITR.ZS and SH.DYN.MORT; retrieved 28 November 2026.
This site runs entirely from its own files and makes no network requests.</p>
<p><a href="#/">Back to the home page &rarr;</a></p>`;
}

export function missing() {
  return `<h1>Not found</h1>
<p>There is no page at this address. <a href="#/">Go to the home page</a>, or <a href="#/countries">browse the countries</a>.</p>`;
}
