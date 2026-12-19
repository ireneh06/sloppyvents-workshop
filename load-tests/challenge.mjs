import { spawnSync } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';
import { sql } from '../scripts/mysql.mjs';

const rates = [2, 5, 10, 20, 30, 40, 60, 80, 120, 160];

// Use the database as the reference even if the API serves cached data.
function snapshot() {
  const rows = sql(`
    SELECT HEX(JSON_OBJECT('id', id, 'title', title, 'description', description,
      'startsAt', DATE_FORMAT(starts_at, '%Y-%m-%dT%H:%i:%sZ'),
      'capacity', capacity, 'remainingSeats', remaining_seats))
    FROM events WHERE starts_at >= UTC_TIMESTAMP() ORDER BY starts_at, id`);
  if (!rows) throw new Error('No upcoming events. Check the Lab 3 setup.');
  return rows.split('\n').map(row => JSON.parse(Buffer.from(row, 'hex').toString()));
}

function measure(url, events, rate, seconds) {
  const run = spawnSync('k6', ['run', '--quiet', '--no-usage-report', 'load-tests/step.js'], {
    env: {
      ...process.env, API_URL: url, MODE: 'challenge', EVENTS: JSON.stringify(events),
      VISITS: String(rate), SECONDS_PER_STEP: String(seconds)
    },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit']
  });
  if (run.error) throw run.error;
  if (run.status !== 0) throw new Error('k6 stopped. Check the messages above and rerun.');
  return JSON.parse(run.stdout);
}

export function passesStep(result, scheduled) {
  return result.visits >= scheduled && result.visits === result.lists &&
    result.onTime >= 0.95 && result.errorRate === 0 &&
    result.failedChecks === 0 && result.dropped === 0;
}

export function challenge(url) {
  const events = snapshot();
  if (events.length !== 100 || sql('SELECT COUNT(*) FROM events') !== '200000') {
    throw new Error('Expected 200,000 events with 100 upcoming. Run mise run check to inspect the data.');
  }
  const report = 'load-tests/challenge-' + Date.now() + '.csv';
  writeFileSync(report, 'visits_per_second,completed,lists,on_time_percent,list_p95_ms,http_error_percent,failed_checks,dropped,result\n');
  console.log('Lab 4 ·', url, '· 100 upcoming events ·', report);
  console.log('Warm up, then 10 seconds per step. Each step finishes before the next starts.');

  const warmUp = measure(url, events, 2, 5);
  if (warmUp.failedChecks || warmUp.errorRate || !warmUp.lists) {
    throw new Error('Warm-up failed. Run mise run k6 smoke and check the API responses.');
  }

  let score = 0;
  for (const rate of rates) {
    console.log('Starting', rate, 'new student visits per second…');
    const result = measure(url, events, rate, 10);
    const { visits, lists, onTime, p95, errorRate, failedChecks, dropped } = result;
    const passed = passesStep(result, rate * 10);
    const status = passed ? 'PASS' : 'STOP';
    const percent = (onTime * 100).toFixed(2);
    const errors = (errorRate * 100).toFixed(2);
    console.log(`${status} · ${rate} visits/s · ${visits} finished · ${percent}% correct within 300 ms`);
    console.log(`  List p95 ${p95 ?? '-'} ms · HTTP errors ${errors}% · failed checks ${failedChecks} · dropped ${dropped}`);
    appendFileSync(report, [rate, visits, lists, percent, p95, errors, failedChecks, dropped, status].join(',') + '\n');
    if (!passed) {
      if (visits < rate * 10 || visits !== lists) console.log('Incomplete visits. Check k6 warnings.');
      break;
    }
    score = rate;
  }

  if (JSON.stringify(snapshot()) !== JSON.stringify(events)) {
    throw new Error('The upcoming events changed during the test. Discard this run.');
  }
  console.log('Score:', score, 'new student visits per second.');
  if (score === 0) console.log('No passing step. Check the app and data before comparing scores.');
  if (score === rates.at(-1)) console.log('Reached the test ceiling. Capacity may be higher.');
}
