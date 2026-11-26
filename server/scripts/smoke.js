// Development smoke checks against the running dev server (HD-37: quick check per slice).
// Usage: node scripts/smoke.js <scenario>   (server must be running on :4000, demo data seeded)
const BASE = 'http://localhost:4000/api';

class Session {
  constructor(name) {
    this.name = name;
    this.cookie = '';
  }

  async call(method, path, body) {
    const res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', Cookie: this.cookie },
      body: body ? JSON.stringify(body) : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) this.cookie = setCookie.split(';')[0];
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    return { status: res.status, data };
  }

  async login(email, password = 'demo12345') {
    const r = await this.call('POST', '/auth/login', { email, password });
    if (r.status !== 200) throw new Error(`${this.name} login failed: ${r.status}`);
    this.id = r.data.user.id;
    return this;
  }
}

const pktIn = (days, hour) => {
  const d = new Date(Date.now() + days * 86400000 + 5 * 3600000);
  return `${d.toISOString().slice(0, 10)}T${String(hour).padStart(2, '0')}:00`;
};

const scenarios = {
  async rides() {
    const owner = await new Session('omar').login('omar.demo@nu.edu.pk');
    const rider = await new Session('mehak').login('mehak.demo@nu.edu.pk');
    const created = await owner.call('POST', '/rides', { from: 'G-13', to: 'H-12', departureAt: pktIn(2, 8), seatsOffered: 1 });
    console.log('create ride', created.status, created.data?.ride?.freeSeats ?? created.data);
    const dup = await owner.call('POST', '/rides', { from: 'G-13', to: 'I-8', departureAt: pktIn(2, 8), seatsOffered: 2 });
    console.log('same date+time again (BR-07)', dup.status, dup.data?.error);
    const past = await owner.call('POST', '/rides', { from: 'G-13', to: 'I-8', departureAt: pktIn(-1, 8), seatsOffered: 2 });
    console.log('past departure (HD-12)', past.status);
    const found = await rider.call('GET', '/rides?to=H-12');
    console.log('rider search to H-12 finds it', found.data.rides.some((r) => r.id === created.data.ride.id));
    const seat = await rider.call('POST', `/rides/${created.data.ride.id}/seats`);
    console.log('request seat', seat.status);
    const before = await rider.call('GET', `/profiles/${owner.id}`);
    console.log('contact before accept', before.data.profile.contactNumber ?? 'hidden');
    const accept = await owner.call('POST', `/rides/seats/${seat.data.seat.id}/accept`);
    console.log('accept', accept.status);
    const after = await rider.call('GET', `/profiles/${owner.id}`);
    console.log('contact after accept', after.data.profile.contactNumber ?? 'hidden');
    const full = await rider.call('GET', '/rides?to=H-12');
    console.log('full ride hidden from search', !full.data.rides.some((r) => r.id === created.data.ride.id));
    const cancel = await owner.call('POST', `/rides/${created.data.ride.id}/cancel`);
    console.log('owner cancels ride', cancel.status);
    const gone = await rider.call('GET', `/profiles/${owner.id}`);
    console.log('contact after cancel', gone.data.profile.contactNumber ?? 'hidden');
  },
};

scenarios.expenses = async function expenses() {
  const payer = await new Session('kamran').login('kamran.demo@nust.edu.pk');
  const sara = await new Session('sara').login('sara.demo@nu.edu.pk'); // connected to Kamran in the S05 smoke test
  const stranger = await new Session('hira').login('hira.demo@seecs.edu.pk');
  const date = new Date().toISOString().slice(0, 10);
  const notConnected = await payer.call('POST', '/expenses', { title: 'Test', total: 1000, date, splitType: 'equal', participantIds: [stranger.id] });
  console.log('non-connected participant (EC-19)', notConnected.status);
  const badCustom = await payer.call('POST', '/expenses', { title: 'Dinner', total: 3000, date, splitType: 'custom', participantIds: [sara.id], amounts: { [payer.id]: 1000, [sara.id]: 1500 } });
  console.log('custom amounts not adding up (EC-20)', badCustom.status, badCustom.data?.error);
  const created = await payer.call('POST', '/expenses', { title: 'Electricity', total: 1001, date, splitType: 'equal', participantIds: [sara.id] });
  console.log('equal split 1001 / 2', created.status, created.data.expense.shares.map((s) => `${s.isPayer ? 'payer' : 'sara'}:${s.amount}${s.paid ? ' paid' : ''}`).join(', '));
  const saraView = await sara.call('GET', '/expenses');
  console.log('sara sees she owes', saraView.data.expenses.find((e) => e.id === created.data.expense.id).youOwe);
  const edit = await payer.call('PUT', `/expenses/${created.data.expense.id}`, { title: 'Electricity (Nov)', total: 1200, date, splitType: 'equal', participantIds: [sara.id] });
  console.log('edit before any payment', edit.status);
  const paid = await payer.call('POST', `/expenses/${created.data.expense.id}/shares/${sara.id}/paid`);
  console.log('mark paid -> status', paid.data.expense.status);
  const lockedEdit = await payer.call('PUT', `/expenses/${created.data.expense.id}`, { title: 'Electricity (changed)', total: 1200, date, splitType: 'equal', participantIds: [sara.id] });
  console.log('edit after payment (BR-10)', lockedEdit.status);
  const saraTries = await sara.call('POST', `/expenses/${created.data.expense.id}/shares/${sara.id}/paid`);
  console.log('participant marks own share (only payer may)', saraTries.status);
};

