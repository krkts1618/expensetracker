import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../constants/categories.js';
import { roundCurrency } from './currency.js';

export const DEFAULT_TRANSACTION_COUNT = 520;
export const DEFAULT_MONTH_SPAN = 12;

export const DEFAULT_DEMO_USER = {
  name: 'Aarav Sharma (Demo)',
  email: 'demo@pennywise.app',
};

const BUDGET_USAGE_RATIOS = [
  0.76, // current month: healthy (~76%)
  0.88, // prior month: warning (~88%)
  1.06, // 2 months ago: exceeded (~106%)
  0.72,
  0.84,
  0.68,
  0.93,
  0.74,
  1.08,
  0.79,
  0.85,
  0.71,
];

const EXPENSE_TEMPLATES = {
  Food: [
    { title: 'Supermarket Grocery Run', min: 850, max: 3200, desc: 'Weekly fresh produce, dairy, and pantry essentials' },
    { title: 'Specialty Coffee & Bakery', min: 220, max: 680, desc: 'Artisan espresso and morning sourdough' },
    { title: 'Dinner Out with Friends', min: 950, max: 2800, desc: 'Evening restaurant split bill' },
    { title: 'Quick Lunch Delivery', min: 190, max: 540, desc: 'Weekday express meal order' },
  ],
  Transportation: [
    { title: 'Metro Smart Card Recharge', min: 400, max: 1200, desc: 'Monthly urban transit pass top-up' },
    { title: 'Petrol Station Refuel', min: 1200, max: 3400, desc: 'Regular fuel tank refill' },
    { title: 'City Cab Ride', min: 160, max: 780, desc: 'Point-to-point commute cab fare' },
    { title: 'Highway Toll & Parking', min: 140, max: 550, desc: 'FASTag toll deduction and garage parking' },
  ],
  Shopping: [
    { title: 'Everyday Apparel Purchase', min: 1100, max: 4500, desc: 'Casual wardrobe and seasonal basics' },
    { title: 'Home Kitchen Essentials', min: 650, max: 2900, desc: 'Cookware and storage organizers' },
    { title: 'Desk Tech Accessories', min: 799, max: 5800, desc: 'USB-C hub, cables, and ergonomic mouse pad' },
    { title: 'Personal Care Restock', min: 450, max: 1850, desc: 'Toiletries and daily household consumables' },
  ],
  Entertainment: [
    { title: 'Streaming Bundle Subscription', min: 499, max: 1199, desc: 'Monthly video and music streaming plans' },
    { title: 'Weekend Cinema Tickets', min: 420, max: 1450, desc: 'Multiplex movie screening and refreshments' },
    { title: 'Digital Books & Games', min: 299, max: 1999, desc: 'E-book bundle and indie game purchase' },
    { title: 'Live Concert & Event Pass', min: 1200, max: 3200, desc: 'Weekend cultural show booking' },
  ],
  Bills: [
    { title: 'Electricity Utility Bill', min: 1450, max: 3900, desc: 'Monthly residential power meter billing' },
    { title: 'Fiber Broadband & Wi-Fi', min: 999, max: 1499, desc: 'High-speed home internet plan' },
    { title: 'Mobile Postpaid Plan', min: 499, max: 899, desc: 'Monthly mobile voice and 5G data billing' },
    { title: 'Water & Piped Gas Bill', min: 450, max: 1350, desc: 'Monthly municipal utilities settlement' },
  ],
  Healthcare: [
    { title: 'Pharmacy Prescription Refill', min: 320, max: 1650, desc: 'Vitamins and monthly pharmacy order' },
    { title: 'Dental Routine Checkup', min: 800, max: 2800, desc: 'Preventive cleaning and clinic consultation' },
    { title: 'Preventive Lab Blood Panel', min: 1200, max: 4200, desc: 'Routine wellness diagnostic screening' },
  ],
  Education: [
    { title: 'Technical Video Course', min: 649, max: 2499, desc: 'Full-stack architecture and cloud workshop' },
    { title: 'Programming Reference Book', min: 550, max: 1950, desc: 'Systems engineering paperback edition' },
    { title: 'Certification Practice Exam', min: 900, max: 3800, desc: 'Cloud practitioner mock assessment bundle' },
  ],
  Travel: [
    { title: 'Intercity Express Train Ticket', min: 950, max: 2950, desc: 'Confirmed round-trip rail reservation' },
    { title: 'Weekend Hotel Stay Deposit', min: 2800, max: 7600, desc: 'Short getaway lodging booking' },
    { title: 'Airport Shuttle & Lounge', min: 550, max: 2100, desc: 'Terminal transfer and travel transit pass' },
  ],
  Housing: [
    { title: 'Monthly Apartment Rent', min: 22000, max: 24500, desc: 'Monthly residential lease payment' },
    { title: 'Society Maintenance Charge', min: 2400, max: 3200, desc: 'Building upkeep and security dues' },
    { title: 'Home Repair & Plumbing', min: 650, max: 2600, desc: 'Minor apartment fixture servicing' },
  ],
  Other: [
    { title: 'Courier & Parcel Postage', min: 180, max: 750, desc: 'Document shipping and packaging fee' },
    { title: 'Dry Cleaning & Laundry', min: 320, max: 1100, desc: 'Garment press and seasonal dry cleaning' },
    { title: 'Community Charity Contribution', min: 500, max: 2000, desc: 'Monthly neighborhood education fund' },
  ],
};

