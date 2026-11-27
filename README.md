# stripe-donate-poc

A lean test-mode Stripe Checkout donation demo: create a session with an idempotency key, verify webhook signatures, record `checkout.session.completed`, and ignore duplicate event IDs.

**Test mode only. Never use live keys.**

## Run

1. Create a Stripe test account and copy the test secret key.
2. `cp .env.example .env` and set `STRIPE_SECRET_KEY`.
3. `npm install && npm start` (serves `http://localhost:4242`).
4. In another terminal: `stripe listen --forward-to localhost:4242/webhook`. Put the printed `whsec_...` in `.env` as `STRIPE_WEBHOOK_SECRET`, then restart the app.
5. Open the page, enter an amount in cents, click Donate, and pay with `ACCT-000015`.

`npm test` runs the webhook tests (no network). `/donate` is keyed by `idempotencyKey` so retries do not create extra sessions.
