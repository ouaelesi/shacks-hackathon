require('dotenv').config();
const connectDB = require('../src/db');
const Indicator = require('../src/models/Indicator');
const Report = require('../src/models/Report');

async function run() {
  await connectDB();
  await Indicator.deleteMany({});
  await Report.deleteMany({});

  const seed = await Indicator.create({
    type: 'phone',
    value: '+15145550000',
    status: 'unverified',
    confidence: 0.8,
    tags: ['rental-scam','repeated-report'],
    sources: [{ name: 'scamsearch', externalId: 'SS-12345', confidence: 0.6 }],
  });

  await Report.create({
    type: 'phone',
    value: '+15145550000',
    description: 'Asked for deposit via crypto for a fake apartment in Montreal.',
    city: 'Montreal',
    status: 'unverified',
    indicatorRef: seed._id
  });

  console.log('Seeded.');
  process.exit(0);
}

run();
