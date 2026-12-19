// One k6 process per step. Reuse the Lab 2 student journey.
import { visit } from './workload.js';

const rate = Number(__ENV.VISITS);
export const options = {
  scenarios: {
    students: {
      executor: 'constant-arrival-rate',
      rate,
      timeUnit: '1s',
      duration: __ENV.SECONDS_PER_STEP + 's',
      preAllocatedVUs: Math.max(12, 2 * rate),
      gracefulStop: '20s'
    }
  }
};

export default visit;

// Send only this step's results to the Node process that raises the load.
export function handleSummary(data) {
  const metrics = data.metrics;
  const lists = metrics.list_on_time?.values;
  const p95 = metrics.list_latency?.values['p(95)'];
  return { stdout: JSON.stringify({
    visits: metrics.iterations?.values.count ?? 0,
    lists: lists ? lists.passes + lists.fails : 0,
    onTime: lists?.rate ?? 0,
    p95: p95 == null ? null : Number(p95.toFixed(1)),
    errorRate: metrics.http_req_failed?.values.rate ?? 1,
    failedChecks: metrics.checks?.values.fails ?? 0,
    dropped: metrics.dropped_iterations?.values.count ?? 0
  }) };
}
