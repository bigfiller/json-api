# WhatsApp Leads Automation

Captures leads (inbound WhatsApp messages) on your WhatsApp Business number and
forwards a notification automatically. Two modes are supported — pick one.

| | `cloud-api` (default) | `web-client` |
|---|---|---|
| Uses | Meta's official WhatsApp Cloud API | Unofficial browser automation (whatsapp-web.js) |
| Can post into a real **group**? | ❌ Not supported by WhatsApp's official API | ✅ Yes |
| Forwards to | One or more individual phone numbers | A WhatsApp group by name |
| Risk | None — fully within WhatsApp's terms | ⚠️ Violates WhatsApp's Terms of Service; your number can be banned |
| Recommended for | Production / business-critical numbers | Personal experimentation only |

**If you specifically need messages posted into a WhatsApp group, only
`web-client` can do that** — WhatsApp's official Business Platform API has no
group-messaging capability at all. Understand the ban risk before using it
with a number you depend on.

## Setup

```bash
npm install
cp .env.example .env
```

### Mode 1: `cloud-api` (recommended)

1. Create an app at https://developers.facebook.com and add the **WhatsApp**
   product.
2. From the app's WhatsApp → API Setup page, copy the temporary access token
   and the Phone Number ID into `.env` as `WHATSAPP_TOKEN` and
   `PHONE_NUMBER_ID`. For production, generate a permanent token instead.
3. Pick any string for `VERIFY_TOKEN` (e.g. a random UUID) — you'll enter the
   same value in the Meta dashboard in step 5.
4. Set `FORWARD_NUMBERS` to the E.164 number(s) (no `+`, no spaces) that
   should receive lead notifications, comma-separated.
5. Run the server: `npm run start:cloud-api`. Expose it publicly (e.g.
   `ngrok http 3000` while testing) and in the Meta dashboard's Webhooks
   config, set the callback URL to `https://<your-host>/webhook` and the
   verify token to match `VERIFY_TOKEN`. Subscribe to the `messages` field.
6. Message your WhatsApp Business number from a test phone — you should see
   a lead logged in the console, appended to `data/leads.jsonl`, and a
   forwarded notification sent to each number in `FORWARD_NUMBERS`.

Set `APP_SECRET` (from the app's Basic Settings) to enable webhook signature
verification, which is recommended for anything public-facing.

### Mode 2: `web-client` (experimental, group posting)

1. Set `MODE=web-client` and `GROUP_NAME` (exact name of the target group,
   which the WhatsApp account you're about to link must already be a member
   of) in `.env`.
2. Run `npm run start:web-client`.
3. Scan the printed QR code from your phone: WhatsApp → Linked Devices →
   Link a Device. Use a number you're comfortable putting at risk — repeated
   or bulk automated messaging is what typically triggers a ban.
4. Any direct (non-group) message sent to that number is treated as a lead:
   it's logged to `data/leads.jsonl` and forwarded into the group named by
   `GROUP_NAME`.

## Lead storage

Every captured lead is appended as one JSON object per line to the file at
`LEADS_FILE` (default `./data/leads.jsonl`), regardless of mode:

```json
{"name":"Jane Doe","phone":"15551234567","message":"Is this available?","source":"whatsapp-cloud-api","capturedAt":"2026-07-09T12:00:00.000Z"}
```

## Tests

```bash
npm test
```

Covers lead-message formatting and Cloud API webhook payload parsing (pure
logic only — no live WhatsApp connection required).
