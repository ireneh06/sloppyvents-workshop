import { sleep } from 'k6';
import exec from 'k6/execution';
import { eventList, openEvent, poster, publish, signIn } from './api.js';

const scenarios = {
  students: {
    executor: 'ramping-arrival-rate',
    exec: 'visit',
    startRate: 2,
    timeUnit: '1s',
    // Allow every visit in the 15-second spike to remain in flight.
    preAllocatedVUs: __ENV.MODE === 'smoke' ? 12 : 150,
    stages: [
      { duration: '30s', target: 2 },   // Warm up
      { duration: '30s', target: 4 },  // Ramp up
      { duration: '0s', target: 8 },   // Notification arrives
      { duration: '15s', target: 8 },
      { duration: '0s', target: 4 },
      { duration: '60s', target: 4 },  // Sustained browsing
      { duration: '0s', target: 2 },
      { duration: '30s', target: 2 }    // Recovery
    ]
  }
};

if (__ENV.MODE === 'smoke') {
  scenarios.students.stages = [{ duration: '10s', target: 2 }];
}
if (__ENV.MODE === 'browse-and-publish') {
  scenarios.organizers = {
    executor: 'per-vu-iterations', exec: 'organize',
    startTime: '60s', vus: 4, iterations: 1, maxDuration: '45s'
  };
}

export const options = {
  scenarios,
  thresholds: {
    list_on_time: ['rate>=0.95'],
    checks: ['rate==1'],
    dropped_iterations: ['count==0'],
    http_req_failed: ['rate==0']
  }
};

// Repeat the same mix every ten visits. Only the API calls are simulated.
export function visit() {
  const visitNumber = exec.scenario.iterationInTest;
  const persona = visitNumber % 10;
  const elapsed = (Date.now() - exec.scenario.startTime) / 1000;
  const events = eventList(elapsed);
  if (!events) return;

  const id = events[visitNumber % events.length].id;
  if (persona < 5) {                      // Casual visitor
    poster(id);
    return;
  }

  sleep(1);
  if (persona < 9) {                      // Interested student
    openEvent(id);
    return;
  }

  if (signIn(1 + visitNumber % 100)) {    // Returning student
    openEvent(id);
    sleep(2);
    openEvent(events[(visitNumber + 1) % events.length].id);
  }
}

export function organize() {
  const number = exec.scenario.iterationInTest + 1;
  if (signIn(200 + number)) publish(number);
}