// Deletes a demo account — re-run `npm run seed:demo` afterwards to restore it.
scenarios.deleteAccount = async function deleteAccount() {
  const rida = await new Session('rida').login('rida.demo@comsats.edu.pk');
  const mehak = await new Session('mehak').login('mehak.demo@nu.edu.pk');
  const kamran = await new Session('kamran').login('kamran.demo@nust.edu.pk');
  const listing = (await mehak.call('GET', '/rooms')).data.listings.find((l) => l.ownerId === rida.id);
  console.log('rida has a listing visible to mehak', Boolean(listing));
  console.log('mehak requests rida\'s listing', (await mehak.call('POST', `/rooms/${listing.id}/request`)).status);
  const conn = await kamran.call('POST', '/connections/requests', { recipientId: rida.id, category: 'friend' });
  await rida.call('POST', `/connections/requests/${conn.data.request.id}/accept`);
  const date = new Date().toISOString().slice(0, 10);
  const exp = await kamran.call('POST', '/expenses', { title: 'Groceries', total: 900, date, splitType: 'equal', participantIds: [rida.id] });
  console.log('kamran shares an expense with rida', exp.status);

  console.log('wrong password', (await rida.call('DELETE', '/students/me', { password: 'nope' })).status);
  console.log('delete account', (await rida.call('DELETE', '/students/me', { password: 'demo12345' })).status);

  console.log('rida can no longer sign in', (await new Session('x').call('POST', '/auth/login', { email: 'rida.demo@comsats.edu.pk', password: 'demo12345' })).status);
  console.log('listing gone from search', !(await mehak.call('GET', '/rooms')).data.listings.some((l) => l.ownerId === rida.id));
  const notes = (await mehak.call('GET', '/notifications')).data.notifications.map((n) => n.type);
  console.log('mehak told the listing is unavailable', notes.includes('room.unavailable'));
  const expense = (await kamran.call('GET', '/expenses')).data.expenses.find((e) => e.id === exp.data.expense.id);
  console.log('expense kept, rida shown as deleted', expense.shares.map((s) => (s.deleted ? 'Deleted student' : s.isPayer ? 'payer' : s.userId)).join(', '));
  console.log('kamran no longer connected to rida', !(await kamran.call('GET', '/connections')).data.connections.some((c) => c.userId === rida.id));
};

// S14–S16: rides are booked through the API, then their departure is moved into the past directly
// in the dev database (the API correctly refuses past departures). Dev data only.
async function bookDepartedSeat(owner, rider, hoursAgo, hour) {
  const mongoose = require('mongoose');
  const config = require('../src/config');
  const ride = (await owner.call('POST', '/rides', { from: 'G-13', to: 'H-12', departureAt: pktIn(3, hour), seatsOffered: 1 })).data.ride;
  const seat = (await rider.call('POST', `/rides/${ride.id}/seats`)).data.seat;
  await owner.call('POST', `/rides/seats/${seat.id}/accept`);
  if (mongoose.connection.readyState !== 1) await mongoose.connect(config.mongo.url, { dbName: config.mongo.dbName });
  await mongoose.connection.db
    .collection('rideOffers')
    .updateOne({ _id: new mongoose.Types.ObjectId(ride.id) }, { $set: { departureAt: new Date(Date.now() - hoursAgo * 3600000) } });
  return { rideId: ride.id, seatId: seat.id };
}

