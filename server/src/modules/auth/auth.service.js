// Authentication business rules: registration, verification, sign-in, sessions, seeding.
// FR-01, BR-01, BR-15, EC-01, PRD D-07, D-11, D-14, D-15.
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const { User, AllowedEnding, RemovedEmail } = require('./auth.models');
const {
  requireValidEmail,
  requireValidPassword,
  requireCode,
  normalizeEmail,
  domainMatchesEnding,
} = require('./auth.validation');
const errors = require('../../shared/errors');
const {
  UNIVERSITIES,
  INITIAL_ALLOWED_ENDINGS,
  DEV_ENDING_UNIVERSITY,
} = require('../../config/optionLists');

const DUPLICATE_KEY = 11000;

function toPublicUser(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    role: user.role,
    university: user.university,
    status: user.status,
    registeredAt: user.createdAt,
  };
}

function createAuthService({ config, clock, mailer }) {
  const { verification: rules, auth: authConfig } = config;

  // ---- one-time codes -------------------------------------------------------------------

  function generateCode() {
    const max = 10 ** rules.codeLength;
    return crypto.randomInt(0, max).toString().padStart(rules.codeLength, '0');
  }

  // Codes are stored as a keyed hash, never in plain text (ADR-003).
  function hashCode(code) {
    return crypto.createHmac('sha256', authConfig.jwtSecret).update(code).digest('hex');
  }

  function codeMatches(code, codeHash) {
    const a = Buffer.from(hashCode(code), 'hex');
    const b = Buffer.from(codeHash, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  function newVerification(code) {
    const now = clock.now();
    return {
      codeHash: hashCode(code),
      sentAt: now,
      expiresAt: new Date(now.getTime() + rules.codeValidityMinutes * 60 * 1000),
      attempts: 0,
    };
  }

  function secondsUntilResend(user) {
    const readyAt = user.verification.sentAt.getTime() + rules.resendWaitSeconds * 1000;
    return Math.max(0, Math.ceil((readyAt - clock.now().getTime()) / 1000));
  }

  function resendAvailableAt(user) {
    return new Date(user.verification.sentAt.getTime() + rules.resendWaitSeconds * 1000);
  }

  async function sendCodeEmail(email, code) {
    try {
      await mailer.sendMail({
        to: email,
        subject: 'Your Verified Student Platform code',
        text:
          `Your verification code is ${code}.\n\n` +
          `It expires in ${rules.codeValidityMinutes} minutes. ` +
          'If you did not try to register, you can ignore this email.',
      });
    } catch (err) {
      console.error('Verification email failed:', err.message);
      throw errors.badGateway(
        `We could not send the code email. Please use "Resend code" in ${rules.resendWaitSeconds} seconds.`,
      );
    }
  }

  // ---- allowed endings -------------------------------------------------------------------

  async function findUniversityForEmail(email) {
    const endings = await AllowedEnding.find().lean();
    const match = endings
      .filter((entry) => domainMatchesEnding(email, entry.ending))
      // Most specific ending wins, e.g. "isb.nu.edu.pk" over "nu.edu.pk".
      .sort((x, y) => y.ending.length - x.ending.length)[0];
    return match ? match.university : null;
  }

  // ---- use cases -------------------------------------------------------------------------

  async function register({ email: rawEmail, password: rawPassword }) {
    const email = requireValidEmail(rawEmail);
    const password = requireValidPassword(rawPassword, authConfig.passwordMinLength);

    const university = await findUniversityForEmail(email);
    if (!university) {
      throw errors.badRequest(
        'Only official COMSATS, FAST and NUST university emails can register.',
        { supportedUniversities: UNIVERSITIES },
      );
    }

    if (await RemovedEmail.exists({ email })) {
      throw errors.forbidden('This email can no longer be used to register.');
    }

    const passwordHash = await bcrypt.hash(password, authConfig.bcryptRounds);
    const code = generateCode();
    const existing = await User.findOne({ email });

    let user;
    if (existing) {
      if (existing.status !== 'unverified') {
        throw errors.conflict('An account with this email already exists. Please sign in.');
      }
      // Unverified account: registering again replaces the password and sends a new code,
      // so a typo or a lost code never locks a student out (S01 review decision).
      const wait = secondsUntilResend(existing);
      if (wait > 0) {
        throw errors.tooManyRequests(`Please wait ${wait} seconds before requesting a new code.`, {
          secondsLeft: wait,
        });
      }
      existing.passwordHash = passwordHash;
      existing.university = university;
      existing.verification = newVerification(code);
      user = await existing.save();
    } else {
      try {
        user = await User.create({
          email,
          passwordHash,
          university,
          role: 'student',
          status: 'unverified',
          verification: newVerification(code),
        });
      } catch (err) {
        if (err.code === DUPLICATE_KEY) {
          throw errors.conflict('An account with this email already exists. Please sign in.');
        }
        throw err;
      }
    }

    await sendCodeEmail(email, code);
    return { email, resendAvailableAt: resendAvailableAt(user) };
  }

  async function findUnverifiedUser(rawEmail) {
    const email = requireValidEmail(rawEmail);
    const user = await User.findOne({ email });
    if (!user) {
      throw errors.notFound('No registration found for this email. Please register first.');
    }
    if (user.status !== 'unverified' || !user.verification) {
      throw errors.conflict('This email is already verified. Please sign in.');
    }
    return user;
  }

  async function verify({ email: rawEmail, code: rawCode }) {
    const code = requireCode(rawCode, rules.codeLength);
    const user = await findUnverifiedUser(rawEmail);
    const { verification } = user;

    if (verification.attempts >= rules.maxWrongAttempts) {
      throw errors.tooManyRequests('Too many wrong attempts. Please request a new code.');
    }
    // A code entered exactly at the expiry moment is still accepted.
    if (clock.now() > verification.expiresAt) {
      throw errors.gone('This code has expired. Please request a new code.');
    }

    if (!codeMatches(code, verification.codeHash)) {
      // Atomic increment so two parallel guesses cannot both use the last attempt.
      const updated = await User.findOneAndUpdate(
        { _id: user._id, 'verification.attempts': { $lt: rules.maxWrongAttempts } },
        { $inc: { 'verification.attempts': 1 } },
        { returnDocument: 'after' },
      );
      const attemptsUsed = updated ? updated.verification.attempts : rules.maxWrongAttempts;
      const attemptsLeft = rules.maxWrongAttempts - attemptsUsed;
      if (attemptsLeft <= 0) {
        throw errors.tooManyRequests('Too many wrong attempts. Please request a new code.');
      }
      throw errors.badRequest(`Wrong code. ${attemptsLeft} attempt(s) left.`, { attemptsLeft });
    }

    const verified = await User.findOneAndUpdate(
      { _id: user._id, status: 'unverified' },
      { $set: { status: 'verified', verification: null } },
      { returnDocument: 'after' },
    );
    if (!verified) {
      throw errors.conflict('This email is already verified. Please sign in.');
    }
    return toPublicUser(verified);
  }

  async function resendCode({ email: rawEmail }) {
    const user = await findUnverifiedUser(rawEmail);
    const wait = secondsUntilResend(user);
    if (wait > 0) {
      throw errors.tooManyRequests(`Please wait ${wait} seconds before requesting a new code.`, {
        secondsLeft: wait,
      });
    }
    const code = generateCode();
    user.verification = newVerification(code);
    await user.save();
    await sendCodeEmail(user.email, code);
    return { email: user.email, resendAvailableAt: resendAvailableAt(user) };
  }

  async function signIn({ email: rawEmail, password }) {
    const email = normalizeEmail(rawEmail);
    const user = email ? await User.findOne({ email }) : null;
    const passwordOk =
      user && typeof password === 'string' && (await bcrypt.compare(password, user.passwordHash));
    if (!passwordOk) {
      throw errors.unauthorized('Wrong email or password.');
    }
    if (user.status === 'unverified') {
      throw errors.forbidden('Please verify your email first.', { needsVerification: true });
    }
    if (user.status === 'removed') {
      throw errors.forbidden('This account has been removed.');
    }
    return toPublicUser(user);
  }

  // ---- sessions (PRD D-14) ---------------------------------------------------------------

  function createSessionToken(publicUser) {
    return jwt.sign({ sub: publicUser.id, role: publicUser.role }, authConfig.jwtSecret, {
      expiresIn: `${authConfig.sessionDays}d`,
    });
  }

  // Returns the signed-in user, or null. Status is re-read on every request so that a removed
  // account loses access immediately.
  async function resolveSession(token) {
    if (!token) return null;
    let payload;
    try {
      payload = jwt.verify(token, authConfig.jwtSecret);
    } catch {
      return null;
    }
    const user = await User.findById(payload.sub);
    if (!user) return null;
    const active = user.role === 'admin' || user.status === 'verified';
    return active ? toPublicUser(user) : null;
  }

  // ---- start-up seeding ------------------------------------------------------------------

  async function seed() {
    // Initial endings only when the list is empty, so admin edits are never overwritten.
    if ((await AllowedEnding.estimatedDocumentCount()) === 0) {
      await AllowedEnding.insertMany(INITIAL_ALLOWED_ENDINGS);
    }
    for (const ending of config.devAllowedEndings) {
      await AllowedEnding.updateOne(
        { ending },
        { $setOnInsert: { ending, university: DEV_ENDING_UNIVERSITY } },
        { upsert: true },
      );
    }

    const { email, password } = config.admin;
    if (email && password && !(await User.exists({ email }))) {
      await User.create({
        email,
        passwordHash: await bcrypt.hash(password, authConfig.bcryptRounds),
        role: 'admin',
        status: 'verified',
      });
    }
  }

  // ---- interface for other modules --------------------------------------------------------

  // Used by Connections: requests may only go to verified, active students (FR-04).
  async function isActiveStudent(userId) {
    if (!mongoose.Types.ObjectId.isValid(userId)) return false;
    return Boolean(await User.exists({ _id: userId, role: 'student', status: 'verified' }));
  }

  // ---- self-deletion (FR-02, BR-12, D-11) — called by the Lifecycle coordinator -------------

  // The student re-enters their password to confirm (a destructive, irreversible action).
  async function confirmPassword(userId, password) {
    const user = await User.findById(userId);
    const ok = user && typeof password === 'string' && (await bcrypt.compare(password, user.passwordHash));
    if (!ok) throw errors.badRequest('Your password is not correct.', { field: 'password' });
  }

  // Inside the coordinator's transaction. The account is deleted outright, so the same email
  // can register again as a new account (D-11); it is NOT added to the removed list.
  async function deleteOwnAccount(userId, session) {
    const result = await User.deleteOne({ _id: userId, role: 'student' }, { session });
    if (result.deletedCount === 0) throw errors.notFound('Account not found.');
  }

  // ---- account removal (FR-15, BR-15) — called by the Lifecycle coordinator ----------------

  // Inside the coordinator's transaction: disable the account and remember the email so it can
  // never register again. Returns the email for the removal notice sent after commit.
  async function removeAccount(userId, session) {
    const user = await User.findOneAndUpdate(
      { _id: userId, role: 'student', status: { $ne: 'removed' } },
      { $set: { status: 'removed', verification: null } },
      { session, returnDocument: 'after' },
    );
    if (!user) throw errors.conflict('This account has already been removed.');
    await RemovedEmail.updateOne(
      { email: user.email },
      { $setOnInsert: { email: user.email, removedAt: clock.now() } },
      { upsert: true, session },
    );
    return user.email;
  }

  // HD-13: sent once after the removal is committed; a failure is logged, never retried.
  async function sendRemovalEmail(email) {
    try {
      await mailer.sendMail({
        to: email,
        subject: 'Your Verified Student Platform account was removed',
        text:
          'After reviewing a report, the admin removed your Verified Student Platform account. ' +
          'You can no longer sign in, and this email address cannot be used to register again.',
      });
      return true;
    } catch (err) {
      console.error('Removal email failed (not retried, HD-13):', err.message);
      return false;
    }
  }

  // ---- allowed email endings (FR-15, EC-26) — managed by the admin through Administration ---

  const ENDING_PATTERN = /^(?=.{3,100}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;

  async function listAllowedEndings() {
    const endings = await AllowedEnding.find().sort({ university: 1, ending: 1 }).lean();
    return endings.map((e) => ({ ending: e.ending, university: e.university }));
  }

  async function addAllowedEnding({ ending, university } = {}) {
    const value = typeof ending === 'string' ? ending.trim().toLowerCase().replace(/^@/, '') : '';
    if (!ENDING_PATTERN.test(value)) {
      throw errors.badRequest('Enter a domain such as isb.nu.edu.pk.', { field: 'ending' });
    }
    if (!UNIVERSITIES.includes(university)) {
      throw errors.badRequest('Choose COMSATS, FAST or NUST.', { field: 'university' });
    }
    try {
      await AllowedEnding.create({ ending: value, university });
    } catch (err) {
      if (err.code === DUPLICATE_KEY) throw errors.conflict('This ending is already allowed.');
      throw err;
    }
    return { ending: value, university };
  }

  // Existing accounts are unaffected; the change applies to the next registration (EC-26).
  async function removeAllowedEnding(ending) {
    const result = await AllowedEnding.deleteOne({ ending: String(ending ?? '').trim().toLowerCase() });
    if (result.deletedCount === 0) throw errors.notFound('This ending is not on the list.');
  }

  // Used by Administration (admin views only): account email and status for a set of users.
  async function getAccountSummaries(userIds) {
    const ids = userIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    const users = await User.find({ _id: { $in: ids } }).select('email status university').lean();
    return new Map(users.map((u) => [String(u._id), { id: String(u._id), email: u.email, status: u.status, university: u.university }]));
  }

  return {
    register,
    verify,
    resendCode,
    signIn,
    createSessionToken,
    resolveSession,
    seed,
    isActiveStudent,
    getAccountSummaries,
    removeAccount,
    sendRemovalEmail,
    confirmPassword,
    deleteOwnAccount,
    listAllowedEndings,
    addAllowedEnding,
    removeAllowedEnding,
  };
}

module.exports = { createAuthService };
