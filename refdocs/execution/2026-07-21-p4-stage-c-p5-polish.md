# Execution — P4 Stage C + P5 completion work

1. Extend the DB read layer without changing the ledger schema; derive summaries from `jobs`.
2. Build a server-rendered dashboard and a constrained output-download endpoint.
3. Add provider-chain presentation metadata beside the actual chains so configuration is not duplicated
   in the UI.
4. Add managed and optional-GPU video face-swap providers, asynchronous route, video watermarking,
   and the face UI.
5. Add unit tests, then run the full type/test/build checks.
6. Update status, changelog, README, and environment example with the remaining account-holder gates.

## External verification checklist

- Fund fal and run `/api/video/generate`, `/api/face/swap`, and `/api/face/swap-video`.
- Enable Gemini billing and verify its primary provider.
- Deploy the documented RunPod image and FaceFusion worker, configure endpoint ids, then force each
  GPU route and inspect the produced files/ledger cost.
- Start Docker and live-check PDF sign/HTML/Markdown conversion.
