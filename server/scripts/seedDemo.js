// Development tooling: creates demo students (PRD Appendix A people + a few extras) so the
// matching screens can be tried in the browser. Refuses to run outside development.
// Usage: npm run seed:demo   (password for every demo account: demo12345)
const bcrypt = require('bcrypt');

const config = require('../src/config');
const { connectDatabase, disconnectDatabase } = require('../src/infrastructure/database');
const { User } = require('../src/modules/auth/auth.models');
const { Profile } = require('../src/modules/profiles/profile.model');
const { RoomListing } = require('../src/modules/rooms/room.model');
const { RideOffer, SeatRequest } = require('../src/modules/rides/ride.models');
const { SharedExpense } = require('../src/modules/expenses/expense.model');

const PASSWORD = 'demo12345';
const EVENINGS = ['Mon-E', 'Tue-E', 'Wed-E', 'Thu-E'];

// [emailLocalPart, domain, university, profile]
const STUDENTS = [
  // Appendix A.1 (friend)
  ['zara.demo', 'nu.edu.pk', 'FAST', { name: 'Zara Ahmed', gender: 'Female', degree: 'BSCS', semester: 5, interests: ['Coding', 'Cricket', 'Music', 'Hiking'], availability: ['Mon-E', 'Wed-E', 'Fri-E', 'Sat-M'], studyHabit: 'Pair study' }],
  ['daniyal.demo', 'nu.edu.pk', 'FAST', { name: 'Daniyal Ahmed', gender: 'Male', degree: 'BSSE', semester: 3, interests: ['Music', 'Hiking', 'Art', 'Coding', 'Cricket'], availability: ['Mon-E', 'Wed-E', 'Fri-E', 'Sat-M'], studyHabit: 'Group study' }],
  ['hira.demo', 'seecs.edu.pk', 'NUST', { name: 'Hira Malik', gender: 'Female', degree: 'BSAI', semester: 4, interests: ['Music', 'Hiking', 'Coding', 'Cricket'], availability: ['Tue-E', 'Thu-E'], studyHabit: 'Solo study' }],
  ['sana.demo', 'comsats.edu.pk', 'COMSATS', { name: 'Sana Tariq', gender: 'Female', degree: 'BSCS', semester: 2, interests: ['Coding', 'Music'], availability: ['Mon-E', 'Fri-E'], studyHabit: 'Group study' }],
  ['bilal.demo', 'nu.edu.pk', 'FAST', { name: 'Bilal Khan', gender: 'Male', degree: 'BSSE', semester: 6, interests: ['Coding', 'Cricket', 'Gaming'], availability: ['Mon-E', 'Wed-E', 'Sun-E'], studyHabit: 'Online study' }],
  ['kamran.demo', 'nust.edu.pk', 'NUST', { name: 'Kamran Shah', gender: 'Male', degree: 'BSEE', semester: 7, interests: ['Coding'], availability: ['Mon-E', 'Wed-E', 'Fri-E'], studyHabit: 'Solo study' }],
  // Appendix A.2 (study partner)
  ['hassan.demo', 'nu.edu.pk', 'FAST', { name: 'Hassan Raza', gender: 'Male', degree: 'BSSE', semester: 3, interests: ['Football'], availability: EVENINGS, studyHabit: 'Group study' }],
  ['usman.demo', 'nu.edu.pk', 'FAST', { name: 'Usman Ali', gender: 'Male', degree: 'BSSE', semester: 3, interests: ['Football', 'Gaming'], availability: EVENINGS, studyHabit: 'Group study' }],
  ['mariam.demo', 'comsats.edu.pk', 'COMSATS', { name: 'Mariam Iqbal', gender: 'Female', degree: 'BSSE', semester: 4, interests: ['Reading', 'Art'], availability: ['Mon-E', 'Tue-E', 'Wed-E'], studyHabit: 'Group study' }],
  ['rayan.demo', 'nu.edu.pk', 'FAST', { name: 'Rayan Qureshi', gender: 'Male', degree: 'BSSE', semester: 3, interests: ['Cricket'], availability: ['Mon-E', 'Tue-E'], studyHabit: 'Group study' }],
  ['ali.demo', 'seecs.edu.pk', 'NUST', { name: 'Ali Hamid', gender: 'Male', degree: 'BSCS', semester: 3, interests: ['Coding', 'Fitness'], availability: EVENINGS, studyHabit: 'Group study' }],
  ['sara.demo', 'nu.edu.pk', 'FAST', { name: 'Sara Javed', gender: 'Female', degree: 'BSSE', semester: 6, interests: ['Photography', 'Travel'], availability: EVENINGS, studyHabit: 'Solo study' }],
  // Extras with morning slots, so a typical real profile also gets results
  ['ayesha.demo', 'nu.edu.pk', 'FAST', { name: 'Ayesha Noor', gender: 'Female', degree: 'BSSE', semester: 2, interests: ['Coding', 'Football', 'Music'], availability: ['Mon-M', 'Tue-M', 'Thu-A'], studyHabit: 'Group study' }],
  ['omer.demo', 'comsats.edu.pk', 'COMSATS', { name: 'Omer Farooq', gender: 'Male', degree: 'BSSE', semester: 2, interests: ['Cricket', 'Football', 'Gaming'], availability: ['Mon-M', 'Wed-M'], studyHabit: 'Group study' }],
  ['fatima.demo', 'nust.edu.pk', 'NUST', { name: 'Fatima Zahid', gender: 'Female', degree: 'BSDS', semester: 2, interests: ['Coding', 'Design', 'Music'], availability: ['Tue-M', 'Fri-A'], studyHabit: 'Pair study' }],
  // Appendix A.3 (roommate). Mehak is the searcher; Omar registers before Nida.
  ['mehak.demo', 'nu.edu.pk', 'FAST', { name: 'Mehak Aslam', gender: 'Female', degree: 'BSSE', semester: 4, roommate: rm(15000, 'H-12', 4, 'Early', false) }],
  ['omar.demo', 'nu.edu.pk', 'FAST', { name: 'Omar Siddiqui', gender: 'Male', degree: 'BSCS', semester: 6, roommate: rm(15000, 'G-13', 4, 'Flexible', false) }],
  ['nida.demo', 'nust.edu.pk', 'NUST', { name: 'Nida Hussain', gender: 'Female', degree: 'BSAI', semester: 3, roommate: rm(15000, 'H-12', 2, 'Flexible', true) }],
  ['farah.demo', 'seecs.edu.pk', 'NUST', { name: 'Farah Shah', gender: 'Female', degree: 'BSCS', semester: 5, roommate: rm(12000, 'H-12', 5, 'Early', false) }],
  ['hamza.demo', 'comsats.edu.pk', 'COMSATS', { name: 'Hamza Butt', gender: 'Male', degree: 'BSEE', semester: 4, roommate: rm(15000, 'H-12', 4, 'Early', true) }],
  ['laiba.demo', 'nu.edu.pk', 'FAST', { name: 'Laiba Kamal', gender: 'Female', degree: 'BBA', semester: 2, roommate: rm(10000, 'H-12', 2, 'Late', false) }],
  ['rida.demo', 'comsats.edu.pk', 'COMSATS', { name: 'Rida Fatima', gender: 'Female', degree: 'BSIT', semester: 3, roommate: rm(15000, 'H-12', null, 'Early', false) }],
];

