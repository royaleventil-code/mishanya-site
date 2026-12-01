export const orderAttributionFields = ["utm_source", "utm_campaign", "utm_content", "fbclid"] as const;
type OrderAttributionField = typeof orderAttributionFields[number];
export type OrderAttribution = Partial<Record<OrderAttributionField, string>>;

export function readOrderAttribution(read: (field: OrderAttributionField) => unknown): OrderAttribution | undefined {
  const attribution: OrderAttribution = {};
  for (const field of orderAttributionFields) {
    const raw = read(field);
    if (typeof raw !== "string") continue;
    const value = raw.trim();
    if (value && value.length <= 1024) attribution[field] = value;
  }
  return Object.keys(attribution).length ? attribution : undefined;
}
