# WA Manager

Next.js contact manager for consent-aware campaign drafts and WhatsApp chat links.

## Local setup

1. Create a new Neon test database and run `schema.sql` once.
2. Set `DATABASE_URL` in the server environment. Keep it out of browser code and Git.
3. Run `npm ci` and `npm run dev` from the repository root. Use a local HTTPS proxy or deploy to Vercel. The old static demo and Supabase schema are unused.

## Contacts and consent

A private HttpOnly cookie identifies a browser profile for one year. Clearing cookies loses access. Export before switching browsers.

Use fictional data or consenting test numbers only. Import CSV files with the header `name,phone,tags`. Quote fields containing commas. Imported contacts start without consent.

## Messaging limits

Use `{{name}}` in messages. Campaigns are drafts. Demo mode opens a prefilled WhatsApp chat. Only the visitor can send the message. History records link requests, not delivery. The retired send endpoint returns HTTP 410.

## Community

[Open an issue](https://github.com/TMBawantha/wa-manager/issues/new/choose) · [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Report a vulnerability privately](SECURITY.md)
