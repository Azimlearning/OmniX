# Competitor App Store reviews, collected 2026-12-30

## 1. What was collected

8,015 unique reviews, 3,540 of them 1 or 2 stars, 3,254 of those in English and clustered.

| App | App id | Reviews (feed + web page only) | Feed countries | 1 and 2 star | Date range |
|---|---|---|---|---|---|
| iLovePDF | 1207332399 | 738 + 12 | all but nz | 152 | 2017-10 to 2026-12 |
| Smallpdf | 1485259500 | 447 + 3 | all but ie | 126 | 2020-04 to 2026-12 |
| Acrobat Reader | 469337564 | 3,742 + 38 | all 10 | 1,634 | 2011-10 to 2026-12 |
| CapCut | 1500855883 | 2,550 + 85 | us gb ca au my sg ie | 1,490 | 2020-08 to 2026-12 |
| Canva | 897446215 | 0 + 100 | none | 23 | 2018-08 to 2026-11 |
| Photoshop Express | 331975235 | 0 + 100 | none | 28 | 2017-09 to 2026-12 |
| FaceApp | 1180884341 | 0 + 100 | none | 35 | 2017-09 to 2026-11 |
| Reface | 1488782587 | 0 + 100 | none | 52 | 2020-05 to 2026-10 |

Countries tried: us, gb, ca, au, my, sg, in, ie, nz, ph. Ids were checked against the seller name in the iTunes search API.

Sources:
- Feed: Apple's customer review feed (`itunes.apple.com/{country}/rss/customerreviews`, most recent first). Apple started answering 403 after about 360 requests. A slow retry a few minutes later was still refused.
- Web page: the public App Store page (`apps.apple.com/{country}/app/id{id}?see-all=reviews`), about 10 reviews per country. Apple chooses which reviews appear there, so they are not a recent or random sample. All Canva, Photoshop Express, FaceApp and Reface data comes from this source.

## 2. Top 5 complaints

Method: about 320 English 1 and 2 star reviews were read before choosing clusters. Keyword rules then counted them. A review can match more than one cluster, so shares (of 3,254) do not add to 100. In the per-app lines, the percentage is the share of that app's English 1 and 2 star reviews. Spelling in quotes is as written.

### 1. Paywall and price: "everything is pro now". 875 reviews, 26.9%
CapCut 632 (47%), Acrobat 168 (11%), iLovePDF 24 (18%), Reface 18 (34%), Photoshop Express 12 (44%), Smallpdf 11 (9%), FaceApp 7 (20%), Canva 3 (13%). 148 of the 875 also mention extract or audio. Rule correct in 28 of 30 checked.
- "Why the extract audio is pro!!? Remove pro you money hungry app" (CapCut, 1 star, us, 2026-12-24)
- "Imagine if your entire company’s business model was based on paywalling people’s ability to sign PDFs." (Acrobat, 1 star, us, 2026-12-17)
- "Pay to compress a PDF who would pay for that?" (iLovePDF, 1 star, ca, 2026-06-09)

### 2. Crashes, freezes, lag and bugs. 484 reviews, 14.9%
Acrobat 261 (17%), CapCut 168 (12%), iLovePDF 19 (14%), Smallpdf 18 (15%), Canva 8 (34%), Photoshop Express 4, Reface 4, FaceApp 2. Rule correct in 27 of 30.
- "PDF used to work really well.  Now it constantly crashes" (Acrobat, 1 star, ca, 2026-11-05)
- "keeps crashing and not loading properly when I try to add videos" (CapCut, 2 stars, gb, 2026-12-09)
- "I was trying to merge images into pdf but the app was too laggy and crashes everytime I use." (iLovePDF, 1 star, ph, 2026-03-29)

### 3. An update broke it or took something away. 400 reviews, 12.3%
CapCut 222 (16%), Acrobat 138 (9%), Photoshop Express 11 (40%), FaceApp 10 (28%), Reface 9 (17%), Smallpdf 5, iLovePDF 3, Canva 2. Rule correct in 28 of 30. Overlaps with clusters 1 and 2.
- "removed all the good features (including the one to add audio to your videos) and made it premium" (CapCut, 1 star, ie, 2026-05-11)
- "CAPCUT, PLEASE BRING BACK TEXT TO SPEECH. IT WAS WORKING THIS MORNING AND NOW ITS GONE😾😾" (CapCut, 1 star, us, 2026-12-27)
- "Honestly the worst… bring back fill and sign you ruined your company lol" (Acrobat, 1 star, ca, 2025-09-25)

