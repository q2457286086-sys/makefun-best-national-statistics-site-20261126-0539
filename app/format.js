// Number formatting for the site: one place where every figure is turned into
// the text a reader sees, so values stay consistent across pages.

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

// 1,450,935,791 -> "1.45 billion"; 29,298,013,000,000 -> "$29.30 trillion"
export function formatCompact(value, money = false) {
  const abs = Math.abs(value);
  let out;
  if (abs >= 1e12) out = `${(value / 1e12).toFixed(2)} trillion`;
  else if (abs >= 1e9) out = `${(value / 1e9).toFixed(2)} billion`;
  else if (abs >= 1e6) out = `${(value / 1e6).toFixed(1)} million`;
  else if (abs >= 1e3) out = `${(value / 1e3).toFixed(1)} thousand`;
  else out = String(Math.round(value * 100) / 100);
  return money ? `$${out}` : out;
}

// Short axis label: 1.45B, $29.3T, 86,170
export function formatShort(value, money = false) {
  const abs = Math.abs(value);
  let out;
  if (abs >= 1e12) out = `${(value / 1e12).toFixed(1)}T`;
  else if (abs >= 1e9) out = `${(value / 1e9).toFixed(1)}B`;
  else if (abs >= 1e6) out = `${(value / 1e6).toFixed(1)}M`;
  else if (abs >= 1e3) out = `${(value / 1e3).toFixed(1)}k`;
  else out = String(Math.round(value * 10) / 10);
  return money ? `$${out}` : out;
}

// Full figure with thousands separators: 1,450,935,791
export function formatFull(value) {
  return Math.round(value).toLocaleString('en-US');
}

// One decimal: 78.0; two for money per capita: $25,592
export function formatValue(indicator, value) {
  if (indicator === 'NY.GDP.MKTP.CD') return formatCompact(value, true);
  if (indicator === 'NY.GDP.PCAP.CD') return `$${formatFull(value)}`;
  if (indicator === 'SP.POP.TOTL') return formatFull(value);
  return String(Math.round(value * 10) / 10);
}

// "78.0 years (2024)" or "—" when the country has no value.
export function formatValueWithYear(indicator, entry, meta) {
  if (!entry) return '—';
  const unit = meta[indicator].unit;
  return `${formatValue(indicator, entry[0])} ${unit} · ${entry[1]}`;
}
