// Connection Requests and Connections (FR-04, BR-03, BR-04, EC-05, EC-06, D-09, D-18).
// Level 2: depends on Authentication, the Contact Visibility policy and Notifications —
// never on Profiles (AGENTS §4.3). Contact details reach students only through the policy,
// for which this module provides the "has an accepted Connection" fact.
const mongoose = require('mongoose');

const { ConnectionRequest, Connection, Block, CATEGORIES, pairKeyOf } = require('./connection.models');
const errors = require('../../shared/errors');
const { withTransaction } = require('../../infrastructure/transaction');

const DUPLICATE_KEY = 11000;
const CATEGORY_LABELS = { friend: 'friend', studyPartner: 'study partner', roommate: 'roommate' };
const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value) && String(value).length === 24;

const toRequestView = (doc, viewerId) => {
  const incoming = String(doc.recipientId) === String(viewerId);
  return {
    id: doc._id.toString(),
    userId: String(incoming ? doc.senderId : doc.recipientId), // the other student
    direction: incoming ? 'incoming' : 'outgoing',
    category: doc.category,
    status: doc.status,
    createdAt: doc.createdAt,
  };
};

function createConnectionService({ auth, policy, notifications }) {
  // ---- sending -----------------------------------------------------------------------------

  async function sendRequest(user, { recipientId, category, listingId = null } = {}) {
    if (!CATEGORIES.includes(category)) {
      throw errors.badRequest('Choose friend, study partner or roommate.', { field: 'category' });
    }
    if (String(recipientId) === String(user.id)) {
      throw errors.badRequest('You cannot send a request to yourself.', { field: 'recipientId' });
    }
    if (
      !isObjectId(recipientId) ||
      !(await auth.isActiveStudent(recipientId)) ||
      !(await policy.canViewProfile(user.id, recipientId))
    ) {
      throw errors.notFound('This profile is no longer available.');
    }

    const pairKey = pairKeyOf(user.id, recipientId);
    if (await Connection.exists({ pairKey, category })) {
      throw errors.conflict(`You are already connected as ${CATEGORY_LABELS[category]}s.`);
    }

    try {
      return await withTransaction(async (session) => {
        const [request] = await ConnectionRequest.create(
          [{ senderId: user.id, recipientId, pairKey, category, listingId }],
          { session },
        );
        await notifications.notify(
          {
            recipientId,
            type: 'connection.requested',
            text: `You have a new ${CATEGORY_LABELS[category]} connection request.`,
            link: '/connections?tab=requests',
          },
          session,
        );
        return toRequestView(request, user.id);
      });
    } catch (err) {
      if (err.code === DUPLICATE_KEY) {
        // EC-05: the first saved request wins; the other student sees it as incoming.
        throw errors.conflict(`A ${CATEGORY_LABELS[category]} request between you two is already pending.`);
      }
      throw err;
    }
  }

  // ---- responding --------------------------------------------------------------------------

  async function loadForAction(user, requestId, role) {
    const request = isObjectId(requestId) ? await ConnectionRequest.findById(requestId) : null;
    const isSender = request && String(request.senderId) === String(user.id);
    const isRecipient = request && String(request.recipientId) === String(user.id);
    if (!request || (!isSender && !isRecipient)) throw errors.notFound('This request is no longer available.');
    if ((role === 'recipient' && !isRecipient) || (role === 'sender' && !isSender)) {
      throw errors.forbidden(role === 'recipient' ? 'Only the recipient can respond to this request.' : 'Only the sender can withdraw this request.');
    }
    if (request.status !== 'pending') throw errors.conflict('This request is no longer pending.');
    return request;
  }

  // Conditional transition: changes the request only if it is still pending (concurrency-safe).
  async function closeRequest(request, status, session) {
    const updated = await ConnectionRequest.findOneAndUpdate(
      { _id: request._id, status: 'pending' },
      { $set: { status, respondedAt: new Date() } },
      { session, returnDocument: 'after' },
    );
    if (!updated) throw errors.conflict('This request is no longer pending.');
    return updated;
  }

  // BR-04: accepting creates the Connection; request, Connection and notification commit together.
  async function accept(user, requestId) {
    const request = await loadForAction(user, requestId, 'recipient');
    try {
      return await withTransaction(async (session) => {
        await closeRequest(request, 'accepted', session);
        const [a, b] = [String(request.senderId), String(request.recipientId)].sort();
        const [connection] = await Connection.create(
          [{ userIds: [a, b], pairKey: request.pairKey, category: request.category }],
          { session },
        );
        await notifications.notify(
          {
            recipientId: request.senderId,
            type: 'connection.accepted',
            text: `Your ${CATEGORY_LABELS[request.category]} connection request was accepted. You can now see each other's contact details.`,
            link: `/students/${request.recipientId}`,
          },
          session,
        );
        return { userId: String(request.senderId), category: connection.category };
      });
    } catch (err) {
      if (err.code === DUPLICATE_KEY) throw errors.conflict('You are already connected in this category.');
      throw err;
    }
  }

  async function reject(user, requestId) {
    const request = await loadForAction(user, requestId, 'recipient');
    await withTransaction(async (session) => {
      await closeRequest(request, 'rejected', session);
      await notifications.notify(
        {
          recipientId: request.senderId,
          type: 'connection.rejected',
          text: `Your ${CATEGORY_LABELS[request.category]} connection request was declined.`,
          link: null,
        },
        session,
      );
    });
  }

  async function withdraw(user, requestId) {
    const request = await loadForAction(user, requestId, 'sender');
    await withTransaction((session) => closeRequest(request, 'withdrawn', session));
  }

  // ---- reading -----------------------------------------------------------------------------

  async function listPendingRequests(userId) {
    const docs = await ConnectionRequest.find({
      status: 'pending',
      $or: [{ senderId: userId }, { recipientId: userId }],
    })
      .sort({ createdAt: -1 })
      .lean();
    const views = docs.map((doc) => toRequestView(doc, userId));
    return {
      incoming: views.filter((v) => v.direction === 'incoming'),
      outgoing: views.filter((v) => v.direction === 'outgoing'),
    };
  }

  // One entry per connected student, with every category the two are connected in.
  async function listConnections(userId) {
    const docs = await Connection.find({ userIds: userId }).sort({ createdAt: -1 }).lean();
    const byStudent = new Map();
    for (const doc of docs) {
      const other = doc.userIds.map(String).find((id) => id !== String(userId));
      if (!byStudent.has(other)) byStudent.set(other, { userId: other, categories: [], since: doc.createdAt });
      byStudent.get(other).categories.push(doc.category);
    }
    return [...byStudent.values()];
  }

  // Used by Shared Expenses (FR-12, EC-19): everyone this student is connected with, any category.
  async function connectedUserIds(userId) {
    return new Set((await listConnections(userId)).map((c) => c.userId));
  }

  // What the Connect button on a profile needs to know.
  async function relationshipWith(userId, otherId) {
    if (!isObjectId(otherId)) throw errors.notFound('This profile is no longer available.');
    const pairKey = pairKeyOf(userId, otherId);
    const [connections, pending] = await Promise.all([
      Connection.find({ pairKey }).lean(),
      ConnectionRequest.find({ pairKey, status: 'pending' }).lean(),
    ]);
    return {
      categories: connections.map((c) => c.category),
      pending: pending.map((doc) => toRequestView(doc, userId)),
    };
  }

  // ---- contact-access provider for the Contact Visibility policy (ADR-003/004) -------------

  const contactAccessProvider = {
    async hasContactAccess(viewerId, targetId) {
      return Boolean(await Connection.exists({ pairKey: pairKeyOf(viewerId, targetId) }));
    },
    async contactUserIdsFor(viewerId) {
      const docs = await Connection.find({ userIds: viewerId }).select('userIds').lean();
      return new Set(docs.flatMap((d) => d.userIds.map(String)).filter((id) => id !== String(viewerId)));
    },
  };

  // ---- blocking (BR-05): consequences implemented once, here; the Lifecycle coordinator
  // calls them inside its transaction and passes the session (ADR-004) ---------------------

  async function recordBlock(blockerId, blockedId, session) {
    try {
      await Block.create([{ blockerId, blockedId }], { session });
    } catch (err) {
      if (err.code === DUPLICATE_KEY) throw errors.conflict('You have already blocked this student.');
      throw err;
    }
  }

  // Every pending request between the two, in every category and either direction.
  async function cancelPendingBetween(a, b, session) {
    await ConnectionRequest.updateMany(
      { pairKey: pairKeyOf(a, b), status: 'pending' },
      { $set: { status: 'cancelled', respondedAt: new Date() } },
      { session },
    );
  }

  async function removeConnectionsBetween(a, b, session) {
    await Connection.deleteMany({ pairKey: pairKeyOf(a, b) }, { session });
  }

  // D-20: only the blocker can undo their own block. Visibility returns at once (read time);
  // Connections and requests removed by the block are not restored.
  async function unblock(blockerId, blockedId) {
    if (!isObjectId(blockedId)) throw errors.notFound('You have not blocked this student.');
    const result = await Block.deleteOne({ blockerId, blockedId });
    if (result.deletedCount === 0) throw errors.notFound('You have not blocked this student.');
  }

  // Students this student blocked (not those who blocked them), newest first.
  async function listBlockedBy(userId) {
    const docs = await Block.find({ blockerId: userId }).sort({ createdAt: -1 }).lean();
    return docs.map((d) => ({ userId: String(d.blockedId), blockedAt: d.createdAt }));
  }

  // D-21 "unfriend": either student removes the Connection in one category. Contact visibility
  // follows at read time through the policy. No notification.
  async function removeConnection(user, otherId, category) {
    if (!CATEGORIES.includes(category)) {
      throw errors.badRequest('Choose friend, study partner or roommate.', { field: 'category' });
    }
    if (!isObjectId(otherId)) throw errors.notFound('You are not connected in this category.');
    const result = await Connection.deleteOne({ pairKey: pairKeyOf(user.id, otherId), category });
    if (result.deletedCount === 0) throw errors.notFound('You are not connected in this category.');
  }

  // BR-06 / D-08: when a Room Listing is filled or deleted, the pending roommate requests that
  // were sent from it are cancelled (inside the caller's transaction). Returns the senders so
  // Rooms can notify them; requests not tied to this listing are untouched.
  async function cancelPendingForListing(listingId, session) {
    const pending = await ConnectionRequest.find({ listingId, status: 'pending' }).session(session).lean();
    if (pending.length === 0) return [];
    await ConnectionRequest.updateMany(
      { listingId, status: 'pending' },
      { $set: { status: 'cancelled', respondedAt: new Date() } },
      { session },
    );
    return pending.map((r) => String(r.senderId));
  }

  // Account deletion / removal (BR-12, D-19): every pending request to or from the student is
  // cancelled, every Connection removed, and blocks involving the student deleted (the account
  // they referred to no longer exists).
  async function removeAllForUser(userId, session) {
    await ConnectionRequest.updateMany(
      { status: 'pending', $or: [{ senderId: userId }, { recipientId: userId }] },
      { $set: { status: 'cancelled', respondedAt: new Date() } },
      { session },
    );
    await Connection.deleteMany({ userIds: userId }, { session });
    await Block.deleteMany({ $or: [{ blockerId: userId }, { blockedId: userId }] }, { session });
  }

  // Block provider for the Contact Visibility policy: a block hides the two students from
  // each other in both directions.
  const blockProvider = {
    async blockedUserIdsFor(viewerId) {
      const docs = await Block.find({ $or: [{ blockerId: viewerId }, { blockedId: viewerId }] }).lean();
      return new Set(
        docs.map((d) => (String(d.blockerId) === String(viewerId) ? String(d.blockedId) : String(d.blockerId))),
      );
    },
  };

  return {
    sendRequest,
    accept,
    reject,
    withdraw,
    listPendingRequests,
    listConnections,
    connectedUserIds,
    relationshipWith,
    recordBlock,
    cancelPendingBetween,
    removeConnectionsBetween,
    removeAllForUser,
    cancelPendingForListing,
    unblock,
    listBlockedBy,
    removeConnection,
    contactAccessProvider,
    blockProvider,
  };
}

module.exports = { createConnectionService };
