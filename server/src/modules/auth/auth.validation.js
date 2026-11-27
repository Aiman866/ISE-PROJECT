// Input checks for the Authentication module. Pure functions, no I/O.
const { badRequest } = require('../../shared/errors');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function requireValidEmail(value) {
  const email = normalizeEmail(value);
  if (!EMAIL_PATTERN.test(email)) {
    throw badRequest('Enter a valid email address.');
  }
  return email;
}

function requireValidPassword(value, minLength) {
  if (typeof value !== 'string' || value.length < minLength) {
    throw badRequest(`Password must be at least ${minLength} characters.`);
  }
  return value;
}

function requireCode(value, length) {
  const code = typeof value === 'string' ? value.trim() : '';
  if (!new RegExp(`^\\d{${length}}$`).test(code)) {
    throw badRequest(`Enter the ${length}-digit code from your email.`);
  }
  return code;
}

// An email matches an allowed ending when its domain equals the ending or is a subdomain of it.
// "isb.nu.edu.pk" matches "nu.edu.pk"; "fakenu.edu.pk" does not.
function domainMatchesEnding(email, ending) {
  const domain = email.slice(email.lastIndexOf('@') + 1);
  return domain === ending || domain.endsWith(`.${ending}`);
}

module.exports = {
  normalizeEmail,
  requireValidEmail,
  requireValidPassword,
  requireCode,
  domainMatchesEnding,
};
