const FORMULA_TRIGGER_REGEX = /^[\t\r ]*[=+\-@]/;

/**
 * Escapes CSV values according to RFC 4180 and neutralizes spreadsheet formula
 * injection (CWE-1236) for cells starting with =, +, -, @, tab, or carriage return.
 */
export function formatCsvCell(value, { protectFormula = true } = {}) {
  if (value === null || value === undefined) {
    return '';
  }

  let text = String(value);

  if (protectFormula && FORMULA_TRIGGER_REGEX.test(text)) {
    text = `'${text}`;
  }

  if (/[",\r\n]/.test(text)) {
    text = `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

/**
 * Generates an RFC-4180 CSV string for sanitized user transactions.
 * Only safe export columns are included; passwords, tokens, and internal IDs are omitted.
 */
export function buildTransactionsCsv(transactions = []) {
  const headers = ['Title', 'Amount', 'Type', 'Category', 'Date', 'Description'];
  const lines = [headers.join(',')];

  for (const tx of transactions) {
    const isoDate =
      tx.date instanceof Date
        ? tx.date.toISOString().slice(0, 10)
        : new Date(tx.date).toISOString().slice(0, 10);

    const row = [
      formatCsvCell(tx.title, { protectFormula: true }),
      formatCsvCell(Number(tx.amount).toFixed(2), { protectFormula: false }),
      formatCsvCell(tx.type, { protectFormula: true }),
      formatCsvCell(tx.category, { protectFormula: true }),
      formatCsvCell(isoDate, { protectFormula: false }),
      formatCsvCell(tx.description || '', { protectFormula: true }),
    ];

    lines.push(row.join(','));
  }

  return `${lines.join('\r\n')}\r\n`;
}
