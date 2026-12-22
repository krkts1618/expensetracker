import apiClient from './apiClient';
import { API_ENDPOINTS } from './endpoints';

export async function fetchMonthlyReport(month, year) {
  const response = await apiClient.get(API_ENDPOINTS.REPORTS.MONTHLY, {
    params: { month, year },
  });
  return response.data.data;
}

export async function fetchCategoryReport(month, year) {
  const response = await apiClient.get(API_ENDPOINTS.REPORTS.CATEGORY, {
    params: { month, year },
  });
  return response.data.data;
}

function parseFilenameFromDisposition(headerValue, fallback) {
  if (!headerValue) return fallback;
  const match = /filename="?([^";]+)"?/i.exec(headerValue);
  return match ? match[1] : fallback;
}

/**
 * Calls GET /api/reports/export and triggers a real browser CSV file download.
 */
export async function downloadTransactionsCsv(month, year) {
  const params = month && year ? { month, year } : undefined;
  const fallbackName =
    month && year
      ? `pennywise-transactions-${year}-${String(month).padStart(2, '0')}.csv`
      : 'pennywise-transactions-all.csv';

  try {
    const response = await apiClient.get(API_ENDPOINTS.REPORTS.EXPORT, {
      params,
      responseType: 'blob',
    });

    const filename = parseFilenameFromDisposition(
      response.headers?.['content-disposition'],
      fallbackName
    );

    const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);

    return { filename };
  } catch (err) {
    if (err instanceof Blob) {
      throw new Error('Unable to export CSV report.');
    }
    throw err;
  }
}
