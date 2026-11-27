// Validates and cleans profile input (PRD D-01, D-02, D-03). Pure functions, no I/O.
// Returns a clean object containing only known fields, or throws a 400 naming the field.
const { badRequest } = require('../../shared/errors');
const options = require('../../config/optionLists');

const FIXED_FIELDS = ['university', 'email'];

const isBlank = (value) => value === undefined || value === null || value === '';

function requiredString(body, field, label) {
  const value = typeof body[field] === 'string' ? body[field].trim() : body[field];
  if (isBlank(value)) throw badRequest(`${label} is required.`, { field });
  if (typeof value !== 'string') throw badRequest(`${label} must be text.`, { field });
  return value;
}

function oneOf(value, allowed, field, label) {
  if (!allowed.includes(value)) throw badRequest(`${label} is not a valid choice.`, { field });
  return value;
}

function optionalOneOf(value, allowed, field, label) {
  return isBlank(value) ? null : oneOf(value, allowed, field, label);
}

function integerInRange(value, min, max, field, label) {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (!Number.isInteger(number) || number < min || number > max) {
    throw badRequest(`${label} must be a whole number from ${min} to ${max}.`, { field });
  }
  return number;
}

function requiredIntegerInRange(value, min, max, field, label) {
  if (isBlank(value)) throw badRequest(`${label} is required.`, { field });
  return integerInRange(value, min, max, field, label);
}

function optionalIntegerInRange(value, min, max, field, label) {
  return isBlank(value) ? null : integerInRange(value, min, max, field, label);
}

// A list of choices from a fixed list; duplicates are removed, order follows the option list.
function choiceList(value, allowed, field, label) {
  if (isBlank(value)) return [];
  if (!Array.isArray(value)) throw badRequest(`${label} must be a list.`, { field });
  const invalid = value.find((item) => !allowed.includes(item));
  if (invalid !== undefined) throw badRequest(`${label}: "${invalid}" is not a valid choice.`, { field });
  return allowed.filter((item) => value.includes(item));
}

function optionalBoolean(value, field, label) {
  if (isBlank(value)) return null;
  if (typeof value !== 'boolean') throw badRequest(`${label} must be yes or no.`, { field });
  return value;
}

// University and university email are fixed (BR-02). A client may send them back unchanged
// (e.g. after reading the profile), but any different value is refused.
function rejectChangedFixedFields(body, fixedValues) {
  const changed = FIXED_FIELDS.find(
    (field) =>
      field in body &&
      String(body[field] ?? '').trim().toLowerCase() !==
        String(fixedValues[field] ?? '').toLowerCase(),
  );
  if (changed) {
    throw badRequest('University and university email cannot be changed.', { field: changed });
  }
}

function validateProfileInput(body, limits, fixedValues) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Profile details are missing.');
  }
  rejectChangedFixedFields(body, fixedValues);

  const name = requiredString(body, 'name', 'Full name');
  if (name.length < limits.nameMinLength || name.length > limits.nameMaxLength) {
    throw badRequest(
      `Full name must be ${limits.nameMinLength} to ${limits.nameMaxLength} characters.`,
      { field: 'name' },
    );
  }

  const contactNumber = requiredString(body, 'contactNumber', 'Phone / WhatsApp number').replace(
    /[\s-]/g,
    '',
  );
  if (!limits.contactNumberPattern.test(contactNumber)) {
    throw badRequest('Phone / WhatsApp number must be 11 digits starting with 03.', {
      field: 'contactNumber',
    });
  }

  const roommate = body.roommate ?? {};
  if (typeof roommate !== 'object' || Array.isArray(roommate)) {
    throw badRequest('Roommate details are not valid.', { field: 'roommate' });
  }

  return {
    name,
    gender: oneOf(requiredString(body, 'gender', 'Gender'), options.GENDERS, 'gender', 'Gender'),
    degree: oneOf(requiredString(body, 'degree', 'Degree'), options.DEGREES, 'degree', 'Degree'),
    semester: requiredIntegerInRange(
      body.semester,
      limits.semesterMin,
      limits.semesterMax,
      'semester',
      'Semester',
    ),
    contactNumber,
    interests: choiceList(body.interests, options.INTERESTS, 'interests', 'Interests'),
    availability: choiceList(
      body.availability,
      options.AVAILABILITY_SLOTS,
      'availability',
      'Availability',
    ),
    studyHabit: optionalOneOf(body.studyHabit, options.STUDY_HABITS, 'studyHabit', 'Study habit'),
    roommate: {
      budget: optionalIntegerInRange(
        roommate.budget,
        limits.budgetMin,
        limits.budgetMax,
        'roommate.budget',
        'Budget',
      ),
      preferredLocation: optionalOneOf(
        roommate.preferredLocation,
        options.AREAS,
        'roommate.preferredLocation',
        'Preferred area',
      ),
      cleanliness: optionalIntegerInRange(
        roommate.cleanliness,
        limits.cleanlinessMin,
        limits.cleanlinessMax,
        'roommate.cleanliness',
        'Cleanliness',
      ),
      sleepHabit: optionalOneOf(
        roommate.sleepHabit,
        options.SLEEP_HABITS,
        'roommate.sleepHabit',
        'Sleep habit',
      ),
      smoking: optionalBoolean(roommate.smoking, 'roommate.smoking', 'Smoking'),
    },
  };
}

module.exports = { validateProfileInput };
