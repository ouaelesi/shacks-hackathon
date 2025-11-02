/**
 * Very simple heuristic for demo:
 * - Start base 0.3 if there is at least one user report.
 * - +0.2 if repeated reports in last 7 days
 * - +0.3 if there is a reputable external source (e.g., "scamsearch")
 * Cap to [0,1]
 */
function computeConfidence({ reportCount = 1, hasExternal = false }) {
  let score = reportCount*0.2 ;
  if (hasExternal) score += 0.3;
  return Math.max(0, Math.min(1, score));
}

module.exports = { computeConfidence };
