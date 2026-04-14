/**
 * Genera un slug URL-safe a partir de un nombre legible.
 * @param emptyFallback valor si el texto no produce caracteres slugificables
 */
export function slugify(value: string, emptyFallback = "store"): string {
  const base = value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/gu, "");
  return base.length > 0 ? base : emptyFallback;
}
