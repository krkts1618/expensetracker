import { getHealthStatus } from '../services/healthService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export function createHealthController(nodeEnv) {
  return function getHealth(_req, res) {
    const health = getHealthStatus(nodeEnv);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'PennyWise API is healthy',
      data: health,
    });
  };
}
