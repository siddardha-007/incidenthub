import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // database-level uniqueness
      lowercase: true,
      trim: true,
    },
    // select: false -> the hash is never loaded unless explicitly requested
    password: { type: String, required: true, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (doc, ret) => {
        delete ret.password; // second line of defense: never serialize the hash
        return ret;
      },
    },
  }
);

export const User = mongoose.model('User', userSchema);