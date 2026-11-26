// Shared test setup: real Express app + test database on Atlas, fake clock, in-memory mailer.
const mongoose = require('mongoose');
const request = require('supertest');

const config = require('../../src/config');
const { createApp } = require('../../src/app');
const { connectDatabase, disconnectDatabase } = require('../../src/infrastructure/database');
const { createFakeClock } = require('../../src/infrastructure/clock');
const { createMemoryMailer } = require('../../src/infrastructure/mailer');

if (config.mongo.dbName !== 'verified_student_platform_test') {
  throw new Error('Tests must run against the test database (NODE_ENV=test).');
}

async function startTestApp() {
  await connectDatabase(config.mongo);
  await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).init()));
  const clock = createFakeClock();
  const mailer = createMemoryMailer();
  const { app, modules, policy } = createApp({ config, clock, mailer });
  return { app, modules, policy, clock, mailer, config };
}

async function resetDatabase(ctx) {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
  ctx.mailer.clear();
  ctx.clock.set(new Date('2026-11-24T08:00:00.000Z'));
  await ctx.modules.auth.service.seed();
}

function codeSentTo(mailer, email) {
  // The app stores emails in lower case, so look the message up the same way.
  const message = mailer.lastTo(email.trim().toLowerCase());
  if (!message) throw new Error(`No email was sent to ${email}`);
  return message.text.match(/\b(\d{6})\b/)[1];
}

// Registers and verifies a student; returns a supertest agent that keeps the session cookie.
async function signedInStudent(ctx, email = 'student@isb.nu.edu.pk', password = 'password123') {
  const agent = request.agent(ctx.app);
  await agent.post('/api/auth/register').send({ email, password }).expect(201);
  await agent
    .post('/api/auth/verify')
    .send({ email, code: codeSentTo(ctx.mailer, email) })
    .expect(200);
  return agent;
}

// A signed-in student with a saved profile. Returns { agent, userId }.
async function studentWithProfile(ctx, email, profile) {
  const agent = await signedInStudent(ctx, email);
  const res = await agent
    .put('/api/profiles/me')
    .send({
      gender: 'Female',
      degree: 'BSSE',
      semester: 3,
      contactNumber: '03001234567',
      ...profile,
    })
    .expect(200);
  return { agent, userId: res.body.profile.userId };
}

async function signedInAdmin(ctx) {
  const agent = request.agent(ctx.app);
  await agent
    .post('/api/auth/login')
    .send({ email: ctx.config.admin.email, password: ctx.config.admin.password })
    .expect(200);
  return agent;
}

module.exports = {
  startTestApp,
  resetDatabase,
  codeSentTo,
  signedInStudent,
  signedInAdmin,
  studentWithProfile,
  stopTestApp: disconnectDatabase,
};
