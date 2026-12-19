import { execFileSync } from 'node:child_process';

function docker(...args) {
  return execFileSync('docker', args, { encoding: 'utf8' }).trim();
}

const [limit, target = 'db', ...extra] = process.argv.slice(2);
const services = ['backend', 'db'];
if (extra.length || !services.includes(target) || (limit && !['1', '2'].includes(limit))) {
  console.error('Use mise run cpu, mise run cpu 1, mise run cpu 2 backend or mise run cpu 2 db.');
  process.exit(1);
}

const containers = services.map(service => docker('compose', 'ps', '-q', service));
if (containers.some(id => !id)) {
  console.error('Start the app with mise run dev and wait for Spring Boot and MySQL.');
  process.exit(1);
}

// Give extra CPU to only one service at a time. Keep the second backend at its default.
for (const [index, service] of services.entries()) {
  const id = containers[index];
  const cpus = service === target ? limit : '1';
  if (limit) docker('update', '--cpus', cpus, id);
  const nanoCpus = docker('inspect', '--format', '{{.HostConfig.NanoCpus}}', id);
  const actual = Number(nanoCpus) / 1e9;
  console.log(service, 'CPU limit:', actual || 'unlimited');
  if (limit && actual !== Number(cpus)) process.exitCode = 1;
}
