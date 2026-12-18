#!/usr/bin/env node
/**
 * Horus Eye — ülke verisi Flyway seed migration üretici.
 *
 * Kaynak: https://github.com/mledoze/countries (countries.json, ODbL 1.0)
 *   https://raw.githubusercontent.com/mledoze/countries/master/countries.json
 *
 * REST Countries v3.1 kapatıldığı için ülke verisi çalışma zamanında dış API'den
 * değil, bu betikle üretilen Flyway migration'ından yüklenir.
 *
 * Kullanım:
 *   node scripts/generate-country-seed.mjs
 *   node scripts/generate-country-seed.mjs --out <dosya> --source <url>
 *
 * Üretilen SQL idempotenttir: continents için ON CONFLICT (code) DO NOTHING,
 * countries için ON CONFLICT (iso_code) DO NOTHING kullanır.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const DEFAULT_SOURCE = 'https://raw.githubusercontent.com/mledoze/countries/master/countries.json';
const DEFAULT_OUT = path.join(repoRoot, 'backend', 'src', 'main', 'resources', 'db', 'migration', 'V3__seed_countries.sql');

function parseArgs(argv) {
  const args = { source: DEFAULT_SOURCE, out: DEFAULT_OUT };
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key === '--source' || key === '--out') {
      const value = argv[++i];
      if (!value) throw new Error(`${key} için değer gerekli`);
      args[key.slice(2)] = key === '--out' ? path.resolve(value) : value;
    } else {
      throw new Error(`Bilinmeyen argüman: ${key}`);
    }
  }
  return args;
}

const CONTINENTS = [
  ['Africa', 'AF', 'Afrika kıtası'],
  ['Antarctica', 'AN', 'Antarktika kıtası'],
  ['Asia', 'AS', 'Asya kıtası'],
  ['Europe', 'EU', 'Avrupa kıtası'],
  ['North America', 'NA', 'Kuzey Amerika kıtası'],
  ['Oceania', 'OC', 'Okyanusya kıtası'],
  ['South America', 'SA', 'Güney Amerika kıtası']
];

const NORTH_AMERICA_SUBREGIONS = new Set(['North America', 'Central America', 'Caribbean']);

function continentCode(country) {
  const region = country.region;
  const subregion = country.subregion;
  if (region === 'Americas') {
    return subregion && !NORTH_AMERICA_SUBREGIONS.has(subregion) ? 'SA' : 'NA';
  }
  const map = {
    Africa: 'AF',
    Antarctic: 'AN',
    Antarctica: 'AN',
    Asia: 'AS',
    Europe: 'EU',
    Oceania: 'OC'
  };
  return map[region] || null;
}

function sqlString(value, maxLength) {
  if (value === null || value === undefined) return 'NULL';
  let text = String(value);
  if (maxLength && text.length > maxLength) {
    text = text.slice(0, maxLength);
  }
  return `'${text.replace(/'/g, "''")}'`;
}

function sqlNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : 'NULL';
}

function sqlJsonArray(values) {
  if (!Array.isArray(values) || values.length === 0) return 'NULL';
  const cleaned = values.filter(v => v !== null && v !== undefined && String(v).trim() !== '').map(v => String(v));
  if (cleaned.length === 0) return 'NULL';
  return sqlString(JSON.stringify(cleaned));
}

function firstValue(obj) {
  if (!obj || typeof obj !== 'object') return null;
  const entries = Object.entries(obj);
  return entries.length ? entries[0] : null;
}

function mapCountry(country) {
  const isoCode = country.cca2;
  const name = country.name && country.name.common;
  const continent = continentCode(country);
  if (!isoCode || !/^[A-Z]{2}$/.test(isoCode) || !name || !continent) return null;

  const [currencyCode, currency] = firstValue(country.currencies) || [null, null];
  const currencyName = currency && typeof currency === 'object' ? currency.name : null;

  const idd = country.idd || {};
  const root = typeof idd.root === 'string' ? idd.root : '';
  const suffixes = Array.isArray(idd.suffixes) ? idd.suffixes : [];
  const phoneCode = root ? `${root}${suffixes[0] || ''}` : null;

  const languages = country.languages && typeof country.languages === 'object'
    ? Object.values(country.languages)
    : [];
  const borders = Array.isArray(country.borders) ? country.borders : [];
  const latlng = Array.isArray(country.latlng) ? country.latlng : [];
  const capital = Array.isArray(country.capital) && country.capital.length ? country.capital[0] : null;

  // mledoze/countries kaynağında population, timezone ve flag URL alanı yoktur;
  // şemadaki karşılıkları uydurulmadan NULL bırakılır.
  return {
    name,
    nativeName: country.name.official || null,
    capital,
    continentCode: continent,
    isoCode,
    isoNumeric: country.ccn3 != null ? String(country.ccn3) : null,
    population: null,
    areaKm2: typeof country.area === 'number' ? country.area : null,
    currencyCode: currencyCode || null,
    currencyName: currencyName || null,
    phoneCode,
    languagesJson: sqlJsonArray(languages),
    flagUrl: null,
    latitude: typeof latlng[0] === 'number' ? latlng[0] : null,
    longitude: typeof latlng[1] === 'number' ? latlng[1] : null,
    timezone: null,
    bordersJson: sqlJsonArray(borders),
    cityLightsDensity: 0.0
  };
}

async function loadSource(source) {
  if (/^file:\/\//i.test(source) || fs.existsSync(source)) {
    const filePath = /^file:\/\//i.test(source) ? fileURLToPath(source) : source;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }
  const response = await fetch(source, { headers: { 'User-Agent': 'horus-eye-country-seed-generator' } });
  if (!response.ok) {
    throw new Error(`Kaynak indirilemedi: HTTP ${response.status} ${source}`);
  }
  return response.json();
}

function buildSql(countries) {
  const rows = countries
    .map(mapCountry)
    .filter(Boolean)
    .sort((a, b) => a.isoCode.localeCompare(b.isoCode));

  const seen = new Set();
  const uniqueRows = rows.filter(row => {
    if (seen.has(row.isoCode)) return false;
    seen.add(row.isoCode);
    return true;
  });

  const lines = [];
  lines.push('-- =============================================================');
  lines.push('-- V3 — Country seed data (generated, do not edit by hand)');
  lines.push('-- =============================================================');
  lines.push('-- Source : https://raw.githubusercontent.com/mledoze/countries/master/countries.json');
  lines.push('-- License: ODbL 1.0 (https://opendatacommons.org/licenses/odbl/) — attribution: mledoze/countries');
  lines.push('-- Generator: node scripts/generate-country-seed.mjs');
  lines.push('-- Idempotent: ON CONFLICT DO NOTHING');
  lines.push('-- Kaynakta bulunmayan population / timezone / flag_url alanları NULL bırakılmıştır.');
  lines.push('-- =============================================================');
  lines.push('');
  lines.push('-- Continents (V1 ile aynı, ON CONFLICT (code) DO NOTHING)');
  lines.push('INSERT INTO continents (name, code, description) VALUES');
  lines.push(CONTINENTS.map(([name, code, desc]) =>
    `    (${sqlString(name)}, ${sqlString(code)}, ${sqlString(desc)})`).join(',\r\n'));
  lines.push('ON CONFLICT (code) DO NOTHING;');
  lines.push('');
  lines.push(`-- Countries (${uniqueRows.length} kayıt)`);
  lines.push('INSERT INTO countries (');
  lines.push('    name, native_name, capital, continent_id, iso_code, iso_numeric, population, area_km2,');
  lines.push('    currency_code, currency_name, phone_code, languages, flag_url, latitude, longitude,');
  lines.push('    timezone, border_countries, city_lights_density');
  lines.push(') VALUES');
  lines.push(uniqueRows.map(row => {
    const values = [
      sqlString(row.name, 100),
      sqlString(row.nativeName, 200),
      sqlString(row.capital, 100),
      `(SELECT id FROM continents WHERE code = ${sqlString(row.continentCode)})`,
      sqlString(row.isoCode, 2),
      sqlString(row.isoNumeric, 3),
      row.population === null ? 'NULL' : String(row.population),
      sqlNumber(row.areaKm2),
      sqlString(row.currencyCode, 3),
      sqlString(row.currencyName, 100),
      sqlString(row.phoneCode, 10),
      row.languagesJson,
      row.flagUrl === null ? 'NULL' : sqlString(row.flagUrl),
      sqlNumber(row.latitude),
      sqlNumber(row.longitude),
      sqlString(row.timezone, 50),
      row.bordersJson,
      sqlNumber(row.cityLightsDensity)
    ];
    return `    (${values.join(', ')})`;
  }).join(',\r\n'));
  lines.push('ON CONFLICT (iso_code) DO NOTHING;');
  lines.push('');
  return lines.join('\r\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const countries = await loadSource(args.source);
  if (!Array.isArray(countries)) {
    throw new Error('Kaynak veri bir JSON dizisi değil');
  }
  const sql = buildSql(countries);
  fs.mkdirSync(path.dirname(args.out), { recursive: true });
  fs.writeFileSync(args.out, sql, 'utf8');
  const count = (sql.match(/^    \('/gm) || []).length;
  console.log(`Wrote ${args.out} (${countries.length} source records)`);
}

main().catch(err => {
  console.error(err.message || err);
  process.exit(1);
});
