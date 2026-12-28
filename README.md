# WA Manager

Run npm ci and npm run dev. Deploy on Vercel with the Next.js preset.
The default workspace starts empty. Records stay in this browser, separate from legacy demo storage. Export JSON from Settings before switching storage modes. No automatic migration.

## Supabase
Run supabase/schema.sql once in a new Supabase project. Enable email magic links and allow the production origin in Auth redirect URLs. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (publishable client key only) together in Vercel and redeploy. Each account owns one private workspace, with revision checks on writes. Never use a service role key.

## WhatsApp
Set WA_TOKEN, WA_PHONE_ID and a private API_PASSWORD of at least 16 characters on the server. Optionally override WA_VERSION (default v23.0). Redeploy. Only share the password with trusted operators. Use consenting recipients inside a valid service window. Campaigns send sequentially while the page stays open and stop on first error. Check Meta before retrying. Acceptance is not delivery. Saved snippets are not registered WhatsApp templates.
