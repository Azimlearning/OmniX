# Plan: a public OmniX that anyone can use

**Date:** 2026-12-30 · **Asked for by:** the owner ("i want a public fully usable website") · **Decision:** ADR-038

## Goal

Anyone can open the site and use the tools without an account. The owner can still sign in and keeps their own files, history and AI services.

This replaces "single user" (ADR-001, PRD) for the hosted site only. A copy run on your own computer works as before.

## Who can do what

| | Visitor | Owner (signed in) |
|---|---|---|
| PDF tools | Yes, 25 MB a file | Yes, 50 MB a file |
| Trim, convert, extract audio, join, subtitles, MotionForge, timeline editor | Yes, in the browser | Yes, in the browser |
| Layer canvas, live face filters | Yes, in the browser | Yes |
| AI tools | Only inside a daily budget the owner sets | Yes |
| Video face swap | No | Local install only |
| History | Kept in their own browser | The Ledger |

## Design

1. **One switch.** `OMNIX_PUBLIC=1` opens the site. It replaces `OMNIX_DEMO`. The proxy decides who is calling and marks visitor requests with a header that callers cannot set themselves.
2. **Visitors get an allowlist.** Anything not listed is refused, including routes added later.
3. **Files stay apart.** Visitor files are stored under `visitor/`. A visitor can only fetch keys that start with it, and keys contain a random job number. A daily task deletes visitor files older than 24 hours.
4. **Video runs in the browser** on a hosted site, with Mediabunny (already a dependency) and WebCodecs. Vercel has no FFmpeg and refuses uploads over 4.5 MB, and the visitor's video never leaves their computer.
5. **AI jobs finish inside the request** on a hosted site, because background work stops there once the answer is sent.
6. **A hard daily AI budget.** `OMNIX_VISITOR_AI_DAILY_USD` defaults to 0, which means closed. Each run reserves its highest likely price in the database before any provider is called, so the total cannot pass the limit. On Vercel this needs Neon, because memory and SQLite do not last there.
7. **Safety for visitors.** Face swaps always carry the AI label, permission is always asked, and provider safety filters stay on.

## Not in this step

Accounts, payments, visitors' own API keys, and video face swap on the hosted site (its label needs FFmpeg).

## Risks

- **Storage and traffic limits.** The free Blob plan is small. The 24-hour clean-up and size limits keep use low. If a limit is reached, large files stop working until it resets.
- **Abuse.** Limits per caller are kept in memory, so each server counts for itself. The AI budget is exact because it is in the database.
- **Browsers.** The video tools need WebCodecs: current Chrome, Edge, Safari and Firefox. Older browsers get a clear message.
