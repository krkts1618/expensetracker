import {
  getUserPeriodAnalytics,
  resolvePeriod,
} from '../services/analyticsService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const { month, year } = resolvePeriod(req.query);
  const data = await getUserPeriodAnalytics(req.user.id, month, year, {
    includeRecent: true,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dashboard analytics retrieved successfully.',
    data,
  });
});
