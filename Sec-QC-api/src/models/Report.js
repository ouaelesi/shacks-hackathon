const { Schema, model } = require('mongoose');
const { customAlphabet } = require('nanoid');

const nanoid = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 10);

const ReportSchema = new Schema({
  reportId: { type: String, default: () => `R-${nanoid()}`, unique: true },
  type: { type: String, required: true, enum: ['phone','email','url'] },
  value: { type: String, required: true },
  description: String,
  city: String,       // optional: Montreal, Sherbrooke, etc.
  evidence: [String], // links/base64 (store links in prod)
  status: { type: String, default: 'unverified', enum: ['unverified','verified','rejected'] },
  indicatorRef: { type: Schema.Types.ObjectId, ref: 'Indicator' }
}, { timestamps: true });

ReportSchema.index({ type: 1, value: 1, createdAt: -1 });

module.exports = model('Report', ReportSchema);
