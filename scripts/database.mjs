import { readFileSync } from 'node:fs';
import { sql } from './mysql.mjs';

const read = file => readFileSync('database/' + file + '.sql', 'utf8');
const task = process.argv[2];

if (task === 'reset' || task === 'large') {
  console.log('Rebuilding the local campus dataset…');
  sql('DROP TABLE IF EXISTS registrations, listings, events, users;\n'
    + read('init/01-schema') + '\n' + read('init/02-campus'));
  if (task === 'large') {
    sql(read('large'));
  }
}

console.log(sql(read('check'), true));
