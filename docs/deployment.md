# Deployment and release checklist

## Supported production setup

Web Chat and the storefront use the first-party THB catalog, PostgreSQL, and
signed demo payment links. The inherited Vercel Connect (Linq) channel and optional
Agentcard integration remain for the existing setup UI/API paths. Catalog shopper
instructions prohibit Agentcard checkout. Watch polling, browser research, and
public web search/fetch registrations have been removed; no watch cron is needed.
See [the tool audit](trim-tools.md) for retained integrations.

- Expose [Vercel system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables)
  so the app can discover its deployment hosts. Better Auth trusts only the
  exact deployment hosts and the host in `BETTER_AUTH_URL`, if configured.
  Set `BETTER_AUTH_URL` to the canonical HTTPS origin for a custom domain.
- Connect a dedicated Linq line through Vercel Connect. Use `/eve/v1/linq` for
  its trigger. Only verified shoppers can start an agent conversation, and
  only in a direct chat. Linq sandbox lines may require the shopper to text
  first; the sign-in page explains this when it happens.
- Keep Agentcard credentials and the purchase webhook signing secret in Vercel
  environment variables. Start with sandbox credentials. Configure the
  purchase update URL as `https://<host>/agentcard/webhooks`.
- Use separate preview resources: database, private Blob, Linq line or disabled
  connector, and sandbox Agentcard credentials. Never point a preview at the
  production database or Blob store. See [Database setup](../migrations/README.md)
  for migration timing.

`pnpm build` builds both eve and Next.js for a standalone production smoke
test. Set explicit `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, and database URLs
outside Vercel, run `pnpm db:migrate`, then `pnpm build` and
`pnpm start --hostname 127.0.0.1`.
This does not replace Vercel Connect for the template’s production iMessage
flow. Use `EVEY_LOCAL_PHONE_AUTH=1 pnpm dev` only for loopback development.

## Before sharing

1. Confirm the published repo is accessible to the intended audience. If sharing
   a new public copy or fork, update `repository-url` and `envLink` in the README’s
   Deploy button and the GitHub link in the sidebar. The button cannot grant access
   to an internal repository.
2. Deploy from a clean clone. Confirm migrations succeed, sign-in sends an OTP,
   and the agent answers a direct message. Test iMessage with two different
   verified numbers and check that neither can see the other’s details or chat
   history. Try the first-text flow if the line is in sandbox mode.
3. Test first-party cart/order creation and the demo payment page with two
   shoppers, verifying isolation and that only the page button marks payment.
   If maintaining the deferred Agentcard integration separately, verify its signed
   webhook updates reach only the originating shopper. Retained private image
   records must remain accessible only to their owner.
4. Set provider usage limits and alerting before inviting shoppers. Explain how
   saved details can be shared with the model for requested tasks and set a policy
   for data retention, account recovery, phone-number recycling, and removal.
