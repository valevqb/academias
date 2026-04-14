export function stripUndefined<T extends Record<string, unknown>>(
  obj: T | undefined,
): Record<string, unknown> | undefined {
  if (obj == null) {
    return undefined;
  }
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(obj) as (keyof T)[]) {
    const v = obj[key];
    if (v !== undefined) {
      out[key as string] = v;
    }
  }
  return out;
}
