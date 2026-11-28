// Shared Expenses (FR-12, FR-13; BR-10, BR-11, BR-16; EC-19 … EC-22; PRD D-04, D-05).
// Level 3: depends on Connections and Notifications only — never on the policy (BR-11:
// blocking does not remove expenses) and never on Profiles (names are resolved by the client).
// No money moves through the platform; this is a record.
const mongoose = require('mongoose');

const { SharedExpense } = require('./expense.model');
const errors = require('../../shared/errors');
const { withTransaction } = require('../../infrastructure/transaction');

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value) && String(value).length === 24;
const NOT_FOUND = 'This expense is no longer available.';

// D-04: equal split in whole rupees; the payer's share takes the remainder.
function equalShares(total, payerId, participantIds) {
  const people = participantIds.length + 1;
  const each = Math.floor(total / people);
  return [
    { userId: payerId, isPayer: true, amount: total - each * participantIds.length },
    ...participantIds.map((userId) => ({ userId, isPayer: false, amount: each })),
  ];
}

function createExpenseService({ config, clock, connections, notifications }) {
  const limits = config.expenses;

  const toView = (doc, viewerId) => {
    const shares = doc.shares.map((s) => ({
      userId: s.userId ? String(s.userId) : null,
      deleted: s.deleted,
      isPayer: s.isPayer,
      amount: s.amount,
      paid: s.paid,
      owes: s.isPayer || s.paid ? 0 : s.amount,
    }));
    const isPayer = !doc.payerDeleted && doc.payerId && String(doc.payerId) === String(viewerId);
    const anyOtherPaid = doc.shares.some((s) => !s.isPayer && s.paid);
    return {
      id: String(doc._id),
      title: doc.title,
      total: doc.total,
      date: doc.date,
      splitType: doc.splitType,
      payerId: doc.payerId ? String(doc.payerId) : null,
      payerDeleted: doc.payerDeleted,
      status: doc.status,
      shares,
      outstanding: shares.reduce((sum, s) => sum + s.owes, 0),
      youOwe: shares.find((s) => s.userId === String(viewerId))?.owes ?? 0,
      isPayer,
      canEdit: Boolean(isPayer) && !anyOtherPaid, // BR-10
      createdAt: doc.createdAt,
    };
  };

  async function validateInput(user, body) {
    if (!body || typeof body !== 'object') throw errors.badRequest('Expense details are missing.');
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < limits.titleMinLength || title.length > limits.titleMaxLength) {
      throw errors.badRequest(`Title must be ${limits.titleMinLength}–${limits.titleMaxLength} characters.`, { field: 'title' });
    }
    const total = Number(body.total);
    if (!Number.isInteger(total) || total < limits.totalMin || total > limits.totalMax) {
      throw errors.badRequest(`Amount must be a whole number of rupees from ${limits.totalMin} to ${limits.totalMax.toLocaleString()}.`, { field: 'total' });
    }
    const date = typeof body.date === 'string' ? body.date.trim() : '';
    if (!DATE_PATTERN.test(date) || Number.isNaN(new Date(`${date}T00:00:00Z`).getTime())) {
      throw errors.badRequest('Enter the date of the bill.', { field: 'date' });
    }

    const ids = [...new Set((body.participantIds ?? []).map(String))].filter((id) => id !== String(user.id));
    if (ids.length === 0) throw errors.badRequest('Choose at least one connected student to split with.', { field: 'participantIds' });
    if (ids.length > limits.maxParticipants) {
      throw errors.badRequest(`You can split with at most ${limits.maxParticipants} students.`, { field: 'participantIds' });
    }
    // EC-19: only students connected (any category) at save time may take part.
    const connected = await connections.connectedUserIds(user.id);
    const notConnected = ids.filter((id) => !isObjectId(id) || !connected.has(id));
    if (notConnected.length > 0) {
      throw errors.badRequest('You can only split with students you are connected with. Someone you chose is no longer connected.', {
        field: 'participantIds',
        notConnected,
      });
    }

    let shares;
    if (body.splitType === 'equal') {
      shares = equalShares(total, user.id, ids);
    } else if (body.splitType === 'custom') {
      const amounts = body.amounts ?? {};
      const amountOf = (id) => Number(amounts[id]);
      const all = [String(user.id), ...ids];
      if (all.some((id) => !Number.isInteger(amountOf(id)) || amountOf(id) < 0)) {
        throw errors.badRequest('Each amount must be a whole number of rupees (0 or more).', { field: 'amounts' });
      }
      const sum = all.reduce((s, id) => s + amountOf(id), 0);
      if (sum !== total) {
        throw errors.badRequest(`The amounts must add up to the total (PKR ${total.toLocaleString()}); they add up to PKR ${sum.toLocaleString()}.`, { field: 'amounts' }); // EC-20
      }
      shares = all.map((id) => ({ userId: id, isPayer: id === String(user.id), amount: amountOf(id) }));
    } else {
      throw errors.badRequest('Choose an equal or a custom split.', { field: 'splitType' });
    }
    // D-05: the payer's own share counts as paid from the start.
    shares = shares.map((s) => ({ ...s, paid: s.isPayer, paidAt: s.isPayer ? clock.now() : null }));
    return { title, total, date, splitType: body.splitType, shares, participantIds: ids };
  }

  async function notifyParticipants(participantIds, type, text, link, session) {
    for (const recipientId of participantIds) {
      await notifications.notify({ recipientId, type, text, link }, session);
    }
  }

  async function create(user, body) {
    const { participantIds, ...fields } = await validateInput(user, body);
    return withTransaction(async (session) => {
      const [doc] = await SharedExpense.create([{ payerId: user.id, ...fields }], { session });
      await notifyParticipants(participantIds, 'expense.created', `You were added to a shared expense: “${fields.title}”.`, '/expenses', session);
      return toView(doc, user.id);
    });
  }

  async function listMine(userId) {
    const docs = await SharedExpense.find({ 'shares.userId': userId }).sort({ createdAt: -1 }).limit(100).lean();
    return docs.map((d) => toView(d, userId));
  }

  // S27 (PRD D-29): settle-up per person over unpaid shares of open expenses. For each other
  // student: what they still owe you (you paid) and what you still owe them (they paid); deleted
  // students are grouped as one "Deleted student" line (BR-16). Read-only: marking paid is unchanged.
  async function settleUp(userId) {
    const me = String(userId);
    const docs = await SharedExpense.find({ 'shares.userId': userId, status: 'open' }).lean();
    const people = new Map();
    const line = (key) => {
      if (!people.has(key)) people.set(key, { userId: key === 'deleted' ? null : key, deleted: key === 'deleted', owesYou: 0, youOwe: 0, bills: new Set() });
      return people.get(key);
    };
    for (const doc of docs) {
      const iPaid = !doc.payerDeleted && doc.payerId && String(doc.payerId) === me;
      for (const s of doc.shares) {
        if (s.isPayer || s.paid) continue;
        if (iPaid) {
          const entry = line(s.userId ? String(s.userId) : 'deleted');
          entry.owesYou += s.amount;
          entry.bills.add(String(doc._id));
        } else if (s.userId && String(s.userId) === me) {
          const entry = line(doc.payerDeleted || !doc.payerId ? 'deleted' : String(doc.payerId));
          entry.youOwe += s.amount;
          entry.bills.add(String(doc._id));
        }
      }
    }
    const list = [...people.values()]
      .map(({ bills, ...p }) => ({ ...p, net: p.owesYou - p.youOwe, bills: bills.size }))
      .sort((a, b) => Math.abs(b.net) - Math.abs(a.net) || b.bills - a.bills);
    return {
      owedToYou: list.reduce((sum, p) => sum + p.owesYou, 0),
      youOwe: list.reduce((sum, p) => sum + p.youOwe, 0),
      people: list,
    };
  }

  async function getOne(userId, expenseId) {
    const doc = isObjectId(expenseId) ? await SharedExpense.findOne({ _id: expenseId, 'shares.userId': userId }).lean() : null;
    if (!doc) throw errors.notFound(NOT_FOUND);
    return toView(doc, userId);
  }

  // BR-10 / EC-21: change only while no other share is paid — checked in the same update.
  const unchangedFilter = (expenseId, payerId) => ({
    _id: expenseId,
    payerId,
    payerDeleted: false,
    shares: { $not: { $elemMatch: { isPayer: false, paid: true } } },
  });

  async function update(user, expenseId, body) {
    await getOne(user.id, expenseId);
    const { participantIds, ...fields } = await validateInput(user, body);
    return withTransaction(async (session) => {
      const doc = await SharedExpense.findOneAndUpdate(unchangedFilter(expenseId, user.id), { $set: fields }, { session, returnDocument: 'after' });
      if (!doc) throw errors.conflict('Only the payer can edit this expense, and only before any share is marked paid.');
      await notifyParticipants(participantIds, 'expense.updated', `A shared expense was changed: “${fields.title}”.`, '/expenses', session);
      return toView(doc, user.id);
    });
  }

  async function remove(user, expenseId) {
    await getOne(user.id, expenseId);
    const result = await SharedExpense.deleteOne(unchangedFilter(expenseId, user.id));
    if (result.deletedCount === 0) throw errors.conflict('Only the payer can delete this expense, and only before any share is marked paid.');
  }

  // FR-13 / BR-10: only the payer marks a participant's share as paid; when every other share is
  // paid, the expense is settled.
  async function markPaid(user, expenseId, participantId) {
    await getOne(user.id, expenseId);
    return withTransaction(async (session) => {
      const doc = await SharedExpense.findOneAndUpdate(
        { _id: expenseId, payerId: user.id, payerDeleted: false, shares: { $elemMatch: { userId: participantId, isPayer: false, paid: false } } },
        { $set: { 'shares.$.paid': true, 'shares.$.paidAt': clock.now() } },
        { session, returnDocument: 'after' },
      );
      if (!doc) throw errors.conflict('Only the payer can mark shares paid, and this share is not open.');
      if (doc.shares.every((s) => s.paid) && doc.status !== 'settled') {
        doc.status = 'settled';
        doc.settledAt = clock.now();
        await doc.save({ session });
      }
      await notifications.notify(
        { recipientId: participantId, type: 'expense.paid', text: `Your share of “${doc.title}” was marked as paid.`, link: '/expenses' },
        session,
      );
      return toView(doc, user.id);
    });
  }

  // Account deletion / removal (BR-12, BR-16): Shared Expenses stay; the student's shares are
  // attributed to "Deleted student", and expenses they paid can no longer be changed.
  async function anonymiseUser(userId, session) {
    await SharedExpense.updateMany(
      { 'shares.userId': userId },
      { $set: { 'shares.$[mine].userId': null, 'shares.$[mine].deleted': true } },
      { arrayFilters: [{ 'mine.userId': new mongoose.Types.ObjectId(String(userId)) }], session },
    );
    await SharedExpense.updateMany({ payerId: userId }, { $set: { payerId: null, payerDeleted: true } }, { session });
  }

  return { create, listMine, settleUp, getOne, update, remove, markPaid, anonymiseUser };
}

module.exports = { createExpenseService, equalShares };
