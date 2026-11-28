// Atlas of Nations: hash router. The data lives in data.js, so the site needs
// no network. Pages:
//
//   #/                    home: headline figures, top rankings, indicator cards
//   #/countries           sortable, searchable table of all 24 countries
//   #/country/<code>      one country's full profile (8 indicators + peer bars)
//   #/indicators          the 8 indicators and their leaders
//   #/indicator/<code>    one indicator ranked across all 24 countries
//   #/compare?a=X&b=Y     two or three countries side by side
//   #/about               sources, coverage and caveats
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { COUNTRIES, INDICATORS } from './data.js';
import {
  about,
  compare,
  countriesTable,
  countryDetail,
  home,
  indicatorDetail,
  indicatorsIndex,
  missing,
} from './views.js';

const app = document.getElementById('app');

function parseQuery(hash) {
  const state = {};
  const qIndex = hash.indexOf('?');
  if (qIndex === -1) return state;
  for (const pair of hash.slice(qIndex + 1).split('&')) {
    const [key, value] = pair.split('=');
    if (key) state[decodeURIComponent(key)] = decodeURIComponent(value ?? '');
  }
  if (state.q !== undefined) state.query = state.q;
  return state;
}

function setActiveNav(path) {
  document.querySelectorAll('.site-nav a').forEach((a) => {
    const href = a.getAttribute('href');
    const on =
      (path === '#/' && href === '#/') ||
      (path !== '#/' && href !== '#/' && path.startsWith(href.replace(/\/$/, '')));
    a.setAttribute('aria-current', on ? 'page' : 'false');
  });
}

function render() {
  window.__shotReady = false;
  const hash = location.hash || '#/';
  const path = hash.split('?')[0];
  const state = parseQuery(hash);
  let html;
  let title = 'Atlas of Nations';
  if (path === '#/' || path === '') {
    html = home();
  } else if (path === '#/countries') {
    html = countriesTable(state);
    title = 'Countries | Atlas of Nations';
  } else if (path.startsWith('#/country/')) {
    const code = decodeURIComponent(path.slice('#/country/'.length)).toUpperCase();
    const country = COUNTRIES.find((c) => c.code === code);
    if (country) {
      html = countryDetail(country);
      title = `${country.name} | Atlas of Nations`;
    } else {
      html = missing();
      title = 'Not found | Atlas of Nations';
    }
  } else if (path === '#/indicators') {
    html = indicatorsIndex();
    title = 'Indicators | Atlas of Nations';
  } else if (path.startsWith('#/indicator/')) {
    const code = decodeURIComponent(path.slice('#/indicator/'.length)).toUpperCase();
    if (INDICATORS[code]) {
      html = indicatorDetail(code);
      title = `${INDICATORS[code].label} | Atlas of Nations`;
    } else {
      html = missing();
      title = 'Not found | Atlas of Nations';
    }
  } else if (path === '#/compare') {
    html = compare(state);
    title = 'Compare countries | Atlas of Nations';
  } else if (path === '#/about') {
    html = about();
    title = 'About the data | Atlas of Nations';
  } else {
    html = missing();
    title = 'Not found | Atlas of Nations';
  }
  document.title = title;
  app.innerHTML = html;
  wireControls(state);
  setActiveNav(path);
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

// Controls that need listeners after each render: the search box and the
// compare pickers navigate by rebuilding the hash from their values.
function wireControls(state) {
  const searchBtn = document.getElementById('search-btn');
  if (searchBtn) {
    const input = document.getElementById('q');
    const go = () => {
      const q = input.value.trim();
      const params = new URLSearchParams();
      if (state.sort) params.set('sort', state.sort);
      if (state.dir) params.set('dir', state.dir);
      if (q) params.set('q', q);
      const qs = params.toString();
      location.hash = `#/countries${qs ? `?${qs}` : ''}`;
    };
    searchBtn.addEventListener('click', go);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        go();
      }
    });
  }
  const compareBtn = document.getElementById('compare-btn');
  if (compareBtn) {
    compareBtn.addEventListener('click', () => {
      const a = document.getElementById('cmp-a').value;
      const b = document.getElementById('cmp-b').value;
      const c = document.getElementById('cmp-c').value;
      location.hash = `#/compare?a=${a}&b=${b}${c ? `&c=${c}` : ''}`;
    });
  }
}

window.addEventListener('hashchange', render);
render();
