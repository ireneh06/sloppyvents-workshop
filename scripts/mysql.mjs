import { execFileSync } from 'node:child_process';

export function sql(statement, table = false) {
  const format = table ? '--table' : '--skip-column-names';
  return execFileSync('docker', [
    'compose', 'exec', '-T', '-e', 'MYSQL_PWD=workshop', 'db',
    'mysql', '--default-character-set=utf8mb4', '-ustudent', 'campus', format
  ], { input: statement, encoding: 'utf8' }).trim();
}
