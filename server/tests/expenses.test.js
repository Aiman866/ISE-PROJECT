// S12 — Shared Expenses (FR-12, FR-13; BR-10, BR-11; EC-19 … EC-22; PRD D-04, D-05).
// Test IDs match evidence/slices/S12-expenses/tests.md.
const { startTestApp, stopTestApp, resetDatabase, studentWithProfile } = require('./helpers/testApp');

let ctx;
let payer;
let sara;
let ali;

const expense = (participantIds, overrides = {}) => ({
  title: 'Electricity bill',
  total: 3000,
  date: '2026-11-24',
  splitType: 'equal',
  participantIds,
  ...overrides,
});

async function connect(a, b, category = 'friend') {
  const sent = await a.agent.post('/api/connections/requests').send({ recipientId: b.userId, category }).expect(201);
  await b.agent.post(`/api/connections/requests/${sent.body.request.id}/accept`).expect(200);
}

beforeAll(async () => {
  ctx = await startTestApp();
});

beforeEach(async () => {
  await resetDatabase(ctx);
  payer = await studentWithProfile(ctx, 'payer@nu.edu.pk', { name: 'Paula Payer' });
  sara = await studentWithProfile(ctx, 'sara@nu.edu.pk', { name: 'Sara Share' });
  ali = await studentWithProfile(ctx, 'ali@nu.edu.pk', { name: 'Ali Share' });
  await connect(payer, sara);
  await connect(payer, ali, 'studyPartner');
});

afterAll(async () => {
  await stopTestApp();
});

const create = (body) => payer.agent.post('/api/expenses').send(body);
const shareOf = (exp, student) => exp.shares.find((s) => s.userId === student.userId);
const notificationTypes = async (student) => (await student.agent.get('/api/notifications').expect(200)).body.notifications.map((n) => n.type);

describe('Record an expense (FR-12)', () => {
  test('T01 AC-FR12-1 equal split of PKR 3,000 between three: 1,000 each; payer share paid; participants notified', async () => {
    const { expense: exp } = (await create(expense([sara.userId, ali.userId])).expect(201)).body;
    expect(exp.shares.map((s) => [s.isPayer, s.amount, s.paid])).toEqual([
      [true, 1000, true],
      [false, 1000, false],
      [false, 1000, false],
    ]);
    expect(exp).toMatchObject({ status: 'open', outstanding: 2000, isPayer: true, canEdit: true });
    expect(await notificationTypes(sara)).toContain('expense.created');
    expect(await notificationTypes(ali)).toContain('expense.created');
  });

  test('T02 D-04 an uneven equal split gives the remainder to the payer (1,001 → 501 + 500)', async () => {
    const { expense: exp } = (await create(expense([sara.userId], { total: 1001 })).expect(201)).body;
    expect(exp.shares.map((s) => s.amount)).toEqual([501, 500]);
    expect(exp.shares.reduce((sum, s) => sum + s.amount, 0)).toBe(1001);
  });

  test('T03 custom split must add up to the total exactly (EC-20)', async () => {
    const bad = await create(
      expense([sara.userId], { splitType: 'custom', amounts: { [payer.userId]: 1000, [sara.userId]: 1500 } }),
    ).expect(400);
    expect(bad.body.error).toMatch(/add up to the total/);
    const { expense: exp } = (
      await create(expense([sara.userId], { splitType: 'custom', amounts: { [payer.userId]: 1000, [sara.userId]: 2000 } })).expect(201)
    ).body;
    expect(shareOf(exp, sara).amount).toBe(2000);
  });

  test('T04 EC-19 only connected students can take part', async () => {
    const stranger = await studentWithProfile(ctx, 'stranger@nu.edu.pk', { name: 'Stranger' });
    const res = await create(expense([stranger.userId])).expect(400);
    expect(res.body.error).toMatch(/connected/);
    await create(expense(['not-an-id'])).expect(400);
  });

  test('T05 validation: title, amount range and whole rupees, date, at least one participant', async () => {
    await create(expense([sara.userId], { title: 'x' })).expect(400);
    await create(expense([sara.userId], { total: 0 })).expect(400);
    await create(expense([sara.userId], { total: 1000001 })).expect(400);
    await create(expense([sara.userId], { total: 10.5 })).expect(400);
    await create(expense([sara.userId], { date: '24/11/2026' })).expect(400);
    await create(expense([])).expect(400);
    await create(expense([payer.userId])).expect(400); // only yourself
  });
});

