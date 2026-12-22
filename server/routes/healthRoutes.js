import { Router } from 'express';
import { createHealthController } from '../controllers/healthController.js';

export function createHealthRouter(nodeEnv) {
  const router = Router();
  router.get('/', createHealthController(nodeEnv));
  return router;
}
