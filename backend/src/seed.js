import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from './config/database.js';
import { seedEvents } from './data/seed-events.js';
import { Event } from './models/event-model.js';
import { User } from './models/user-model.js';

try {
  await connectDatabase();
  await User.init();
  const seedUser = new User({
    name: 'Örnek Etkinlik Sahibi',
    email: 'seed@example.com',
    passwordHash: await bcrypt.hash(randomBytes(32).toString('hex'), 10),
  });
  const events = seedEvents.map((event) => ({ ...event, owner: seedUser._id }));
  await Promise.all([seedUser.validate(), ...events.map((event) => new Event(event).validate())]);
  await Event.deleteMany({});
  await User.deleteMany({});
  await seedUser.save();
  const created = await Event.insertMany(events);
  console.log(`${created.length} etkinlik eklendi`);
} catch (error) {
  console.error(`Örnek kayıtlar yüklenemedi: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
