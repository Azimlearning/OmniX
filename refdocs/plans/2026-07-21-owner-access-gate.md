# Plan — owner-only hosted access

## Objective

Make the deployed personal OmniX site reachable from any device without making paid AI routes or
private history publicly usable.

## Chosen implementation

- Use Next.js 16 `proxy.ts` to require a signed owner-session cookie on all pages and API routes.
- Keep local development open unless `OMNIX_OWNER_PASSWORD` is set.
- Fail closed on Vercel when the secret is missing; configure the secret only in Vercel Production.
- Use a simple branded sign-in page and a password held as a Vercel sensitive environment variable.

## Follow-up

Replace this light single-owner gate with GitHub OAuth only if multiple trusted people need access.