### 4. Unexpected charges, free trials and cancelling. 304 reviews, 9.3%
Acrobat 179 (11%), CapCut 58 (4%), Smallpdf 23 (19%), iLovePDF 14 (10%), Reface 14 (26%), FaceApp 8 (22%), Canva 7 (30%), Photoshop Express 1. Rule correct in 28 of 30.
- "No Free Trial . I was immediately charged Php749.00. How to reverse the charge?" (Acrobat, 1 star, ph, 2025-08-31)
- "Even I cancelled the subscription they keep taking money from my account!" (CapCut, 1 star, gb, 2026-11-16)
- "I downloaded the app thinking I would have a pre-trial and they charged me $120." (iLovePDF, 1 star, us, 2021-06-12)

### 5. Confusing or hard to use. 175 reviews, 5.4%
Acrobat 134 (8%), CapCut 24, iLovePDF 6, Canva 5 (21%), Smallpdf 3, Reface 2, Photoshop Express 1. Rule correct in 28 of 30.
- "Adobe acrobat for the iPad is not intuitive and hard to use. Terrible" (Acrobat, 1 star, us, 2026-12-19)
- "Very difficult to edit text. It doesn’t have to be so complicated." (iLovePDF, 1 star, us, 2025-08-03)
- "This app is very confusing." (Acrobat, 1 star, nz, 2026-06-05)

Below the top 5: AI pushed on people (keyword "ai", 194, not hand-checked), losing work or failing to save or export (133), ads (105), forced login (87), watermarks (45), privacy (43). 1,187 reviews (36%) matched none of the rules.

## 3. Does OmniX solve it today?

| Complaint | Answer | Proof and limits |
|---|---|---|
| Paywall and price | Yes, for the pricing model | No subscription or pro tier. The only priced tools are the ones marked `cost` in `lib/tools/*.ts` (AI). Extract audio runs local FFmpeg (`app/api/video/extract-audio/route.ts`). Not feature parity: OmniX has no CapCut-style effect or template library. Auto captions cost about 4¢. Video tools need a local install (`lib/video/local-only.ts`). |
| Crashes and lag | No | Unit tests exist, but nothing shows OmniX stays up on large files or long edits. What would solve it: load tests with large PDFs and videos, and a published size limit for each tool. |
| Updates remove things | Partly | A copy you run yourself changes only when you update the code; this follows from it being self-run, not from a feature. Cloud AI providers can still change or drop models. It also has no drawn-signature "fill and sign": `components/pdf/SignSection.tsx` signs with a certificate only. |
| Surprise charges | Yes, for OmniX itself | No subscription, free trial or payment code found in `app`, `components` or `lib`. AI calls are billed by your own provider accounts, whose billing rules OmniX does not control. Costs shown are estimates (`lib/providers/*.ts`). |
| Hard to use | No | No user testing, and setup needs bun, FFmpeg and API keys (`README.md`). What would solve it: watch five people do merge, compress, sign and extract audio, then fix where they stall. |

## 4. Headlines

The hosted copy is for the owner only, so on the site or README these should sit near "run it on your own machine".

**Paywall (yes)**
> Extract audio without Pro. No paywall.

Extract audio, trim, merge and compress have no paid tier when you run OmniX locally. Paid AI tools show an estimated cost.
Borrowed words: extract audio, Pro, paywall.

**Surprise charges (yes)**
> No free trial. Nothing to cancel.

OmniX has no subscription. AI tools are pay-per-use through your own provider accounts.
Borrowed words: free trial, cancel.

**Updates (partly)**
> No new update unless you pull it.

Your own copy stays as it is until you update the code. Cloud AI models can still change.
Borrowed words: new update.

No headline for crashes or ease of use.

## 5. Limits

- Recency: the feed returns the newest reviews first and stops at 500 per country, so CapCut and Acrobat lean recent in different ways, and older reviews of quiet apps carry the same weight as new ones.
- Sampling: Acrobat and CapCut are 88% of the 1 and 2 star reviews, so the ranking mostly describes them. Canva, Photoshop Express, FaceApp and Reface have only 23 to 52 each, chosen by Apple. Their percentages are rough and should not be compared closely with the others.
- Gaps: the block means the feed data is incomplete for some apps and countries.
- Language: a simple English test dropped 286 reviews; some may be wrongly kept or dropped.
- Rule accuracy: the hand checks measure false matches only, by one reader who also wrote the rules. Missed reviews were not measured, so counts are probably low, most likely for "hard to use".
- Audience: these are phone app reviews. OmniX is a web app, so some complaints (App Store billing, iPad layout) do not map directly.
