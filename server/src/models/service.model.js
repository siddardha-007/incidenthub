import mongoose from 'mongoose';
import { ENVIRONMENTS } from '../constants/index.js';

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Service name is required'], trim: true, minlength: 2, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    environment: { type: String, enum: ENVIRONMENTS, required: [true, 'Environment is required'] },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

// One owner cannot register the same service name twice in the same environment.
// The owner prefix also speeds up "list my services".
serviceSchema.index({ owner: 1, name: 1, environment: 1 }, { unique: true });

export const Service = mongoose.model('Service', serviceSchema);