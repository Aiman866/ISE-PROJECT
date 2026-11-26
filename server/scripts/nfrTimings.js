// S17: NFR-02 timings against a running server (demo data from `npm run seed:demo`).
// Usage: node scripts/nfrTimings.js [baseUrl] [runs]   (default http://localhost:4000, 10 runs)
// NFR-02: match results within 3 s; profiles load and requests are confirmed within 2 s;
// each operation 10 times, at least 9 of 10 within the limit.
// The confirmation runs create one demo ride and seat requests; the ride is cancelled and the
// notifications they caused are cleared at the end (`npm run seed:demo` also removes rides/seats).
const base = process.argv[2] || 'http://localhost:4000';
const runs = Number(process.argv[3] || 10);

async function signIn(email, password) {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`sign-in ${email} -> ${res.status}`);
  return res.headers.get('set-cookie').split(';')[0];
}

async function call(cookie, path, method = 'GET', body) {
  const start = performance.now();
  const res = await fetch(base + path, {
    method,
    headers: { Cookie: cookie, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const ms = performance.now() - start;
  return { ms, status: res.status, data: text ? JSON.parse(text) : null };
}

const rows = [];
function record(name, request, limit, times) {
  times.sort((a, b) => a - b);
  const within = times.filter((t) => t <= limit).length;
  rows.push(
    `| ${name} | \`${request}\` | ${times.length} | ${Math.round(times[0])} | ${Math.round(times[Math.floor(times.length / 2)])} | ` +
      `${Math.round(times[times.length - 1])} | ${limit} | ${within}/${times.length} | ${within >= Math.ceil(times.length * 0.9) ? 'PASS' : 'FAIL'} |`,
  );
}

async function timeGet(name, cookie, path, limit) {
  const times = [];
  for (let i = 0; i < runs; i++) {
    const { ms, status } = await call(cookie, path);
    if (status !== 200) throw new Error(`${path} -> ${status}`);
    times.push(ms);
  }
  record(name, path, limit, times);
}

function tomorrowAt(hour) {
  const pkt = new Date(Date.now() + 5 * 3600000 + 24 * 3600000); // Pakistan time, tomorrow (D-06)
  return `${pkt.toISOString().slice(0, 10)}T${String(hour).padStart(2, '0')}:00`;
}

(async () => {
  const zara = await signIn('zara.demo@nu.edu.pk', 'demo12345');
  const mehak = await signIn('mehak.demo@nu.edu.pk', 'demo12345'); // Zara has no roommate fields (BR-21)

  // Reads
  await timeGet('Matches: friend', zara, '/api/matches?category=friend', 3000);
  await timeGet('Matches: study partner', zara, '/api/matches?category=studyPartner', 3000);
  await timeGet('Matches: roommate (Mehak)', mehak, '/api/matches?category=roommate', 3000);
  await timeGet('Room Listing search (Mehak)', mehak, '/api/rooms', 3000);
  await timeGet('Ride Offer search', zara, '/api/rides', 3000);
  await timeGet('Own profile', zara, '/api/profiles/me', 2000);
  const other = (await call(zara, '/api/matches?category=friend')).data.results[0].userId;
  await timeGet("Another student's profile", zara, `/api/profiles/${other}`, 2000);
  await timeGet('Connections list', zara, '/api/connections', 2000);
  await timeGet('Notifications', zara, '/api/notifications', 2000);

  // Confirmations: Mehak requests a seat on Zara's ride, Zara accepts, Mehak cancels (×runs)
  const before = new Set();
  for (const who of [zara, mehak]) for (const n of (await call(who, '/api/notifications')).data.notifications) before.add(n.id);
  const ride = await call(zara, '/api/rides', 'POST', { from: 'H-12', to: 'H-11', departureAt: tomorrowAt(23), seatsOffered: 1 });
  if (ride.status !== 201) throw new Error(`create ride -> ${ride.status} ${JSON.stringify(ride.data)}`);
  const rideId = ride.data.ride.id;
  const requestT = [];
  const acceptT = [];
  const cancelT = [];
  for (let i = 0; i < runs; i++) {
    const r = await call(mehak, `/api/rides/${rideId}/seats`, 'POST');
    if (r.status !== 201) throw new Error(`seat request -> ${r.status} ${JSON.stringify(r.data)}`);
    requestT.push(r.ms);
    const a = await call(zara, `/api/rides/seats/${r.data.seat.id}/accept`, 'POST');
    if (a.status !== 200) throw new Error(`accept -> ${a.status}`);
    acceptT.push(a.ms);
    const c = await call(mehak, `/api/rides/seats/${r.data.seat.id}/cancel`, 'POST');
    if (c.status !== 200) throw new Error(`cancel -> ${c.status}`);
    cancelT.push(c.ms);
  }
  record('Confirm: send seat request', 'POST /api/rides/:id/seats', 2000, requestT);
  record('Confirm: accept seat request (transaction)', 'POST /api/rides/seats/:id/accept', 2000, acceptT);
  record('Confirm: cancel accepted seat (transaction)', 'POST /api/rides/seats/:id/cancel', 2000, cancelT);

  // Clean up: cancel the ride, clear only the notifications this run created
  await call(zara, `/api/rides/${rideId}/cancel`, 'POST');
  for (const who of [zara, mehak]) {
    const ids = (await call(who, '/api/notifications')).data.notifications.map((n) => n.id).filter((id) => !before.has(id));
    if (ids.length) await call(who, '/api/notifications/clear', 'POST', { ids });
  }

  console.log('| Check | Request | Runs | Min ms | Median ms | Max ms | Limit ms | Within limit | Result |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  console.log(rows.join('\n'));
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
