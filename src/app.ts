import express from "express";
import Stripe from "stripe";

export type Donation = { sessionId: string; amount: number; currency: string };

export const store = {
  eventIds: new Set<string>(),
  donations: [] as Donation[],
};

export function handleWebhook(rawBody: string | Buffer, signature: string, secret: string) {
  const event = Stripe.webhooks.constructEvent(rawBody, signature, secret);
  if (store.eventIds.has(event.id)) return { status: 200, duplicate: true };
  store.eventIds.add(event.id);
  if (event.type === "checkout.session.completed") {
    const s = event.data.object as Stripe.Checkout.Session;
    store.donations.push({
      sessionId: s.id,
      amount: s.amount_total ?? 0,
      currency: s.currency ?? "usd",
    });
  }
  return { status: 200, duplicate: false };
}

export function createApp(stripe: Stripe, webhookSecret: string, baseUrl: string) {
  const app = express();

  app.post("/webhook", express.raw({ type: "application/json" }), (req, res) => {
    try {
      const result = handleWebhook(req.body, String(req.headers["stripe-signature"] ?? ""), webhookSecret);
      res.status(result.status).json({ received: true, duplicate: result.duplicate });
    } catch {
      res.status(400).send("Invalid signature");
    }
  });

  app.use(express.json());
  app.use(express.static("public"));

  app.post("/donate", async (req, res) => {
    const amount = Number(req.body.amount);
    if (!Number.isInteger(amount) || amount < 50) {
      res.status(400).json({ error: "amount must be an integer of at least 50 cents" });
      return;
    }
    const idempotencyKey = String(req.body.idempotencyKey ?? `donate-${amount}-${Date.now()}`);
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: { name: "Donation" },
              unit_amount: amount,
            },
            quantity: 1,
          },
        ],
        success_url: `${baseUrl}/?ok=1`,
        cancel_url: `${baseUrl}/?canceled=1`,
      },
      { idempotencyKey },
    );
    res.json({ url: session.url });
  });

  return app;
}
