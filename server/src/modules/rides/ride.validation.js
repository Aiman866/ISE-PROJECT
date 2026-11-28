// Ride Offer input checks (FR-08, BR-07, PRD D-03, D-06). Pure functions, no I/O.
const { badRequest } = require('../../shared/errors');
const { AREAS } = require('../../config/optionLists');

const LOCAL_DATETIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const LOCAL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

// "2026-11-25T08:30" in Pakistan time -> Date (UTC). Rejects impossible dates like 30 Feb.
function parseLocalDateTime(text, offsetMinutes) {
  const m = typeof text === 'string' ? LOCAL_DATETIME.exec(text.trim()) : null;
  if (!m) return null;
  const [year, month, day, hour, minute] = m.slice(1).map(Number);
  const utc = Date.UTC(year, month - 1, day, hour, minute) - offsetMinutes * 60 * 1000;
  const check = new Date(utc + offsetMinutes * 60 * 1000);
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day || hour > 23 || minute > 59) return null;
  return new Date(utc);
}

// A Pakistan-time calendar day as a UTC [start, end) range (FR-09 date filter).
function localDayRange(text, offsetMinutes) {
  const m = typeof text === 'string' ? LOCAL_DATE.exec(text.trim()) : null;
  if (!m) return null;
  const start = parseLocalDateTime(`${text.trim()}T00:00`, offsetMinutes);
  return start ? { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) } : null;
}

function validateOfferInput(body, limits, now) {
  if (!body || typeof body !== 'object') throw badRequest('Ride details are missing.');
  if (!AREAS.includes(body.from)) throw badRequest('Choose a start point from the list.', { field: 'from' });
  if (!AREAS.includes(body.to)) throw badRequest('Choose a destination from the list.', { field: 'to' });
  if (body.from === body.to) throw badRequest('Start point and destination must be different.', { field: 'to' });

  const departureAt = parseLocalDateTime(body.departureAt, limits.utcOffsetMinutes);
  if (!departureAt) throw badRequest('Enter the departure date and time.', { field: 'departureAt' });
  if (departureAt <= now) throw badRequest('The departure time must be in the future.', { field: 'departureAt' }); // HD-12

  const seats = typeof body.seatsOffered === 'string' ? Number(body.seatsOffered) : body.seatsOffered;
  if (!Number.isInteger(seats) || seats < limits.seatsMin || seats > limits.seatsMax) {
    throw badRequest(`Seats offered must be from ${limits.seatsMin} to ${limits.seatsMax}.`, { field: 'seatsOffered' });
  }
  return { from: body.from, to: body.to, departureAt, seatsOffered: seats };
}

function parseSearchQuery({ to, date, sameGender }, limits) {
  const filters = { to: null, range: null, sameGender: false };
  if (to !== undefined && to !== '') {
    if (!AREAS.includes(to)) throw badRequest('Choose a destination from the list.', { field: 'to' });
    filters.to = to;
  }
  if (date !== undefined && date !== '') {
    filters.range = localDayRange(date, limits.utcOffsetMinutes);
    if (!filters.range) throw badRequest('Enter a date (YYYY-MM-DD).', { field: 'date' });
  }
  if (sameGender !== undefined && sameGender !== '' && sameGender !== 'false') {
    if (sameGender !== 'true') throw badRequest('Same-gender limit must be true or false.', { field: 'sameGender' });
    filters.sameGender = true;
  }
  return filters;
}

module.exports = { validateOfferInput, parseSearchQuery };
