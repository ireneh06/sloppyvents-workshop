import http from 'k6/http';
import { check } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const url = __ENV.API_URL;
const image = open('../posters/cinema.jpg', 'b');
const snapshot = __ENV.MODE === 'challenge' ? JSON.parse(__ENV.EVENTS) : null;
const spike = new Rate('spike_on_time');
const recovery = new Rate('recovery_on_time');
const onTime = new Rate('list_on_time');
const latency = new Trend('list_latency', true);

function json(response) {
  try {
    return response.json();
  } catch {
    return null;
  }
}

// During publication the four new events can become visible in any order.
function correctList(events) {
  if (!Array.isArray(events) || !events.length) return false;
  if (snapshot) {
    return events.length === snapshot.length && events.every((event, index) => {
      const expected = snapshot[index];
      return event?.id === expected.id && event.title === expected.title &&
        event.startsAt === expected.startsAt && event.description === expected.description &&
        event.capacity === expected.capacity && event.remainingSeats === expected.remainingSeats;
    });
  }
  const original = [];
  let previous;
  for (const event of events) {
    if (!event?.id || typeof event.title !== 'string' || !event.startsAt) return false;
    if (previous && (previous.startsAt > event.startsAt ||
        (previous.startsAt === event.startsAt && previous.id >= event.id))) return false;
    if (!event.title.startsWith(__ENV.TITLE_PREFIX)) original.push(event.id);
    previous = event;
  }
  return original.join(',') === __ENV.EXPECTED_IDS;
}

export function eventList(seconds) {
  const start = Date.now();
  const response = http.get(url + '/events', { timeout: '15s' });
  const ms = Date.now() - start;
  const events = json(response);
  const correct = check(response, {
    'correct event list': r => r.status === 200 && correctList(events)
  });
  latency.add(ms);
  const good = correct && ms <= 300;
  onTime.add(good);
  if (seconds >= 60 && seconds < 75) spike.add(good);
  if (seconds >= 135) recovery.add(good);
  return correct ? events : null;
}

export function signIn(number) {
  const response = http.post(url + '/session', JSON.stringify({
    email: 'student' + number + '@example.test', password: 'workshop'
  }), { headers: { 'Content-Type': 'application/json' }, timeout: '15s' });
  return check(response, {
    'signed in as the right student': r => r.status === 200 && json(r)?.id === number
  });
}

export function poster(id) {
  const response = http.get(url + '/events/' + id + '/image', {
    tags: { name: 'GET poster' }, responseType: 'none', timeout: '15s'
  });
  check(response, { 'received poster': r => r.status === 200 && r.headers['Content-Type'] === 'image/webp' });
}

export function openEvent(id) {
  const response = http.get(url + '/events/' + id, { tags: { name: 'GET event' }, timeout: '15s' });
  check(response, { 'opened the selected event': r => r.status === 200 && json(r)?.id === id });
  const attendees = http.get(url + '/events/' + id + '/attendees', {
    tags: { name: 'GET attendees' }, timeout: '15s'
  });
  check(attendees, { 'received attendee list': r => r.status === 200 && Array.isArray(json(r)) });
  poster(id);
}

export function publish(number) {
  const title = __ENV.TITLE_PREFIX + number;
  const response = http.post(url + '/events', {
    title, description: 'Film screening on campus', capacity: '30',
    startsAt: new Date(Date.now() + 86400000).toISOString(),
    image: http.file(image, 'cinema.jpg', 'image/jpeg')
  }, { timeout: '30s' });
  check(response, { 'published the right event': r => r.status === 201 && json(r)?.title === title });
}
