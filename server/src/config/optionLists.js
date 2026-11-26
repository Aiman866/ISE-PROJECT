// Fixed option lists (PRD A-06, D-03). Source of truth: docs/design/option-lists.md.
// The client never hard-codes these; it loads them from the API.

const UNIVERSITIES = ['COMSATS', 'FAST', 'NUST'];

// Initial allowed email endings. These are seed values only: at runtime the list is data
// owned by the Authentication module and edited by the admin (FR-15).
const INITIAL_ALLOWED_ENDINGS = [
  { ending: 'comsats.edu.pk', university: 'COMSATS' },
  { ending: 'isbstudent.comsats.edu.pk', university: 'COMSATS' },
  { ending: 'nu.edu.pk', university: 'FAST' },
  { ending: 'isb.nu.edu.pk', university: 'FAST' },
  { ending: 'nust.edu.pk', university: 'NUST' },
  { ending: 'seecs.edu.pk', university: 'NUST' },
  { ending: 'student.nust.edu.pk', university: 'NUST' },
];

// University used for development-only endings such as gmail.com (HD-23).
const DEV_ENDING_UNIVERSITY = 'FAST';

const GENDERS = ['Female', 'Male'];

const DEGREES = [
  'BSCS',
  'BSSE',
  'BSAI',
  'BSDS',
  'BS Cyber Security',
  'BSIT',
  'BSEE',
  'BS Computer Engineering',
  'BBA',
  'BS Accounting & Finance',
  'BS Mathematics',
  'BS Physics',
];

const INTERESTS = [
  'Coding',
  'Cricket',
  'Football',
  'Music',
  'Hiking',
  'Art',
  'Gaming',
  'Reading',
  'Movies',
  'Photography',
  'Cooking',
  'Travel',
  'Fitness',
  'Debating',
  'Volunteering',
  'Design',
];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_PARTS = [
  { code: 'M', label: 'Morning' },
  { code: 'A', label: 'Afternoon' },
  { code: 'E', label: 'Evening' },
];
// 21 weekly slots: "Mon-M" ... "Sun-E".
const AVAILABILITY_SLOTS = DAYS.flatMap((day) => DAY_PARTS.map((part) => `${day}-${part.code}`));

const STUDY_HABITS = ['Group study', 'Solo study', 'Pair study', 'Online study'];

const AREAS = [
  'H-12',
  'H-11',
  'H-9',
  'H-8',
  'G-13',
  'G-11',
  'G-10',
  'G-9',
  'I-8',
  'I-9',
  'I-10',
  'F-10',
  'F-11',
  'E-11',
  'Park Road / Chak Shahzad',
  'Bahria Town',
  'DHA',
  'PWD',
  'Saddar (Rawalpindi)',
  'Islamabad Airport',
];

// Ordered: Early and Late are not adjacent (BR-20).
const SLEEP_HABITS = ['Early', 'Flexible', 'Late'];

// S31 (PRD D-32): Room Listing details. LISTING_FOR: who may see and request a listing —
// 'Anyone' or one gender from GENDERS (HD-44 Q3: hidden from students of the other gender).
const ROOM_AMENITIES = ['Furnished', 'AC', 'Wi-Fi', 'Gas', 'Parking', 'Attached bath', 'Kitchen', 'Laundry'];
const LISTING_FOR = ['Anyone', ...GENDERS];

module.exports = {
  UNIVERSITIES,
  INITIAL_ALLOWED_ENDINGS,
  DEV_ENDING_UNIVERSITY,
  GENDERS,
  DEGREES,
  INTERESTS,
  DAYS,
  DAY_PARTS,
  AVAILABILITY_SLOTS,
  STUDY_HABITS,
  AREAS,
  SLEEP_HABITS,
  ROOM_AMENITIES,
  LISTING_FOR,
};