scenarios.completion = async function completion() {
  const owner = await new Session('omar').login('omar.demo@nu.edu.pk');
  const rider = await new Session('mehak').login('mehak.demo@nu.edu.pk');
  const admin = await new Session('admin').login(process.env.ADMIN_EMAIL ?? require('../src/config').admin.email, require('../src/config').admin.password);

  // 1. Both "rode" → Completed at once; rating, correction, second correction refused.
  const a = await bookDepartedSeat(owner, rider, 2, 7);
  const early = await rider.call('POST', `/rides/seats/${a.seatId}/rating`, { stars: 5 });
  console.log('rate before completion (BR-19)', early.status);
  await owner.call('POST', `/rides/seats/${a.seatId}/mark`, { mark: 'rode' });
  await rider.call('POST', `/rides/seats/${a.seatId}/mark`, { mark: 'rode' });
  const seatA = (await rider.call('GET', `/rides/${a.rideId}`)).data.ride.mySeat.completion;
  console.log('both rode → outcome', seatA.outcome, '| canRate', seatA.canRate);
  console.log('rate 0 stars', (await rider.call('POST', `/rides/seats/${a.seatId}/rating`, { stars: 0 })).status);
  console.log('rate 3', (await rider.call('POST', `/rides/seats/${a.seatId}/rating`, { stars: 3 })).status);
  console.log('correct to 4', (await rider.call('POST', `/rides/seats/${a.seatId}/rating`, { stars: 4 })).status);
  console.log('second correction', (await rider.call('POST', `/rides/seats/${a.seatId}/rating`, { stars: 1 })).status);
  const search = (await rider.call('GET', '/rides')).data.rides.find((r) => r.ownerId === owner.id);
  console.log('owner rating shown to others', JSON.stringify(search?.owner?.rating ?? 'no upcoming ride listed'));

  // 2. Window closed: rider "I rode", owner "No-show" → Disputed → admin.
  const b = await bookDepartedSeat(owner, rider, 47, 9);
  await owner.call('POST', `/rides/seats/${b.seatId}/mark`, { mark: 'noShow' });
  await rider.call('POST', `/rides/seats/${b.seatId}/mark`, { mark: 'rode' });
  await mongooseShift(b.rideId, 49);
  const disputes = (await admin.call('GET', '/admin/disputes')).data.disputes;
  const d = disputes.find((x) => x.seatId === b.seatId);
  console.log('after 48 h → in admin queue', d?.kind, d?.ownerMark, d?.riderMark);
  console.log('late mark refused', (await rider.call('POST', `/rides/seats/${b.seatId}/mark`, { mark: 'didNotRide' })).status);
  console.log('admin: confirm no-show', (await admin.call('POST', `/admin/disputes/${b.seatId}/confirmation`, { decision: 'noShow' })).status);
  console.log('decide twice', (await admin.call('POST', `/admin/disputes/${b.seatId}/confirmation`, { decision: 'completed' })).status);
  console.log('rider no-show count now', (await rider.call('GET', '/rides/mine')).data.myNoShows);

  // 3. Owner challenges the rating from step 1; admin removes it.
  const received = (await owner.call('GET', '/rides/ratings/received')).data.ratings.find((r) => r.seatId === a.seatId);
  console.log('owner sees rating without rider name', received.stars, Object.keys(received).includes('riderId'));
  console.log('challenge with no ground', (await owner.call('POST', `/rides/seats/${a.seatId}/challenge`, { ground: 'low' })).status);
  console.log('challenge', (await owner.call('POST', `/rides/seats/${a.seatId}/challenge`, { ground: 'notOnRide' })).status);
  console.log('challenge again', (await owner.call('POST', `/rides/seats/${a.seatId}/challenge`, { ground: 'notOnRide' })).status);
  console.log('admin: remove rating', (await admin.call('POST', `/admin/disputes/${a.seatId}/challenge`, { decision: 'remove' })).status);
  console.log('rider cannot re-rate', (await rider.call('POST', `/rides/seats/${a.seatId}/rating`, { stars: 5 })).status);

  await require('mongoose').disconnect();
};

async function mongooseShift(rideId, hoursAgo) {
  const mongoose = require('mongoose');
  await mongoose.connection.db
    .collection('rideOffers')
    .updateOne({ _id: new mongoose.Types.ObjectId(rideId) }, { $set: { departureAt: new Date(Date.now() - hoursAgo * 3600000) } });
}

const name = process.argv[2];
if (!scenarios[name]) {
  console.error(`Scenarios: ${Object.keys(scenarios).join(', ')}`);
  process.exit(1);
}
scenarios[name]().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
