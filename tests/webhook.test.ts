import { beforeEach, expect, it } from "vitest";
import Stripe from "stripe";
import { handleWebhook, store } from "../src/app.ts";

const secret = "whsec_test_secret";

function payload(id: string) {
  return JSON.stringify({
    id,
    object: "event",
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_1",
        object: "checkout.session",
        amount_total: 2000,
        currency: "usd",
        payment_status: "paid",
      },
    },
  });
}

beforeEach(() => {
  store.eventIds.clear();
  store.donations.length = 0;
});

it("verifies the signature and records a donation", () => {
  const body = payload("evt_1");
  const sig = Stripe.webhooks.generateTestHeaderString({ payload: body, secret });
  const result = handleWebhook(body, sig, secret);
  expect(result).toEqual({ status: 200, duplicate: false });
  expect(store.donations).toEqual([{ sessionId: "cs_test_1", amount: 2000, currency: "usd" }]);
});

it("ignores a duplicate event id", () => {
  const body = payload("evt_dup");
  const sig = Stripe.webhooks.generateTestHeaderString({ payload: body, secret });
  handleWebhook(body, sig, secret);
  const result = handleWebhook(body, sig, secret);
  expect(result.duplicate).toBe(true);
  expect(store.donations).toHaveLength(1);
});

it("rejects a bad signature", () => {
  expect(() => handleWebhook(payload("evt_bad"), "t=1,v1=deadbeef", secret)).toThrow();
  expect(store.donations).toHaveLength(0);
});
