/** Read historical JSON strings as well as current item-data objects. */
export function parseSubmittedItemData(data: unknown): Record<string, unknown> {
  if (typeof data === "string") {
    try { return parseSubmittedItemData(JSON.parse(data)); } catch { return {}; }
  }
  return data && typeof data === "object" && !Array.isArray(data)
    ? data as Record<string, unknown>
    : {};
}

export function getSubmittedItemDetails(data: unknown): { label: string; value: string }[] {
  return Object.entries(parseSubmittedItemData(data))
    .filter(([, value]) => value != null && !(typeof value === "string" && value.trim() === ""))
    .map(([label, value]) => ({
      label,
      value: typeof value === "object" ? JSON.stringify(value, null, 2) : String(value),
    }));
}
