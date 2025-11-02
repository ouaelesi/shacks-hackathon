const { ZodError } = require('zod');

const validate =
  (schema) =>
  (req, res, next) => {
    try {
      const data = schema.parse({
        body: req.body,
        query: req.query,
        params: req.params
      });
      req.validated = data;
      next();
    } catch (e) {
      if (e instanceof ZodError) {
        return res.status(400).json({ error: 'Validation failed', issues: e.issues });
      }
      next(e);
    }
  };

module.exports = validate;
