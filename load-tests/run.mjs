// Take an independent snapshot of MySQL before sending traffic to Spring Boot.
import { spawnSync } from 'node:child_process';
import { challenge } from './challenge.mjs';
import { sql } from '../scripts/mysql.mjs';

const mode = process.argv[2];
if (!['smoke', 'read-only', 'browse-and-publish', 'challenge'].includes(mode)) {
  console.error('Use mise run k6 smoke, read-only, browse-and-publish or challenge.');
  process.exit(1);
}

const port = Number(process.env.API_PORT ?? 8080);
const url = `http://127.0.0.1:${port}/api`;
if (mode === 'challenge') {
  challenge(url);
  process.exit(0);
}

const prefix = 'Campus launch ' + Date.now() + ' #';
const report = `load-tests/${mode}.html`;
const query = 'SELECT id FROM events WHERE starts_at >= UTC_TIMESTAMP() ORDER BY starts_at, id';
const expected = sql(query).split('\n').join(',');
if (!expected) throw new Error('No upcoming events. Check the workshop database.');

console.log(`${mode} · ${url} · ${expected.split(',').length} upcoming events`);
console.log('Live dashboard: http://127.0.0.1:5665 · HTML report:', report);
const run = spawnSync('k6', ['run', '--quiet', '--no-usage-report', 'load-tests/workload.js'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    MODE: mode, API_URL: url, EXPECTED_IDS: expected, TITLE_PREFIX: prefix,
    K6_WEB_DASHBOARD: 'true', K6_WEB_DASHBOARD_HOST: '127.0.0.1',
    K6_WEB_DASHBOARD_PERIOD: '2s', K6_WEB_DASHBOARD_EXPORT: report
  }
});
if (run.error) throw run.error;
process.exitCode = run.status ?? 1;

// A missed latency target still deserves a correctness check.
if (mode === 'browse-and-publish') {
  const saved = sql(`
    SELECT e.id, GROUP_CONCAT(l.provider ORDER BY l.provider)
    FROM events e LEFT JOIN listings l ON e.id = l.event_id
    WHERE e.title LIKE '${prefix}%'
    GROUP BY e.id`);
  const rows = saved ? saved.split('\n') : [];
  const published = rows.filter(row => row.endsWith('\tEventbrite,Meetup')).length;
  console.log(`Saved ${rows.length}/4 events. Listed once on each platform: ${published}/4.`);
  const response = await fetch(url + '/events', { signal: AbortSignal.timeout(15000) });
  const list = await response.json();
  const matches = response.ok && Array.isArray(list) &&
    list.map(event => event.id).join(',') === sql(query).split('\n').join(',');
  console.log('Final event list matches MySQL:', matches);
  if (!matches || rows.length !== 4 || published !== 4) process.exitCode = 1;
}
