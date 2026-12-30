# Execution: public site, face swap and logo

Plan: [public site](../plans/2026-12-30-public-site.md)

- [x] 1. Logo in the header, browser tab, phone icon, link preview and README
- [x] 2. Photo face swap on a working model, with fallbacks
- [x] 3. `OMNIX_PUBLIC`: visitor or owner, allowlist, separate files
- [x] 4. Visitor history in the browser
- [x] 5. Video tools in the browser
- [x] 6. AI jobs that finish on Vercel
- [x] 7. Daily AI budget (SQLite and Neon)
- [x] 8. Daily clean-up of visitor files
- [x] 9. Owner's "check my AI services" button
- [x] 10. Tests, browser checks, docs, deploy, live check

## How it was checked

- 147 unit and engine tests, the type check and lint all pass.
- A public-mode build was used as a visitor in Chrome: trim, convert, join, subtitles, audio, moving text and the timeline editor all made correct files, and none of them sent anything to the server.
- A visitor made and downloaded a PDF. Paid AI, other people's files, the Ledger and the clean-up route were all refused, also with a forged owner header.
- With a 10 cent budget, the swap that would go over it was refused before any provider was called.
- The password-only build still sends everyone to sign in, and slows down guessing.
- The guided tour was run on desktop and phone sizes.
- **On the live site:** every free PDF tool, a 4.7 MB upload through Blob, every video tool, the timeline editor's export, the closed areas, the icons and the phone layout.

### Found only on the live site, and fixed

- PDF to pictures, pictures to PDF and OCR failed: Next.js 16.2 leaves sharp's library out of the Vercel build. `next.config.ts` now adds it. Next.js 16.3 is reported to fix this, so the lines can go after that upgrade.
- OCR then waited forever: the text reader's worker could not find its own small packages. They are added in the same place.
- Visitors saw the raw technical error. They now get one plain sentence, and the detail stays in the server log.
- Clips with an odd width or height, common in screen recordings, were refused by trim, convert and subtitles. They now lose one pixel instead.

**Not checked yet:** a real paid call to any AI service (the keys exist only on Vercel), the Neon database (not connected), Safari and Firefox, and a real camera.
