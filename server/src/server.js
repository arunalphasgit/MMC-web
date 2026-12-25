process.env.TZ = process.env.TZ || 'Asia/Kolkata';
import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import { seedBreakfast } from './utils/seedBreakfast.js';

const { MONGO_URI, JWT_SECRET, CLIENT_URL, PORT = 5000 } = process.env;
if (!MONGO_URI || !CLIENT_URL || !JWT_SECRET || JWT_SECRET.length < 32 || JWT_SECRET.startsWith('change-me')) {
  console.error('Missing/weak environment variables. Copy .env.example to .env and set MONGO_URI, CLIENT_URL and a random JWT_SECRET (32+ chars).');
  process.exit(1);
}

mongoose.connection.on('disconnected', () => console.error('MongoDB disconnected'));
try {
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 8000 });
  console.log('MongoDB connected');
  await seedBreakfast();
  app.listen(PORT, () => console.log(`MMC server running on http://localhost:${PORT}`));
} catch (e) {
  console.error('Database connection failed:', e.message);
  process.exit(1);
}
