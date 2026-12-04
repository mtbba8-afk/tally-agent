# Tally

**An invoicing and payment agent for small service shops that never acts without a person in the loop.**

Live demo: **https://tally.rapid-hill-9d68.workers.dev** (sample shops and customers are fictional, no account required)

The previous Vercel URL, https://tally-tounkara.vercel.app, returns HTTP 402. Vercel sends `x-vercel-error: DEPLOYMENT_DISABLED` for every deployment on the Tounkara Group Hobby team, including this project and the team's other apps. Unpausing the project does not turn it back on, and a new project on that same team would be blocked the same way. The public demo above runs on the Cloudflare Workers free plan instead. PayPal stays in mock mode unless sandbox keys are set, and each browser gets its own seeded ledger.

Most small HVAC, plumbing and electrical shops do their invoicing at night, after the job. Invoices go out late, reminders get forgotten, and money sits unpaid. Tally takes that work off the owner's plate, but it is built so the owner stays in charge: it drafts, it explains, and it only moves money-related steps forward under rules the owner can read.

## What it does

1. **Draft.** A tech marks a job done with a plain note, like `Replaced capacitor, 2 hrs, unit 3B`. Tally turns the note into line items using the shop's own price book.
2. **Approve.** A person reviews the draft. Approval is required when the total is over the shop's threshold (default $200) or when any line did not match the price book. Unmatched lines stay at $0 until a person prices them. The AI never invents a price.
3. **Send.** Tally creates a PayPal invoice (or a PayPal order link if no payer link comes back).
4. **Remind.** Polite reminders go out on day 3, day 7 and day 14. No skipping ahead. Day 7 and day 14 mention PayPal Pay Later. Paid, void and disputed invoices are skipped.
5. **Reconcile.** PayPal webhooks mark invoices paid, partially paid, viewed or disputed. Duplicate events are ignored.
6. **Ask the books.** Plain questions like "who owes me?" or "what was paid this month?" are answered from the ledger.

## Human-in-the-loop design

Trust is the product. The rules are enforced in code and covered by tests:

- **Draft before send.** Nothing goes to a customer until the draft passes the approval rule above.
- **Prices come from the price book, not the model.** The model helps parse notes and answer questions. It does not set amounts.
- **Sent amounts are locked.** Once an invoice is sent, its amounts cannot change (`assertSentAmountsUnchanged`). Void is only possible before send.
- **Everything is logged.** Every action Tally takes lands in an activity log the owner can read.
- **Sandbox by default.** The PayPal Agent Toolkit is forced onto the sandbox API. Keys stay on the server and never use a `NEXT_PUBLIC_` prefix.
- **Works with no keys.** With no credentials, Tally runs on a mock gateway and price-book drafting, so anyone can try it safely.

## Reminder schedule

| Day after send | Action |
| --- | --- |
| 3 | Friendly reminder |
| 7 | Reminder, mentions Pay Later |
| 14 | Final reminder, mentions Pay Later |

A daily Vercel Cron (`0 14 * * *` UTC) calls `/api/cron/reminders`, protected by `CRON_SECRET`.

## PayPal flow

- **Invoicing v2** creates and sends the invoice.
- **Orders v2** is the fallback when send does not return a payer link. The order `custom_id` is the invoice number so the capture webhook can match it.
- **Webhooks** at `/api/webhooks/paypal`: `INVOICING.INVOICE.PAID`, `INVOICING.INVOICE.UPDATED`, `PAYMENT.CAPTURE.COMPLETED`, `CUSTOMER.DISPUTE.CREATED`.
- Without a webhook, **Check PayPal for payment** polls the invoice and reconciles it.

## Run it

```bash
npm install
cp .env.example apps/tally/.env.local   # optional; blank values use safe fallbacks
npm test
npm run dev
```

Open http://127.0.0.1:3847.

No PayPal, AI, or database keys are required. Blank values use the mock PayPal gateway, the price book, and a local JSON ledger. To try the judge path:

1. Open the desk and choose Northline Mechanical. Sample customers and invoices are already there.
2. Log a finished job, for example `Replaced capacitor, 2 hrs, unit 3B`.
3. Review the draft. Totals over $200 wait for approval. Approve and send.
4. Open the payment link. In mock mode, "Pay the balance" records the payment on the ledger.
5. On the invoice, move the demo clock to day 3, 7, or 14 and send the reminder that is due. Day 7 and day 14 mention PayPal Pay Later.

Reset demo data puts the sample shops back. On the public demo, that reset applies only to your browser.

To persist data in Postgres, apply `supabase/migrations/20261030230000_tally_ledger.sql` in Supabase, then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (server only). Without them, Tally uses a local JSON file. The public demo uses Cloudflare D1 instead of that file, because a Worker has no durable disk. Row level security is on and there is no browser policy.

See `.env.example` for every variable and its fallback.

The Cloudflare build is separate from `npm run dev`:

```bash
npm run build:vinext --workspace @tounkara/tally
npm run deploy:vinext --workspace @tounkara/tally
```

Deploy needs a Cloudflare API token in the environment. Do not commit it. The Worker name is `tally`.

## Tests

```bash
npm test
```

42 tests across 4 modules, all passing:

| Module | What it covers |
| --- | --- |
| `skills/invoice_drafting` | Notes to drafts, price-book matching, approval rule, empty notes, locked sent amounts |
| `skills/payment_links` | PayPal invoice and order bodies, sandbox client, mock gateway, full pay loop |
| `skills/payment_followups` | Day 3, 7, 14 schedule, no skipping, Pay Later copy, skipped statuses |
| `skills/reconciliation` | Paid, partial, viewed, dispute, duplicate event ids |

## Layout

```
apps/tally          Next.js desk, pay page, webhook, cron, chat
skills/             Reusable modules, each with tests
supabase/migrations Ledger schema
```

## Built with

Next.js, the Vercel AI SDK, PayPal Agent Toolkit (sandbox), and Supabase. The public demo runs on Cloudflare Workers and D1, with the mock PayPal gateway. I built Tally with AI coding agents working under my direction and review.

## License

MIT. See `LICENSE`.
