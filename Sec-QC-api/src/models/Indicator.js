const { Schema, model } = require('mongoose');

/**
 * Indicator: normalized identifier we may blacklist or warn about
 * type: 'phone' | 'email' | 'url' | 'domain' | 'ip'
 */
const IndicatorSchema = new Schema({
  type: { type: String, required: true, enum: ['phone','email','url','domain','ip'] },
  value: { type: String, required: true, index: true }, // canonicalized (lowercase, trimmed)
  status: { type: String, default: 'unverified', enum: ['unverified','verified','whitelisted'] },
  confidence: { type: Number, default: 0 }, // 0..1
  tags: [{ type: String }],
  sources: [{
    name: String,
    externalId: String,
    confidence: Number
  }],
  firstSeen: { type: Date, default: Date.now },
  lastSeen: { type: Date, default: Date.now },
  evidence: [{ type: String }], // URLs to screenshots/files
  notes: String,
  audit: [{
    at: { type: Date, default: Date.now },
    by: String,
    action: String,
    details: Schema.Types.Mixed
  }]
}, { timestamps: true });

IndicatorSchema.index({ type: 1, value: 1 }, { unique: true });

module.exports = model('Indicator', IndicatorSchema);
