/**
 * Timezone Strategy:
 * PennyWise normalizes transaction calendar dates in UTC (HTML date inputs
 * parse to YYYY-MM-DDT00:00:00.000Z). All monthly boundary filters and
 * MongoDB $year/$month groupings operate in UTC for deterministic results.
 */

const SHORT_MONTH_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: '2-digit',
  timeZone: 'UTC',
});

export function getCurrentUtcPeriod(now = new Date()) {
  return {
    month: now.getUTCMonth() + 1,
    year: now.getUTCFullYear(),
  };
}

export function getMonthRangeUtc(month, year) {
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  return { start, end };
}

/**
 * Builds 6 chronological UTC calendar month buckets ending at (endMonth, endYear),
 * handling year boundaries cleanly (e.g., Feb 2026 -> Sep 2025..Feb 2026).
 */
export function getSixMonthWindowUtc(endMonth, endYear) {
  const buckets = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const bucketDate = new Date(Date.UTC(endYear, endMonth - 1 - offset, 1, 0, 0, 0, 0));
    const year = bucketDate.getUTCFullYear();
    const month = bucketDate.getUTCMonth() + 1;
    buckets.push({
      year,
      month,
      key: `${year}-${month}`,
      label: SHORT_MONTH_FORMATTER.format(bucketDate),
    });
  }

  const windowStart = new Date(Date.UTC(buckets[0].year, buckets[0].month - 1, 1, 0, 0, 0, 0));
  const windowEnd = new Date(Date.UTC(endYear, endMonth, 1, 0, 0, 0, 0));

  return { windowStart, windowEnd, buckets };
}
