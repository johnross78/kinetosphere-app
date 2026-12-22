// Fail-closed staging build: the source HTML uses production credentials.
// Only the generated staging artifact may contain staging credentials.
import fs from 'node:fs';

const target = 'www/index.html';
const productionRef = 'soyauzlimhlplgunngxd';
const stagingRef = 'tbomfunbegslzalqfmbt';
const stagingUrl = 'https://' + stagingRef + '.supabase.co';
const key = process.env.KS_STAGING_PUBLISHABLE_KEY;
if (!key || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
  throw Error('Missing/invalid KS_STAGING_PUBLISHABLE_KEY. Refusing to assemble staging.');
}
let html = fs.readFileSync(target, 'utf8');
const urlMatch = html.match(/const SUPABASE_URL="([^"]+)";/);
const keyMatch = html.match(/const SUPABASE_PUBLISHABLE_KEY="([^"]+)";/);
if (!urlMatch || !keyMatch || urlMatch[1] !== 'https://' + productionRef + '.supabase.co') {
  throw Error('Unexpected production Supabase bindings; refusing replacement.');
}
if (!keyMatch[1].startsWith('sb_publishable_')) {
  throw Error('Unexpected source key type; refusing staging build.');
}
html = html.replace(urlMatch[0], 'const SUPABASE_URL=' + JSON.stringify(stagingUrl) + ';');
html = html.replace(keyMatch[0], 'const SUPABASE_PUBLISHABLE_KEY=' + JSON.stringify(key) + ';');
// Stop staging screens claiming that edits affect the production database.
html = html.replaceAll('Changes in this preview affect the live Supabase database.',
  'Staging environment: changes affect isolated test data only.');
html = html.replaceAll('same Supabase records used by production',
  'isolated staging records, not production');
html = html.replaceAll('This preview uses the live Supabase database.',
  'This preview connects to the isolated staging Supabase database.');
if (html.includes(productionRef)) throw Error('Production project identifier still present in staging HTML.');
if (!html.includes(stagingUrl)) throw Error('Staging project identifier missing.');
if (!html.includes('src="option62-player-diagnostics.js"')) {
  if (!fs.existsSync('www/option62-player-diagnostics.js')) throw Error('Missing staging QA diagnostic module.');
  html = html.replace('</body>', '<script defer src="option62-player-diagnostics.js"></script>\n</body>');
}
fs.writeFileSync(target, html);
console.log('Staging Supabase URL and publishable-key guard verified; no production project reference remains.');
