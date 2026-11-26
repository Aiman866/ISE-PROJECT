// Transaction helper (ADR-004 §3.3). The component that owns a use case starts the transaction
// and passes the session to every module interface that writes. Participants never start,
// commit or abort a transaction they were given; if any step throws, everything rolls back.
const mongoose = require('mongoose');

async function withTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

module.exports = { withTransaction };
