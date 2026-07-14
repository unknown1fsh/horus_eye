#!/usr/bin/env node
/**
 * Horus Eye dev preflight.
 * Verifies the local services the backend needs (Postgres, Redis) are
 * reachable before launching `mvn spring-boot:run` + `ng serve`.
 *
 * Exits with code 1 if a required service is down, so the chained
 * `concurrently` call in `dev:full` short-circuits with a clear message.
 */
import net from 'node:net';

const RESET = '\x1b[0m';
const DIM = '\x1b[2m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const RED = '\x1b[31m';
const BOLD = '\x1b[1m';

const checks = [
  { host: '127.0.0.1', port: 5432, name: 'PostgreSQL', required: true },
  { host: '127.0.0.1', port: 6379, name: 'Redis (Memurai)', required: false }
];

function probe(host, port, timeout = 1500) {
  return new Promise(resolve => {
    const socket = new net.Socket();
    let settled = false;
    const done = ok => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeout);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
    socket.connect(port, host);
  });
}

console.log(`${BOLD}horus-eye preflight${RESET}${DIM} — verifying dev dependencies${RESET}`);

let hasFatal = false;
for (const c of checks) {
  const ok = await probe(c.host, c.port);
  const padded = c.name.padEnd(18);
  const target = `${DIM}${c.host}:${c.port}${RESET}`;
  if (ok) {
    console.log(`  ${GREEN}✓${RESET} ${padded} ${target}  up`);
  } else if (c.required) {
    console.log(`  ${RED}✗${RESET} ${padded} ${target}  ${RED}unreachable${RESET}`);
    hasFatal = true;
  } else {
    console.log(`  ${YELLOW}⚠${RESET} ${padded} ${target}  ${YELLOW}unreachable (optional)${RESET}`);
  }
}

if (hasFatal) {
  console.error('');
  console.error(`${RED}${BOLD}PostgreSQL is required to start the backend.${RESET}`);
  console.error('');
  console.error('Start it via one of:');
  console.error(`  ${DIM}# Native Windows service (admin shell):${RESET}`);
  console.error('  net start postgresql-x64-18');
  console.error('');
  console.error(`  ${DIM}# Or Docker:${RESET}`);
  console.error('  docker compose --env-file .env -f docker/docker-compose.yml up -d --wait postgres redis');
  console.error('');
  process.exit(1);
}

console.log(`${DIM}preflight ok${RESET}\n`);
