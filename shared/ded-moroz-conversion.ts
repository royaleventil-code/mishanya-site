export const videoGreetingSubmissionEvent = "VideoGreetingFormSubmitSuccess";
export const videoGreetingLeadParams = { content_name: "Video greeting", value: 250, currency: "ILS" };

type Pixel = (...args: unknown[]) => void;

export function trackVideoGreetingSubmission(
  status: number,
  receipt: { order_id?: unknown; repeat_of?: unknown },
  pixel: Pixel | undefined,
  isLocal: boolean,
) {
  // A replay returns 200. The discounted second video is not a new enquiry.
  if (isLocal || status !== 201 || receipt.repeat_of ||
      typeof receipt.order_id !== "string" || !/^DM-\d{4}-\d{4,12}$/.test(receipt.order_id) || !pixel) return;
  try {
    // No IDs, names, contact details, photos or payment data are sent.
    pixel("trackCustom", videoGreetingSubmissionEvent);
    // Standard Lead lets Meta optimise ads for real orders; only the list price is sent.
    pixel("track", "Lead", videoGreetingLeadParams);
  } catch { /* A blocked pixel cannot interfere with the order receipt. */ }
}
