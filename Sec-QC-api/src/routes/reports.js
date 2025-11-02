const express = require('express');
const router = express.Router();
const { z } = require('zod');
const Indicator = require('../models/Indicator');
const Report = require('../models/Report');
const validate = require('../middleware/validate');
const { computeConfidence } = require('../utils/scoring');

/**
 * @openapi
 * /v1/report:
 *   post:
 *     summary: Submit a scam report (victim/community)
 *     tags: [Reports]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [type, value]
 *             properties:
 *               type: { type: string, enum: [phone, email, url] }
 *               value: { type: string }
 *               description: { type: string }
 *               city: { type: string }
 *               evidence: { type: array, items: { type: string } }
 *     responses:
 *       201:
 *         description: Created
 */
const createSchema = z.object({
  body: z.object({
    type: z.enum(['phone','email','url']),
    value: z.string().min(1),
    description: z.string().optional(),
    city: z.string().optional(),
    evidence: z.array(z.string()).optional()
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional()
});

router.post('/', validate(createSchema), async (req, res, next) => {
  try {
    const { type, value, description, city, evidence = [] } = req.validated.body;
    const canonical = value.trim().toLowerCase();

    // Upsert indicator
    const existing = await Indicator.findOne({ type, value: canonical });
    let indicator;
    if (!existing) {
      indicator = await Indicator.create({
        type, value: canonical, status: 'unverified', confidence: 0.3,
        tags: [], sources: [{ name: 'user_report', confidence: 0.9 }]
      });
    } else {
      indicator = existing;
      indicator.lastSeen = new Date();
      indicator.sources = indicator.sources || [];
      indicator.sources.push({ name: 'user_report', confidence: 0.9 });
      // Recompute confidence crudely
      const reportCount = await Report.countDocuments({ type, value: canonical });
      indicator.confidence = Math.max(indicator.confidence, computeConfidence({ reportCount, hasExternal: false }));
      await indicator.save();
    }

    // Create report
    const report = await Report.create({
      type, value: canonical, description, city, evidence, indicatorRef: indicator._id
    });

    res.status(201).json({
      id: report.reportId,
      status: report.status,
      indicator: { id: indicator._id, type: indicator.type, value: indicator.value, confidence: indicator.confidence }
    });
  } catch (e) { 
    console.log(e)
    next(e); }
});

/**
 * @openapi
 * /v1/reports/{reportId}:
 *   get:
 *     summary: Get report status by ID
 *     tags: [Reports]
 *     parameters:
 *       - in: path
 *         name: reportId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: OK }
 *       404: { description: Not found }
 */
router.get('/:reportId', async (req, res, next) => {
  try {
    const { reportId } = req.params;
    const report = await Report.findOne({ reportId }).populate('indicatorRef').lean();
    if (!report) return res.status(404).json({ error: 'Not found' });
    res.json({
      reportId: report.reportId,
      status: report.status,
      createdAt: report.createdAt,
      indicator: report.indicatorRef ? {
        type: report.indicatorRef.type,
        value: report.indicatorRef.value,
        status: report.indicatorRef.status,
        confidence: report.indicatorRef.confidence
      } : null
    });
  } catch (e) { next(e); }
});

module.exports = router;