const INCOME_TEMPLATES = {
  Salary: [
    { title: 'Monthly Tech Salary Credit', min: 76000, max: 86000, desc: 'Primary payroll direct bank deposit' },
    { title: 'Quarterly Performance Bonus', min: 12000, max: 24000, desc: 'Incentive payout for sprint milestones' },
  ],
  Freelance: [
    { title: 'React Frontend Audit Retainer', min: 9500, max: 22000, desc: 'Client invoice settlement, UI performance review' },
    { title: 'API Integration Milestone', min: 8000, max: 18500, desc: 'Backend service consulting deliverable' },
  ],
  Business: [
    { title: 'SaaS Template Store Payout', min: 4200, max: 12500, desc: 'Net monthly digital product revenue' },
    { title: 'Workshop Ticket Settlement', min: 3500, max: 9800, desc: 'Weekend technical session registrations' },
  ],
  Investment: [
    { title: 'Index Fund Dividend Credit', min: 1600, max: 6400, desc: 'Quarterly equity mutual fund distribution' },
    { title: 'Fixed Deposit Interest Payout', min: 2100, max: 5200, desc: 'Savings instrument accrued interest' },
  ],
  Gift: [
    { title: 'Family Festive Gift', min: 1500, max: 6000, desc: 'Family celebration cash transfer' },
    { title: 'Birthday Gift Transfer', min: 1000, max: 4500, desc: 'Personal gift received' },
  ],
  Other: [
    { title: 'Credit Card Cashback Credit', min: 450, max: 1950, desc: 'Monthly reward points statement redemption' },
    { title: 'Utility Deposit Refund', min: 850, max: 3200, desc: 'Account closure balance adjustment' },
  ],
};

/**
 * Deterministic PRNG (Mulberry32) so generated sample datasets remain realistic and reproducible.
 */
