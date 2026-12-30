# What to improve next

Written on 2026-12-30, after the completion pass. Best value first. Current state: [`refdocs/STATUS.md`](../refdocs/STATUS.md).

| # | Improvement | Why | Size |
|---|---|---|---|
| 1 | Replace the model behind photo face swap, or hide the card | The old one looks retired, so the tool always fails | Small |
| 2 | Move captions off `whisper-1` | OpenAI stops it on 2027-02-26 | Small |
| 3 | Run each paid tool once with real credit | The new model ids come from documentation and have never been called | Small, costs a few cents |
| 4 | Draw or type a signature on a PDF | "Bring back fill and sign" comes up in competitor reviews; OmniX only signs with a certificate | Medium |
| 5 | Redact words inside photos on pages that also have text | Today they are missed, and the page says so | Medium |
| 6 | Run the smoke test on every push (GitHub Actions) | The worst fault of this pass only showed in the built app | Small |
| 7 | OCR in Malay and other languages | Only English data is bundled; each language adds a few megabytes | Small |
| 8 | Publish a size limit for each tool, backed by a test | Crashes on big files are the second biggest complaint about competitors | Medium |
| 9 | Load the timeline editor in smaller parts | Its page carries about 2.1 MB of JavaScript, three times any other page | Medium |
| 10 | Check Safari and Firefox | Everything so far was tested in Chrome | Small |

Considered and left out: accounts for many users, streaks and badges, true PDF/A certification, batch pipelines.
