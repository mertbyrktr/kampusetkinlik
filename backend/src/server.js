import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './config/database.js';
import { User } from './models/user-model.js';

const PORT = process.env.PORT || 3000;
try {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret === 'replace-with-a-random-secret') {
    throw new Error('JWT_SECRET için rastgele bir değer gerekli');
  }
  await connectDatabase();
  await User.init();
  app.listen(PORT, () => console.log(`API: http://localhost:${PORT}`));
} catch (error) {
  console.error(`API başlatılamadı: ${error.message}`);
  process.exitCode = 1;
  await User.db.close();
}
