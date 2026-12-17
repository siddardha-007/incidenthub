/**
 * Usage: validate({ params: schema, query: schema, body: schema })
 * Zod throws on bad input, and the central error handler turns it into a 400.
 * Express 5 makes req.query read-only, so validated query values go to req.validatedQuery.
 */
export const validate = (schemas) => (req, res, next) => {
  if (schemas.params) schemas.params.parse(req.params);
  if (schemas.query) req.validatedQuery = schemas.query.parse(req.query);
  if (schemas.body) req.body = schemas.body.parse(req.body ?? {});
  next();
};