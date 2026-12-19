import mongoose from 'mongoose';

const contactSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80,
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
}, { _id: false });

const incidentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 5,
    maxlength: 120,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    minlength: 10,
    maxlength: 5_000,
  },
  service: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100,
  },
  environment: {
    type: String,
    required: true,
    enum: ['Production', 'Staging', 'Development'],
  },
  severity: {
    type: String,
    required: true,
    enum: ['Low', 'Medium', 'High', 'Critical'],
  },
  status: {
    type: String,
    required: true,
    enum: ['Open', 'Investigating', 'Resolved'],
    default: 'Open',
  },
  reporter: {
    type: contactSchema,
    required: true,
  },
  assignee: {
    type: contactSchema,
    default: null,
  },
  resolvedAt: {
    type: Date,
    default: null,
  },
}, {
  timestamps: true,
  versionKey: false,
});

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ updatedAt: -1 });
incidentSchema.index({ title: 'text', description: 'text', service: 'text' });

export const Incident = mongoose.model('Incident', incidentSchema);
