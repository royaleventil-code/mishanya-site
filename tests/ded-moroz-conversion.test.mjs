import assert from "node:assert/strict";
import test from "node:test";
import { trackVideoGreetingSubmission, videoGreetingLeadParams, videoGreetingSubmissionEvent } from "../shared/ded-moroz-conversion.ts";

test("only a newly accepted first public order is tracked, without any form data", () => {
  const calls = [];
  const pixel = (...args) => calls.push(args);
  const first = { order_id: "DM-2026-0001" };
  trackVideoGreetingSubmission(201, first, pixel, false);
  trackVideoGreetingSubmission(200, first, pixel, false);
  trackVideoGreetingSubmission(400, first, pixel, false);
  trackVideoGreetingSubmission(201, first, pixel, true);
  trackVideoGreetingSubmission(201, { order_id: "DM-2026-0002", repeat_of: first.order_id }, pixel, false);
  trackVideoGreetingSubmission(201, { order_id: "invalid" }, pixel, false);
  trackVideoGreetingSubmission(201, {}, pixel, false);
  assert.deepEqual(calls, [
    ["trackCustom", videoGreetingSubmissionEvent],
    ["track", "Lead", videoGreetingLeadParams],
  ]);
  assert.deepEqual(videoGreetingLeadParams, { content_name: "Video greeting", value: 250, currency: "ILS" });
});

test("a blocked pixel never breaks the order receipt", () => {
  const first = { order_id: "DM-2026-0001" };
  assert.doesNotThrow(() => trackVideoGreetingSubmission(201, first, undefined, false));
  assert.doesNotThrow(() => trackVideoGreetingSubmission(201, first, () => { throw new Error("Blocked"); }, false));
});
