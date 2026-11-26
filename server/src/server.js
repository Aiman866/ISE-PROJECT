// Entry point: connect to MongoDB, seed start-up data, start the HTTP server.
const config = require('./config');
const { createApp } = require('./app');
const { connectDatabase } = require('./infrastructure/database');
const { systemClock } = require('./infrastructure/clock');
const { createSmtpMailer } = require('./infrastructure/mailer');

async function main() {
  await connectDatabase(config.mongo);
  console.log(`Connected to MongoDB database "${config.mongo.dbName}"`);

  const { app, modules } = createApp({
    config,
    clock: systemClock,
    mailer: createSmtpMailer(config.mail),
  });
  await modules.auth.service.seed();
  modules.rides.startSweep(); // ride completion sweep + start-up catch-up (ADR-005)

  app.listen(config.port, () => {
    console.log(`API listening on http://localhost:${config.port} (${config.env})`);
  });
}

main().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