describe('Who owes what (FR-13)', () => {
  test('T06 AC-FR13-1 each participant sees what they owe; outsiders cannot see the expense', async () => {
    const { expense: exp } = (await create(expense([sara.userId, ali.userId])).expect(201)).body;
    const saraView = (await sara.agent.get('/api/expenses').expect(200)).body.expenses[0];
    expect(saraView).toMatchObject({ id: exp.id, youOwe: 1000, isPayer: false, canEdit: false });
    const outsider = await studentWithProfile(ctx, 'out@nu.edu.pk', { name: 'Outsider' });
    expect((await outsider.agent.get('/api/expenses').expect(200)).body.expenses).toEqual([]);
    await outsider.agent.get(`/api/expenses/${exp.id}`).expect(404);
  });

  test('T07 AC-FR13-2 payer marks shares paid; participant notified; settled when all are paid', async () => {
    const { expense: exp } = (await create(expense([sara.userId, ali.userId])).expect(201)).body;
    const first = await payer.agent.post(`/api/expenses/${exp.id}/shares/${sara.userId}/paid`).expect(200);
    expect(first.body.expense).toMatchObject({ status: 'open', outstanding: 1000 });
    expect(await notificationTypes(sara)).toContain('expense.paid');
    const second = await payer.agent.post(`/api/expenses/${exp.id}/shares/${ali.userId}/paid`).expect(200);
    expect(second.body.expense).toMatchObject({ status: 'settled', outstanding: 0 });
  });

  test('T08 BR-10 only the payer marks paid; a share cannot be marked twice', async () => {
    const { expense: exp } = (await create(expense([sara.userId])).expect(201)).body;
    await sara.agent.post(`/api/expenses/${exp.id}/shares/${sara.userId}/paid`).expect(409);
    await payer.agent.post(`/api/expenses/${exp.id}/shares/${sara.userId}/paid`).expect(200);
    await payer.agent.post(`/api/expenses/${exp.id}/shares/${sara.userId}/paid`).expect(409);
  });
});

describe('Edit and delete (BR-10, EC-21)', () => {
  test('T09 payer can edit before any payment; participants are notified', async () => {
    const { expense: exp } = (await create(expense([sara.userId])).expect(201)).body;
    const edited = await payer.agent.put(`/api/expenses/${exp.id}`).send(expense([sara.userId, ali.userId], { title: 'Electricity (Nov)', total: 3300 })).expect(200);
    expect(edited.body.expense.shares.map((s) => s.amount)).toEqual([1100, 1100, 1100]);
    expect(await notificationTypes(ali)).toContain('expense.updated');
  });

  test('T10 once any share is paid, edit and delete are refused', async () => {
    const { expense: exp } = (await create(expense([sara.userId, ali.userId])).expect(201)).body;
    await payer.agent.post(`/api/expenses/${exp.id}/shares/${sara.userId}/paid`).expect(200);
    await payer.agent.put(`/api/expenses/${exp.id}`).send(expense([sara.userId], { title: 'Changed' })).expect(409);
    await payer.agent.delete(`/api/expenses/${exp.id}`).expect(409);
    const view = (await payer.agent.get(`/api/expenses/${exp.id}`).expect(200)).body.expense;
    expect(view.canEdit).toBe(false);
  });

  test('T11 participants cannot edit or delete; the payer can delete an unpaid expense', async () => {
    const { expense: exp } = (await create(expense([sara.userId])).expect(201)).body;
    await sara.agent.put(`/api/expenses/${exp.id}`).send(expense([payer.userId])).expect(409);
    await sara.agent.delete(`/api/expenses/${exp.id}`).expect(409);
    await payer.agent.delete(`/api/expenses/${exp.id}`).expect(204);
    expect((await sara.agent.get('/api/expenses').expect(200)).body.expenses).toEqual([]);
  });
});

describe('Connections ending (BR-11)', () => {
  test('T12 blocking or unfriending keeps existing expenses; a new one with that student is refused', async () => {
    const { expense: exp } = (await create(expense([sara.userId])).expect(201)).body;
    await sara.agent.post(`/api/students/${payer.userId}/block`).expect(200);
    expect((await payer.agent.get(`/api/expenses/${exp.id}`).expect(200)).body.expense.id).toBe(exp.id);
    await payer.agent.post(`/api/expenses/${exp.id}/shares/${sara.userId}/paid`).expect(200);
    await create(expense([sara.userId])).expect(400);
  });
});
