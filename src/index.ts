import Stripe from "stripe";
import { createApp } from "./app.ts";

const key = process.env.STRIPE_SECRET_KEY;
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
if (!key || !webhookSecret) {
  console.error("Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET (test mode only).");
  process.exit(1);
}

const port = Number(process.env.PORT ?? 4242);
const baseUrl = process.env.BASE_URL ?? `http://localhost:${port}`;
const app = createApp(new Stripe(key), webhookSecret, baseUrl);
app.listen(port, () => console.log(`http://localhost:${port}`));
