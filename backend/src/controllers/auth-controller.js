import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/user-model.js';

const duplicateEmail = { error: { message: 'Email is already registered' } };
const invalidCredentials = { error: { message: 'Invalid email or password' } };

export async function register(req, res) {
  const { name, email, password } = req.body ?? {};
  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim()
      || typeof password !== 'string' || !password) {
    return res.status(400).json({ error: { message: 'Name, email and password are required' } });
  }
  if (password.length < 6 || bcrypt.truncates(password)) {
    return res.status(400).json({ error: { message: 'Password must have at least 6 characters and at most 72 bytes' } });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) return res.status(409).json(duplicateEmail);

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email: normalizedEmail, passwordHash });
    return res.status(201).json(user);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json(duplicateEmail);
    throw error;
  }
}

export async function login(req, res) {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || bcrypt.truncates(password)) {
    return res.status(401).json(invalidCredentials);
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  if (!user || !await bcrypt.compare(password, user.passwordHash)) {
    return res.status(401).json(invalidCredentials);
  }

  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  });
  return res.json({ token, user });
}

export async function me(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ error: { message: 'Unauthorized' } });
  return res.json(user);
}
