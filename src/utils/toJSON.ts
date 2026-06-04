/**
 * Reusable Mongoose `toJSON` transform that normalizes documents for the API:
 *   - exposes `id` instead of `_id`
 *   - strips `_id` and the version key
 *
 * Mongoose 8 types the `ret` argument strictly, so we operate on a loose
 * record view to add/remove keys without fighting the document type.
 */
export function normalizeDocument(
  _doc: unknown,
  ret: Record<string, unknown>,
): Record<string, unknown> {
  ret.id = ret._id;
  delete ret._id;
  delete ret.__v;
  return ret;
}
