import { json, Router } from 'express';
import { login, me, register } from '../controllers/auth-controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const parseBody = json();
router.post('/register', parseBody, register);
router.post('/login', parseBody, login);
router.get('/me', requireAuth, me);

export default router;
