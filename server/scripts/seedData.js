import bcrypt from 'bcrypt';
import { loadEnvironment } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import {
  buildSeedDataset,
  DEFAULT_DEMO_USER,
  parseSeedArgs,
} from '../utils/seedGenerator.js';

const DEMO_DEFAULT_PASSWORD = 'PennyWise@2026!';

function meetsPasswordPolicy(password = '') {
  return (
    password.length >= 8 &&
    password.length <= 128 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

async function resolveTargetUser(options, bcryptRounds) {
  if (options.email) {
    const existing = await User.findOne({ email: options.email });
    if (existing) {
      return { user: existing, created: false, usedDefaultDemo: false };
    }

    if (!options.password) {
      throw new Error(
        `No user found for email "${options.email}". Register that account in PennyWise first, pass --password="<StrongPass1!>", or run "npm run seed" without --email to use ${DEFAULT_DEMO_USER.email}.`
      );
    }

    if (!meetsPasswordPolicy(options.password)) {
      throw new Error(
        'Provided --password must be 8-128 chars with uppercase, lowercase, number, and special character.'
      );
    }

    const passwordHash = await bcrypt.hash(options.password, bcryptRounds);
    const localName = options.email.split('@')[0] || 'PennyWise User';
    const createdUser = await User.create({
      name: localName.length >= 2 ? localName : `${localName} User`,
      email: options.email,
      password: passwordHash,
    });

    return { user: createdUser, created: true, usedDefaultDemo: false };
  }

  if (!options.demo) {
    const latestRegisteredUser = await User.findOne({
      email: { $ne: DEFAULT_DEMO_USER.email },
    }).sort({ createdAt: -1 });

    if (latestRegisteredUser) {
      return { user: latestRegisteredUser, created: false, usedDefaultDemo: false };
    }
  }

  const demoUser = await User.findOne({ email: DEFAULT_DEMO_USER.email });
  if (demoUser) {
    return { user: demoUser, created: false, usedDefaultDemo: true };
  }

  const demoPassword = options.password || DEMO_DEFAULT_PASSWORD;
  if (!meetsPasswordPolicy(demoPassword)) {
    throw new Error(
      'Demo password must be 8-128 chars with uppercase, lowercase, number, and special character.'
    );
  }

  const passwordHash = await bcrypt.hash(demoPassword, bcryptRounds);
  const createdDemoUser = await User.create({
    name: DEFAULT_DEMO_USER.name,
    email: DEFAULT_DEMO_USER.email,
    password: passwordHash,
  });

  return {
    user: createdDemoUser,
    created: true,
    usedDefaultDemo: true,
    demoPasswordUsed: demoPassword,
  };
}

async function runSeed() {
  const config = loadEnvironment();
  const options = parseSeedArgs(process.argv.slice(2));

  if (config.isProduction && !options.force) {
    throw new Error(
      'Refusing to seed sample documents in NODE_ENV=production. Pass --force if intentional.'
    );
  }

  await connectDatabase(config.mongodbUri);

  try {
    const { user, created, usedDefaultDemo, demoPasswordUsed } =
      await resolveTargetUser(options, config.bcryptRounds);

    if (options.reset) {
      const [txReset, budgetReset] = await Promise.all([
        Transaction.deleteMany({ userId: user._id }),
        Budget.deleteMany({ userId: user._id }),
      ]);
      console.log(
        `[Seed] Cleared prior user-scoped data: ${txReset.deletedCount} transactions, ${budgetReset.deletedCount} budgets.`
      );
    }

    const dataset = buildSeedDataset({
      userId: user._id,
      count: options.count,
      months: options.months,
    });

    const insertedTransactions = await Transaction.insertMany(dataset.transactions, {
      ordered: true,
    });

    const budgetOps = dataset.budgets.map((budget) => ({
      updateOne: {
        filter: { userId: user._id, month: budget.month, year: budget.year },
        update: { $set: { monthlyLimit: budget.monthlyLimit } },
        upsert: true,
      },
    }));

    const budgetResult = await Budget.bulkWrite(budgetOps, { ordered: false });

    const [totalUserTransactions, totalUserBudgets] = await Promise.all([
      Transaction.countDocuments({ userId: user._id }),
      Budget.countDocuments({ userId: user._id }),
    ]);

    const totalUserDocuments = totalUserTransactions + totalUserBudgets + 1;

    console.log('\n[Seed] MongoDB population completed successfully.');
    console.log(`  Target User      : ${user.name} <${user.email}> (${created ? 'created' : 'existing'})`);
    console.log(`  Transactions Added: ${insertedTransactions.length}`);
    console.log(
      `  Budgets Upserted : ${(budgetResult.upsertedCount || 0) + (budgetResult.modifiedCount || 0)} (${dataset.budgets.length} monthly periods)`
    );
    console.log(
      `  User Totals in DB: ${totalUserTransactions} transactions + ${totalUserBudgets} budgets + 1 user = ${totalUserDocuments} documents`
    );

    if (usedDefaultDemo) {
      console.log('\n[Seed] Demo login credentials:');
      console.log(`  Email   : ${DEFAULT_DEMO_USER.email}`);
      console.log(
        `  Password: ${demoPasswordUsed || '(existing password kept — pass --reset or register a new email if needed)'}`
      );
      console.log('\n  Tip: To add 520+ documents to your own registered account instead, run:');
      console.log('    npm run seed -- --email=your-email@example.com');
    }
  } finally {
    await disconnectDatabase();
  }
}

runSeed().catch((err) => {
  console.error(`[Seed] Failed: ${err.message}`);
  process.exit(1);
});
