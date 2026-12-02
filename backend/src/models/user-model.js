import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, cast: false, required: true, trim: true },
  email: { type: String, cast: false, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, cast: false, required: true, select: false },
}, {
  timestamps: true,
  toJSON: {
    transform: (_document, { _id, name, email }) => ({ _id, name, email }),
  },
});

export const User = mongoose.model('User', userSchema);
