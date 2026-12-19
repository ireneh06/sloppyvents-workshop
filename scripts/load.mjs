import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { sql } from './mysql.mjs';

const [scenario, ...options] = process.argv.slice(2);
const servers = ['http://127.0.0.1:8080/api'];
if (options.includes('pair')) {
  servers.push('http://127.0.0.1:8081/api');
}

function number(value, fallback, max) {
  const n = Number(value ?? fallback);
  if (!Number.isInteger(n) || n < 1 || n > max) {
    throw new Error('Expected an integer between 1 and ' + max);
  }
  return n;
}

async function measure(url, options) {
  const start = performance.now();
  try {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(60000) });
    const data = await response.json().catch(() => null);
    return { status: response.status, data, ms: performance.now() - start };
  } catch (error) {
    return { status: error.name, ms: performance.now() - start };
  }
}

function report(results, start) {
  const elapsed = (performance.now() - start) / 1000;
  const times = results.map(result => result.ms).sort((a, b) => a - b);
  const statuses = {};
  for (const { status } of results) {
    statuses[status] = (statuses[status] ?? 0) + 1;
  }
  console.log('Responses:', statuses);
  console.log(results.length, 'attempts in', elapsed.toFixed(2), 's |',
    (results.length / elapsed).toFixed(1), 'requests/s | p95',
    Math.ceil(times[Math.ceil(times.length * 0.95) - 1]), 'ms');
}

async function browse() {
  const rate = number(options[0], 10, 500);
  const seconds = number(options[1], 10, 300);
  const expected = sql('SELECT id FROM events WHERE starts_at >= UTC_TIMESTAMP() ORDER BY starts_at, id')
    .split('\n').join(',');
  const pending = [];
  const start = performance.now();
  for (let i = 0; i < rate * seconds; i++) {
    const due = start + i * 1000 / rate;
    await sleep(Math.max(0, due - performance.now()));
    const server = servers[i % servers.length];
    pending.push(measure(server + '/events').then(({ status, data, ms }) => ({
      status, ms, correct: status === 200 && Array.isArray(data) &&
        data.map(event => event.id).join(',') === expected
    })));
  }
  const results = await Promise.all(pending);
  report(results, start);
  const correct = results.filter(result => result.correct);
  const fast = correct.filter(result => result.ms <= 300);
  console.log('Incorrect or failed:', results.length - correct.length);
  console.log('Correct within 300 ms:', fast.length, '/', results.length,
    '(' + (100 * fast.length / results.length).toFixed(1) + '%)');
}

async function signIn(server, id) {
  const response = await fetch(server + '/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'student' + id + '@example.test', password: 'workshop' })
  });
  const cookie = response.headers.get('set-cookie');
  if (!response.ok || !cookie) {
    throw new Error('Could not sign in student ' + id + ' on ' + server);
  }
  await response.text();
  return cookie.split(';')[0];
}

async function register(sameStudent) {
  const count = 100;
  const seats = 30;
  console.log('Preparing sessions on', servers.length, 'server(s)…');
  const users = await Promise.all(Array.from({ length: count }, async (_, index) => {
    const server = servers[index % servers.length];
    const id = sameStudent ? 1 : index + 1;
    return { id, server, cookie: await signIn(server, id) };
  }));

  const event = Number(sql(`
    INSERT INTO events (title, description, starts_at, capacity, remaining_seats, image)
    VALUES ('Booking lab ${Date.now()}', 'Test screening', UTC_TIMESTAMP() + INTERVAL 1 DAY,
            ${seats}, ${seats}, 'cinema.jpg');
    SELECT LAST_INSERT_ID();`));

  const start = performance.now();
  const results = await Promise.all(users.map(user =>
    measure(user.server + '/events/' + event + '/registrations', {
      method: 'POST', headers: { Cookie: user.cookie }
    })));
  report(results, start);

  const confirmed = users.filter((user, i) => results[i].status === 201)
    .map(user => user.id).sort((a, b) => a - b);
  const stored = sql('SELECT user_id FROM registrations WHERE event_id = ' + event + ' ORDER BY user_id');
  const bookings = stored ? stored.split('\n').map(Number) : [];
  const remaining = Number(sql('SELECT remaining_seats FROM events WHERE id = ' + event));
  const expected = sameStudent ? 1 : seats;
  console.log({ event, confirmed: confirmed.length, bookings: bookings.length,
    distinctStudents: new Set(bookings).size, remaining });
  const correct = confirmed.join() === bookings.join() && bookings.length === expected
    && new Set(bookings).size === expected && remaining === seats - expected
    && results.every(result => [201, 409].includes(result.status));
  console.log(correct ? 'OK' : 'CHECK: compare confirmations, bookings and remaining seats.');
}

async function create() {
  const count = number(options[0], 5, 50);
  const image = new Blob([readFileSync('posters/cinema.jpg')], { type: 'image/jpeg' });
  const cookies = await Promise.all(servers.map(server => signIn(server, 1)));
  const prefix = 'Film lab ' + Date.now();
  const start = performance.now();
  const results = await Promise.all(Array.from({ length: count }, (_, index) => {
    const form = new FormData();
    form.set('title', prefix + ' #' + (index + 1));
    form.set('description', 'Bring a blanket.');
    form.set('startsAt', new Date(Date.now() + 86400000).toISOString());
    form.set('capacity', '30');
    form.set('image', image, 'cinema.jpg');
    const server = index % servers.length;
    return measure(servers[server] + '/events', {
      method: 'POST', headers: { Cookie: cookies[server] }, body: form
    });
  }));
  report(results, start);
  console.log('Saved events:', sql("SELECT COUNT(*) FROM events WHERE title LIKE '" + prefix + "%'"));
  console.log('Listings by platform:');
  console.log(sql("SELECT provider, COUNT(*) FROM listings WHERE title LIKE '" + prefix + "%' GROUP BY provider", true) || 'None');
}

switch (scenario) {
  case 'browse': await browse(); break;
  case 'seats': await register(false); break;
  case 'repeat': await register(true); break;
  case 'create': await create(); break;
  default: throw new Error('Use browse [rate] [seconds], seats, repeat or create [count].');
}
