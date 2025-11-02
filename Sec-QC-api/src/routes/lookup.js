const express = require('express');
const router = express.Router();
const { z } = require('zod');
const Indicator = require('../models/Indicator');
const validate = require('../middleware/validate');

/**
 * @openapi
 * /v1/lookup:
 *   get:
 *     summary: Lookup an indicator (phone/email/url...)
 *     tags: [Lookup]
 *     parameters:
 *       - in: query
 *         name: type
 *         required: true
 *         schema: { type: string, enum: [phone, email, url, domain, ip] }
 *       - in: query
 *         name: value
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Indicator status
 */
const schema = z.object({
  query: z.object({
    type: z.enum(['phone','email','url','domain','ip']),
    value: z.string().min(1)
  }),
  params: z.object({}).optional(),
  body: z.object({}).optional()
});

router.get('/', validate(schema), async (req, res, next) => {
  try {
    const { type, value } = req.validated.query;
    const canonical = value.trim().toLowerCase();
    const doc = await Indicator.findOne({ type, value: canonical }).lean();
    if (!doc) {
      return res.json({
        type, value: canonical, malicious: false, confidence: 0, status: 'not_found'
      });
    }
    res.json({
      type: doc.type,
      value: doc.value,
      malicious: doc.status !== 'whitelisted' && doc.confidence >= 0.7,
      confidence: doc.confidence,
      status: doc.status,
      tags: doc.tags,
      sources: doc.sources,
      first_seen: doc.firstSeen,
      last_seen: doc.lastSeen,
      advice: doc.confidence >= 0.7 ? 'Avoid / block. If you already sent money, contact your bank.' :
              doc.confidence >= 0.4 ? 'Be cautious. Do not send money or personal info.' :
              'Likely safe, but stay vigilant.'
    });
  } catch (e) { next(e); }
});

module.exports = router;
