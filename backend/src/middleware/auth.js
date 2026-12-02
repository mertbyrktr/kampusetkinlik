import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

const unauthorized = { error: { message: 'Unauthorized' } };

export function requireAuth(req, res, next) {
  const authorization = req.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return res.status(401).json(unauthorized);

  let payload;
  try {
    payload = jwt.verify(authorization.slice('Bearer '.length), process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
  } catch {
    return res.status(401).json(unauthorized);
  }

  if (typeof payload.sub !== 'string' || !mongoose.isObjectIdOrHexString(payload.sub)
      || !Number.isFinite(payload.exp)) {
    return res.status(401).json(unauthorized);
  }
  req.user = { id: payload.sub };
  next();
}