function createSeededRng(seed = 20261222) {
  let state = seed >>> 0;
  return function nextRandom() {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function randomAmount(rng, min, max) {
  const raw = min + rng() * (max - min);
  // Blend whole rupee amounts with occasional paisa decimals for realistic ledgers
  return roundCurrency(Math.round(raw * 2) / 2);
}

function pickRandom(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/**
 * Parses CLI flags and npm_config_* fallbacks cleanly.
 */
export function parseSeedArgs(argv = [], env = process.env) {
  const options = {
    email: env.SEED_USER_EMAIL || env.npm_config_email || '',
    password: env.SEED_USER_PASSWORD || env.npm_config_password || '',
    count: DEFAULT_TRANSACTION_COUNT,
    months: DEFAULT_MONTH_SPAN,
    reset: env.npm_config_reset === 'true',
    demo: env.npm_config_demo === 'true',
    force: env.npm_config_force === 'true',
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--reset') {
      options.reset = true;
    } else if (token === '--demo') {
      options.demo = true;
    } else if (token === '--force') {
      options.force = true;
    } else if (token.startsWith('--email=')) {
      options.email = token.slice('--email='.length).trim();
    } else if (token === '--email' && argv[i + 1]) {
      options.email = argv[++i].trim();
    } else if (token.startsWith('--password=')) {
      options.password = token.slice('--password='.length);
    } else if (token === '--password' && argv[i + 1]) {
      options.password = argv[++i];
    } else if (token.startsWith('--count=')) {
      options.count = Number.parseInt(token.slice('--count='.length), 10);
    } else if (token === '--count' && argv[i + 1]) {
      options.count = Number.parseInt(argv[++i], 10);
    } else if (token.startsWith('--months=')) {
      options.months = Number.parseInt(token.slice('--months='.length), 10);
    } else if (token === '--months' && argv[i + 1]) {
      options.months = Number.parseInt(argv[++i], 10);
    }
  }

  if (!Number.isInteger(options.count) || options.count < 1 || options.count > 5000) {
    throw new Error('--count must be an integer between 1 and 5000.');
  }

  if (!Number.isInteger(options.months) || options.months < 1 || options.months > 36) {
    throw new Error('--months must be an integer between 1 and 36.');
  }

  options.email = String(options.email || '').trim().toLowerCase();
  return options;
}

function buildUtcDateInMonth(year, month, day, rng) {
  const hour = randomInt(rng, 7, 21);
  const minute = randomInt(rng, 0, 59);
  return new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0));
}

function createEntryFromTemplate({ userId, type, category, template, date, rng }) {
  return {
    userId,
    title: template.title,
    amount: randomAmount(rng, template.min, template.max),
    type,
    category,
    date,
    description: template.desc,
  };
}

/**
 * Generates schema-valid Transaction and Budget documents spanning recent UTC months.
 * Every category is strictly matched to its transaction type and budgets reflect actual expenses.
 */
