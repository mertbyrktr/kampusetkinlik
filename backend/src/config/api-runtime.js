import { connectDatabase } from './database.js';
import { User } from '../models/user-model.js';

let initialization;

export function initializeApi() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret === 'replace-with-a-random-secret') {
    return Promise.reject(new Error('JWT_SECRET için rastgele bir değer gerekli'));
  }

  // Concurrent requests share initialization; a failed cold start can be retried.
  initialization ??= (async () => {
    await connectDatabase();
    await User.init();
  })().catch((error) => {
    initialization = undefined;
    throw error;
  });
  return initialization;
}
