export function normalizeSearchQuery(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export function escapeIlikePattern(value: string) {
  return value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
}

export function ilikeContainsPattern(query: string) {
  const normalized = normalizeSearchQuery(query);
  if (!normalized) return undefined;
  return `%${escapeIlikePattern(normalized)}%`;
}