export function buildSeedDataset({
  userId,
  count = DEFAULT_TRANSACTION_COUNT,
  months = DEFAULT_MONTH_SPAN,
  referenceDate = new Date(),
  seed = 20261222,
} = {}) {
  if (!userId) {
    throw new Error('userId is required to build user-scoped seed documents.');
  }

  const rng = createSeededRng(seed);
  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth() + 1;
  const refDay = Math.max(1, referenceDate.getUTCDate());

  const transactions = [];
  const monthlyExpenseTotals = new Map();
  const periods = [];

  for (let offset = 0; offset < months; offset += 1) {
    const periodAnchor = new Date(Date.UTC(refYear, refMonth - 1 - offset, 1, 0, 0, 0, 0));
    const year = periodAnchor.getUTCFullYear();
    const month = periodAnchor.getUTCMonth() + 1;
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const maxDay = offset === 0 ? Math.min(refDay, daysInMonth) : daysInMonth;

    periods.push({ offset, year, month, maxDay, key: `${year}-${month}` });
    monthlyExpenseTotals.set(`${year}-${month}`, 0);
  }

  const basePerMonth = Math.floor(count / months);
  const remainder = count % months;

  // Weighted category rotation keeps Food, Transportation, Shopping, and Bills naturally prominent
  const expenseCategoryPool = [
    ...EXPENSE_CATEGORIES,
    'Food',
    'Food',
    'Transportation',
    'Transportation',
    'Shopping',
    'Bills',
    'Entertainment',
  ];

  const secondaryIncomePool = INCOME_CATEGORIES.filter((cat) => cat !== 'Salary');

  for (let idx = 0; idx < periods.length; idx += 1) {
    const { year, month, maxDay, key } = periods[idx];
    const targetForMonth = basePerMonth + (idx < remainder ? 1 : 0);
    let generatedInMonth = 0;

    const recordTransaction = (doc) => {
      transactions.push(doc);
      generatedInMonth += 1;
      if (doc.type === 'expense') {
        monthlyExpenseTotals.set(
          key,
          roundCurrency((monthlyExpenseTotals.get(key) || 0) + doc.amount)
        );
      }
    };

    // Monthly anchor transactions (Salary, Rent, Broadband) when slot count allows
    if (generatedInMonth < targetForMonth) {
      recordTransaction(
        createEntryFromTemplate({
          userId,
          type: 'income',
          category: 'Salary',
          template: INCOME_TEMPLATES.Salary[0],
          date: buildUtcDateInMonth(year, month, Math.min(1, maxDay), rng),
          rng,
        })
      );
    }

    if (generatedInMonth < targetForMonth) {
      recordTransaction(
        createEntryFromTemplate({
          userId,
          type: 'expense',
          category: 'Housing',
          template: EXPENSE_TEMPLATES.Housing[0],
          date: buildUtcDateInMonth(year, month, Math.min(3, maxDay), rng),
          rng,
        })
      );
    }

    if (generatedInMonth < targetForMonth) {
      recordTransaction(
        createEntryFromTemplate({
          userId,
          type: 'expense',
          category: 'Bills',
          template: EXPENSE_TEMPLATES.Bills[0],
          date: buildUtcDateInMonth(year, month, Math.min(7, maxDay), rng),
          rng,
        })
      );
    }

    while (generatedInMonth < targetForMonth) {
      // ~14% additional income entries (Freelance, Investment, Business, Gift, Other)
      const isIncome = generatedInMonth % 7 === 4;
      const day = randomInt(rng, 1, maxDay);
      const date = buildUtcDateInMonth(year, month, day, rng);

      if (isIncome) {
        const category = secondaryIncomePool[(generatedInMonth + idx) % secondaryIncomePool.length];
        const template = pickRandom(rng, INCOME_TEMPLATES[category]);
        recordTransaction(
          createEntryFromTemplate({
            userId,
            type: 'income',
            category,
            template,
            date,
            rng,
          })
        );
      } else {
        const category =
          expenseCategoryPool[(generatedInMonth + idx * 3) % expenseCategoryPool.length];
        const templates = EXPENSE_TEMPLATES[category].filter(
          (item) => !(category === 'Housing' && item.title === 'Monthly Apartment Rent')
        );
        const template = pickRandom(rng, templates.length > 0 ? templates : EXPENSE_TEMPLATES[category]);
        recordTransaction(
          createEntryFromTemplate({
            userId,
            type: 'expense',
            category,
            template,
            date,
            rng,
          })
        );
      }
    }
  }

  // Compute monthly budgets calibrated to real expenses so Healthy, Warning, and Exceeded states appear
  const budgets = periods.map(({ offset, year, month, key }) => {
    const monthExpenses = monthlyExpenseTotals.get(key) || 0;
    const targetRatio = BUDGET_USAGE_RATIOS[offset % BUDGET_USAGE_RATIOS.length];
    const rawLimit = monthExpenses > 0 ? monthExpenses / targetRatio : 45000;
    const roundedLimit = Math.max(5000, Math.round(rawLimit / 100) * 100);

    return {
      userId,
      month,
      year,
      monthlyLimit: roundCurrency(roundedLimit),
    };
  });

  // Order newest-first for deterministic inspection
  transactions.sort((a, b) => b.date.getTime() - a.date.getTime());

  return {
    transactions,
    budgets,
    summary: {
      transactionCount: transactions.length,
      budgetCount: budgets.length,
      monthsCovered: periods.length,
    },
  };
}