function rm(budget, preferredLocation, cleanliness, sleepHabit, smoking) {
  return { budget, preferredLocation, cleanliness, sleepHabit, smoking };
}

async function upsertStudent(passwordHash, [local, domain, university, profile], index) {
  const email = `${local}@${domain}`;
  const registeredAt = new Date(Date.UTC(2026, 9, 1 + index));
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({ email, passwordHash, role: 'student', university, status: 'verified', createdAt: registeredAt });
  }
  await Profile.updateOne(
    { userId: user._id },
    {
      $set: { contactNumber: '0300' + String(1000000 + index).slice(-7), ...profile },
      $setOnInsert: { userId: user._id, university, registeredAt: user.createdAt },
    },
    { upsert: true },
  );
  return email;
}

// Demo Room Listings (S08): one active listing for a few roommate demo students.
const LISTINGS = [
  ['farah.demo@seecs.edu.pk', { location: 'H-12', rentShare: 12000, placesAvailable: 1 }],
  ['hamza.demo@comsats.edu.pk', { location: 'H-12', rentShare: 15000, placesAvailable: 2 }],
  ['laiba.demo@nu.edu.pk', { location: 'H-12', rentShare: 10000, placesAvailable: 1 }],
  ['omar.demo@nu.edu.pk', { location: 'G-13', rentShare: 14000, placesAvailable: 1 }],
  ['rida.demo@comsats.edu.pk', { location: 'H-12', rentShare: 13000, placesAvailable: 1 }],
];

async function upsertListings() {
  const moveInDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  for (const [email, listing] of LISTINGS) {
    const user = await User.findOne({ email });
    if (!user) continue;
    await RoomListing.updateOne(
      { ownerId: user._id, status: 'active' },
      { $set: { ...listing, moveInDate }, $setOnInsert: { ownerId: user._id, status: 'active' } },
      { upsert: true },
    );
  }
  return LISTINGS.length;
}

// Rides, seats (with their outcomes, ratings, disputes) and shared expenses created by demo
// students during manual or smoke testing are removed, so every demo starts from the same state.
// Only demo accounts are touched.
async function clearDemoActivity(emails) {
  const ids = (await User.find({ email: { $in: emails } }).select('_id').lean()).map((u) => u._id);
  const rides = await RideOffer.deleteMany({ ownerId: { $in: ids } });
  const seats = await SeatRequest.deleteMany({ $or: [{ ownerId: { $in: ids } }, { riderId: { $in: ids } }] });
  const expenses = await SharedExpense.deleteMany({ payerId: { $in: ids } });
  return rides.deletedCount + seats.deletedCount + expenses.deletedCount;
}

async function main() {
  if (config.env !== 'development') {
    throw new Error(`seed:demo only runs in development (NODE_ENV is "${config.env}")`);
  }
  await connectDatabase(config.mongo);
  const passwordHash = await bcrypt.hash(PASSWORD, config.auth.bcryptRounds);
  const emails = [];
  for (const [index, student] of STUDENTS.entries()) emails.push(await upsertStudent(passwordHash, student, index));
  console.log(`Seeded ${emails.length} demo students in "${config.mongo.dbName}" (password: ${PASSWORD}):`);
  emails.forEach((email) => console.log(`  ${email}`));
  console.log(`Seeded ${await upsertListings()} demo room listings.`);
  console.log(`Cleared ${await clearDemoActivity(emails)} demo rides / seats / shared expenses (fresh start for a demo).`);
  console.log('Try: zara.demo (friend A.1), hassan.demo (study partner A.2), mehak.demo (roommate A.3), all @nu.edu.pk.');
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => disconnectDatabase());
