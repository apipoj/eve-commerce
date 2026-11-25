export function toIsoString(value: Date | string): string;
export function toIsoString(value: Date | string | null | undefined): string | null;
export function toIsoString(value: Date | string | null | undefined): string | null {
  if (value == null) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new TypeError("Invalid date.");
    }
    return value.toISOString();
  }
  if (typeof value === "string") return value;
  throw new TypeError("Expected a Date, ISO string, or null.");
}

function isPlainObject(value: object) {
  const proto = Object.getPrototypeOf(value);
  return proto === null || Object.getPrototypeOf(proto) === null;
}

// Matches eve's parseJsonValue rules: Dates, class instances, NaN, and Infinity are not serializable.
export function isPlainJson(value: unknown, seen = new WeakSet<object>()): boolean {
  if (value === null || typeof value === "boolean" || typeof value === "string") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every((item) => isPlainJson(item, seen));
  if (typeof value !== "object") return false;
  if (!isPlainObject(value) || seen.has(value)) return false;
  seen.add(value);
  return Object.values(value).every((item) => item === undefined || isPlainJson(item, seen));
}

export function assertPlainJson(value: unknown) {
  if (!isPlainJson(value)) {
    throw new TypeError("Expected a JSON-serializable value.");
  }
}
