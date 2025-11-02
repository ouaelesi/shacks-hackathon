// routes/blacklist.js
const express = require("express");
const router = express.Router();
const { z } = require("zod");
const Indicator = require("../models/Indicator");
const validate = require("../middleware/validate");

// ---- Query validation -------------------------------------------------
const querySchema = z.object({
  type: z.enum(["phone", "email", "url", "domain", "ip"]).optional().or(z.literal("")),
  q: z.string().trim().max(256).optional(),
  malicious: z.enum(["true", "false"]).optional(),
  status: z.enum(["verified", "unverified", "whitelisted", "not_found"]).optional().or(z.literal("")),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), // YYYY-MM-DD
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sort: z
    .enum(["-last_seen", "last_seen", "-confidence", "confidence", "-reportsCount", "reportsCount"])
    .default("-last_seen")
    .optional(),
  page: z.coerce.number().int().min(1).default(1).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(20).optional(),
  format: z.enum(["csv"]).optional(), // if present equals "csv"
});

const schema = z.object({ query: querySchema, params: z.object({}).optional(), body: z.object({}).optional() });

// ---- Helpers ----------------------------------------------------------
function buildFilter(qs) {
  const filter = {};
  if (qs.type) filter.type = qs.type;

  // text query on value + tags
  if (qs.q) {
    const rx = new RegExp(qs.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ value: rx }, { tags: rx }];
  }

  if (qs.status) filter.status = qs.status;

  // malicious flag derived from confidence and status
  // malicious=true → status != 'whitelisted' AND confidence >= 0.7
  // malicious=false → status == 'whitelisted' OR confidence < 0.7
  if (qs.malicious === "true") {
    filter.$and = [
      { $or: [{ status: { $ne: "whitelisted" } }, { status: { $exists: false } }] },
      { confidence: { $gte: 0.7 } },
    ];
  } else if (qs.malicious === "false") {
    filter.$or = [
      ...(filter.$or || []),
      { status: "whitelisted" },
      { confidence: { $lt: 0.7 } },
    ];
  }

  // date range on lastSeen
  if (qs.from || qs.to) {
    filter.lastSeen = {};
    if (qs.from) filter.lastSeen.$gte = new Date(qs.from + "T00:00:00.000Z");
    if (qs.to) filter.lastSeen.$lte = new Date(qs.to + "T23:59:59.999Z");
  }

  return filter;
}

function sortToMongo(sort) {
  switch (sort) {
    case "-last_seen":
      return { lastSeen: -1 };
    case "last_seen":
      return { lastSeen: 1 };
    case "-confidence":
      return { confidence: -1 };
    case "confidence":
      return { confidence: 1 };
    case "-reportsCount":
      return { reportsCount: -1 };
    case "reportsCount":
      return { reportsCount: 1 };
    default:
      return { lastSeen: -1 };
  }
}

function indicatorsToCsv(items) {
  const header = [
    "id",
    "type",
    "value",
    "malicious",
    "confidence",
    "status",
    "tags",
    "reportsCount",
    "first_seen",
    "last_seen",
  ].join(",");
  const rows = items.map((it) =>
    [
      it._id || it.id || "",
      it.type,
      `"${String(it.value).replace(/"/g, '""')}"`,
      String(it.status !== "whitelisted" && (it.confidence ?? 0) >= 0.7),
      (it.confidence ?? 0).toFixed(2),
      it.status || "",
      `"${(it.tags || []).join("|").replace(/"/g, '""')}"`,
      it.reportsCount ?? 0,
      it.firstSeen ? new Date(it.firstSeen).toISOString() : "",
      it.lastSeen ? new Date(it.lastSeen).toISOString() : "",
    ].join(","),
  );
  return [header, ...rows].join("\n");
}

/**
 * @openapi
 * /v1/blacklist:
 *   get:
 *     summary: List blacklisted indicators with filters/pagination
 *     tags: [Blacklist]
 *     parameters:
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [phone, email, url, domain, ip] }
 *       - in: query
 *         name: q
 *         schema: { type: string, description: "Search by value or tag" }
 *       - in: query
 *         name: malicious
 *         schema: { type: string, enum: [true, false] }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [verified, unverified, whitelisted, not_found] }
 *       - in: query
 *         name: from
 *         schema: { type: string, example: "2025-10-01" }
 *       - in: query
 *         name: to
 *         schema: { type: string, example: "2025-10-31" }
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [-last_seen, last_seen, -confidence, confidence, -reportsCount, reportsCount]
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 200, default: 20 }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [csv] }
 *     responses:
 *       200:
 *         description: Paginated list (JSON) or CSV stream
 */
router.get("/", validate(schema), async (req, res, next) => {
  try {
    const qs = req.validated.query;
    const filter = buildFilter(qs);
    const sort = sortToMongo(qs.sort);
    const page = qs.page ?? 1;
    const limit = qs.limit ?? 20;
    const skip = (page - 1) * limit;

    // Build the aggregation pipeline:
    // - match filters
    // - compute reportsCount from sources length
    // - sort (can include reportsCount)
    // - paginate
    // - project final fields
    const pipeline = [
      { $match: filter },
      {
        $addFields: {
          reportsCount: { $size: { $ifNull: ["$sources", []] } },
        },
      },
      { $sort: sort || { lastSeen: -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $project: {
          type: 1,
          value: 1,
          confidence: 1,
          status: 1,
          tags: 1,
          // keep sources out of the final payload; we only needed it to compute reportsCount
          reportsCount: 1,
          firstSeen: 1,
          lastSeen: 1,
        },
      },
    ];

    const [items, total] = await Promise.all([
      Indicator.aggregate(pipeline).exec(),
      Indicator.countDocuments(filter),
    ]);

    // CSV export (uses computed reportsCount)
    if (qs.format === "csv") {
      const csv = indicatorsToCsv(items);
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", "attachment; filename=blacklist.csv");
      return res.status(200).send(csv);
    }

    // JSON response (uses computed reportsCount)
    res.json({
      items: items.map((it) => ({
        id: String(it._id),
        type: it.type,
        value: it.value,
        malicious: it.status !== "whitelisted" && (it.confidence ?? 0) >= 0.7,
        confidence: it.confidence ?? 0,
        status: it.status,
        tags: it.tags ?? [],
        reportsCount: it.reportsCount ?? 0, // <- computed above
        first_seen: it.firstSeen,
        last_seen: it.lastSeen,
      })),
      total,
      page,
      limit,
    });
  } catch (err) {
    next(err);
  }
});


module.exports = router;
