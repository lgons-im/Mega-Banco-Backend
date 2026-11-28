import { Router } from 'express';
import { manejar } from '../utils/manejar.js';
import { requiere } from '../middlewares/auth.js';
import { loginLimiter } from '../middlewares/loginLimiter.js';
import * as c from '../controllers/authController.js';
export const auth = Router();
auth.post('/login', loginLimiter, manejar(c.login));
auth.post('/registro', manejar(c.registro, 201));
auth.get('/me', requiere(), manejar(c.me));
