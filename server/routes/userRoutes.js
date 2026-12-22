import { Router } from 'express';
import { getUserProfile } from '../controllers/userController.js';

export function createUserRouter({ requireAuth }) {
  const router = Router();

  router.get('/profile', requireAuth, getUserProfile);

  return router;
}
