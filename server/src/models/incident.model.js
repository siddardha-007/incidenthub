import mongoose from 'mongoose';
import { SEVERITIES, SEVERITY_RANK, STATUSES } from '../constants/index.js';

const { Schema } = mongoose;

// Embedded sub-document: one entry per lifecycle event.
const activitySchema = new Schema({
  action: { type: String, required: true, trim: true },
  previousStatus: { type: String, enum: STATUSES }, // absent for the first entry
  newStatus: { type: String, enum: STATUSES, required: true },
  performedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  note: { type: String, trim: true, default: '' },
  timestamp: { type: Date, default: Date.now },
});

const incidentSchema = new Schema(
  {
    incidentRef: { type: String, required: true, unique: true },
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 3, maxlength: 150 },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 5000 },
    service: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
    severity: { type: String, enum: SEVERITIES, required: [true, 'Severity is required'] },
    // Derived from severity (see pre-validate hook). Used only for priority sorting.
    severityRank: { type: Number },
    status: { type: String, enum: STATUSES, default: 'Open' },
    rootCause: { type: String, trim: true, maxlength: 2000, default: '' },
    resolutionNotes: { type: String, trim: true, maxlength: 2000, default: '' },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    resolvedAt: { type: Date, default: null },
    activityHistory: [activitySchema],
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (doc, ret) => {
        delete ret.severityRank; // internal field
        return ret;
      },
    },
  }
);

// Keep severityRank in sync whenever an incident is validated (create or save).
incidentSchema.pre('validate', function () {
  this.severityRank = SEVERITY_RANK[this.severity];
});

// Indexes for the most common queries (all queries are scoped by reportedBy).
incidentSchema.index({ reportedBy: 1, createdAt: -1 });
incidentSchema.index({ reportedBy: 1, severityRank: -1, createdAt: -1 });
incidentSchema.index({ reportedBy: 1, status: 1 });
incidentSchema.index({ reportedBy: 1, service: 1 });
incidentSchema.index({ service: 1 }); // "does this service have incidents?"

export const Incident = mongoose.model('Incident', incidentSchema);