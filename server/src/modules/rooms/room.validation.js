// Room Listing input checks (FR-07, PRD D-03, D-06). Pure functions, no I/O.
const { badRequest } = require('../../shared/errors');
const { AREAS, ROOM_AMENITIES, LISTING_FOR } = require('../../config/optionLists');

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function integerInRange(value, min, max, field, label) {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (!Number.isInteger(number) || number < min || number > max) {
    throw badRequest(`${label} must be a whole number from ${min.toLocaleString()} to ${max.toLocaleString()}.`, { field });
  }
  return number;
}

// Today's date (YYYY-MM-DD) in the configured time zone, from the injectable clock.
function todayIn(timeZone, now) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

function validDate(text) {
  if (!DATE_PATTERN.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

function validateListingInput(body, limits, now) {
  if (!body || typeof body !== 'object') throw badRequest('Listing details are missing.');

  if (!AREAS.includes(body.location)) {
    throw badRequest('Choose an area from the list.', { field: 'location' });
  }
  const moveInDate = typeof body.moveInDate === 'string' ? body.moveInDate.trim() : '';
  if (!validDate(moveInDate)) {
    throw badRequest('Enter a move-in date (YYYY-MM-DD).', { field: 'moveInDate' });
  }
  if (moveInDate < todayIn(limits.timeZone, now)) {
    throw badRequest('The move-in date cannot be in the past.', { field: 'moveInDate' });
  }

  // S31: optional details; unknown values are refused, duplicates dropped.
  const amenities = body.amenities === undefined ? [] : body.amenities;
  if (!Array.isArray(amenities) || amenities.some((a) => !ROOM_AMENITIES.includes(a))) {
    throw badRequest('Choose amenities from the list.', { field: 'amenities' });
  }
  const listingFor = body.listingFor === undefined || body.listingFor === '' ? 'Anyone' : body.listingFor;
  if (!LISTING_FOR.includes(listingFor)) {
    throw badRequest('Choose who can apply from the list.', { field: 'listingFor' });
  }

  return {
    amenities: [...new Set(amenities)],
    listingFor,
    location: body.location,
    rentShare: integerInRange(body.rentShare, limits.rentMin, limits.rentMax, 'rentShare', 'Rent share (PKR)'),
    moveInDate,
    placesAvailable: integerInRange(body.placesAvailable, limits.placesMin, limits.placesMax, 'placesAvailable', 'Places available'),
  };
}

// Search filters (FR-06): budget = the most the seeker wants to pay; both optional.
const SORTS = ['match', 'bestFit']; // S34: default = Match Score order (FR-06, BR-22)

function parseSearchQuery({ budget, location, sameGender, amenities, sort }, limits) {
  const filters = { budget: null, location: null, sameGender: false, amenities: [], sort: 'match' };
  if (sort !== undefined && sort !== '') {
    if (!SORTS.includes(sort)) throw badRequest('Sort must be match or bestFit.', { field: 'sort' });
    filters.sort = sort;
  }
  if (amenities !== undefined && amenities !== '') {
    const wanted = String(amenities).split(',');
    if (wanted.some((a) => !ROOM_AMENITIES.includes(a))) throw badRequest('Choose amenities from the list.', { field: 'amenities' });
    filters.amenities = [...new Set(wanted)];
  }
  if (budget !== undefined && budget !== '') {
    filters.budget = integerInRange(budget, limits.rentMin, limits.rentMax, 'budget', 'Budget (PKR)');
  }
  if (location !== undefined && location !== '') {
    if (!AREAS.includes(location)) throw badRequest('Choose an area from the list.', { field: 'location' });
    filters.location = location;
  }
  if (sameGender !== undefined && sameGender !== '' && sameGender !== 'false') {
    if (sameGender !== 'true') throw badRequest('Same-gender limit must be true or false.', { field: 'sameGender' });
    filters.sameGender = true;
  }
  return filters;
}

module.exports = { validateListingInput, parseSearchQuery, todayIn };
