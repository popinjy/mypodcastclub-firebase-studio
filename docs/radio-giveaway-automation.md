# Radio Giveaway Automation — Design Plan

A always-on service that listens to radio stations, detects giveaway announcements in
real time, and either enters them automatically or pushes a one-tap alert to your phone
when it can't.

Status: **plan only — nothing built yet.**

---

## 1. The constraint that shapes the whole design

Before architecture, one finding that changes the default behavior.

Effectively every US radio station's official contest rules prohibit automated entry, and
the penalty is forfeiting the prize. Representative language:

- "Automated and mechanically reproduced entries are disqualified." (WSB)
- "Use of any device to automate entry is prohibited and will be cause for
  disqualification." (95.7 BEN FM)
- "Use of robotic, automatic, programmed or similar entry ... is prohibited and will be
  void." (Rock 108)
- "Using automatic telephone dialing equipment or other software or computer-assisted
  dialing equipment is prohibited." (multiple)

So a fully autonomous entry bot has a bad payoff curve: it works until you win something
worth claiming, at which point the affidavit-and-ID step is exactly where a station looks
for a reason to disqualify.

**The design therefore optimizes for speed-to-human, not autonomy.** The thing that
actually wins radio contests is being among the first few people to respond. A system that
hears the announcement, parses it, pre-fills everything, and buzzes your phone with a
one-tap action within ~10 seconds gets you the same win rate as a bot, with a human
pressing the button. Auto-submit still exists as a per-station opt-in toggle (§6, Lane 1)
because you asked for it — it's just off by default, and the doc is explicit about what
it risks.

This isn't a reason not to build it. It's a reason the alerting path deserves to be the
well-engineered one.

---

## 2. System shape

```mermaid
flowchart TD
    A["Stations<br/>Icecast / HLS / RTL-SDR"] --> B["tuner<br/>ffmpeg → 16k mono PCM<br/>ring buffer, last 10 min"]
    B --> C["ASR tier 1<br/>faster-whisper base.en int8<br/>continuous, cheap"]
    C --> D["Detector stage A<br/>keyword + regex scoring"]
    D -->|score &gt; threshold| E["Detector stage B<br/>Gemini 2.5 Flash on the<br/>audio clip, structured output"]
    D -->|below| Z["discard"]
    E --> F["Dedup + resolve<br/>contest identity, entry URL,<br/>shortcode, phone, deadline"]
    F --> G{"Action router"}
    G -->|web form, opted in| H["Lane 1: Playwright auto-submit"]
    G -->|anything actionable| I["Lane 2: one-tap assist<br/>FCM push w/ tel: sms: deep link"]
    G -->|unparseable| J["Lane 3: raw alert<br/>audio clip + transcript"]
    H --> K[("Firestore")]
    I --> K
    J --> K
    K --> L["Next.js dashboard<br/>(existing app)"]
```

Seven components. Each is independently testable, and Phases 1–2 (§9) only need the first
six.

---

## 3. Audio ingest (`tuner`)

One worker process per station. `ffmpeg` pulls the stream, decodes to 16 kHz mono PCM, and
writes to two places: a rolling on-disk ring buffer (last ~10 minutes, so any detection can
be replayed and attached to an alert) and a chunk queue feeding the ASR.

```
ffmpeg -reconnect 1 -reconnect_streamed 1 -reconnect_delay_max 30 \
       -i "$STREAM_URL" -vn -ac 1 -ar 16000 -f s16le -
```

**Getting stream URLs.** [Radio Browser](https://docs.radio-browser.info/) is a free, no-auth,
community-maintained directory of 50,000+ station stream URLs — good enough for most
independent and public stations. The big broadcast groups (iHeart, Audacy) serve
token-signed HLS and need a small per-station resolver that scrapes the player page for the
manifest URL. Budget for a handful of these to be hand-maintained; they break periodically.

**Reliability details that will bite:** streams drop and need reconnect-with-backoff, some
stations rotate CDN hosts, and ICY metadata (`icy-metaint`) gives you free song-title
change events — useful later as a cheap "the DJ is talking now" signal.

### Latency is the real enemy

This deserves its own callout because it determines whether caller-in contests are winnable
at all.

| Segment | Typical | Notes |
|---|---|---|
| Stream buffer | **10–30 s** | HLS is worst: ~6–10 s segments × 3-segment buffer. Icecast with a small burst is ~5–15 s. |
| ASR window | 5–15 s | Tunable; short windows cost accuracy. |
| Stage B (Gemini) | 2–4 s | |
| Push delivery | 1–2 s | |
| **Total** | **~20–50 s** | |

By the time an internet stream tells you "be the ninth caller," the lines have been ringing
for half a minute. **For local stations, an RTL-SDR dongle (~$30) removes the dominant
term** — `rtl_fm` pulls the over-the-air FM signal with near-zero latency and pipes raw PCM
straight into the same pipeline, no code changes downstream:

```
rtl_fm -f 101.9M -M wbfm -s 200k -r 16k - | <same consumer>
```

That turns a ~40 s total into ~8 s, which is the difference between "alerted" and
"competitive." One dongle covers one frequency at a time; multiple dongles or an
[RTL-SDR with wideband capture](https://osmocom.org/projects/rtl-sdr/wiki) handle several.
Internet streams remain the fallback for out-of-market stations and for web/SMS contests
where 40 seconds doesn't matter.

---

## 4. Transcription (tier 1)

`faster-whisper` with `base.en` at int8, 30 s windows with 5 s overlap, running
continuously per station.

Model choice is a throughput decision, not an accuracy one. Published CPU benchmarks put
`large-v3` int8 at roughly **0.4× real time** on a high-end desktop CPU — slower than the
audio arrives, so it can't be the always-on tier. `base.en` int8 runs many times faster than
real time on the same hardware, which is what makes 24/7 multi-station monitoring possible
on one box. **Phase 0 measures the real number on your actual hardware** before anything is
sized around it.

Tier 1 is deliberately allowed to be sloppy. It exists to decide *whether* something
interesting was said, not to be quoted. The accuracy that matters — the exact shortcode,
the exact phone number — is recovered in stage B from the original audio.

**Cost lever, later:** most music stations are 60–75% music. A speech/music discriminator or
VAD gate in front of the ASR cuts compute proportionally. Not worth doing in v1; worth
doing at 8+ stations.

---

## 5. Detection (two stages)

### Stage A — cheap trigger

Regex and keyword scoring over the rolling transcript. Fires often; false positives are
fine and expected.

- **Positive terms:** "caller", "call now", "text", "keyword", "enter to win", "giveaway",
  "qualify", "grand prize", "tickets", "be the", "at the sound of", "register", "sign up"
- **Patterns:** phone numbers, 5–6 digit shortcodes, bare domains
- **Negative filters:** "congratulations to our winner", "contest is closed", "winner has
  been selected" — the post-hoc mentions outnumber live announcements

Scores above threshold pull the corresponding ±60 s slice out of the ring buffer.

### Stage B — Gemini on the audio

This is the key move: **send the audio clip, not the tier-1 transcript.** Gemini 2.5 Flash
handles audio natively, so the exact digits and keywords that `base.en` mangles get read off
the source. It runs only on triggers — tens to low hundreds of calls per day across a
handful of stations, which is pennies.

Fits the app's existing stack directly: a Genkit flow alongside
`src/ai/flows/*`, using the same `ai` instance from `src/ai/genkit.ts` and a Zod schema in
`src/ai/flows/schemas.ts`.

```ts
// src/ai/flows/detect-giveaway-flow.ts (sketch)
export const DetectGiveawayOutputSchema = z.object({
  isGiveaway: z.boolean(),
  confidence: z.number().min(0).max(1),
  prize: z.string().optional(),
  entryMethod: z.enum(['caller', 'sms', 'web', 'social', 'unknown']),
  phoneNumber: z.string().optional(),
  callerNumber: z.number().optional(),      // "be the 9th caller"
  smsKeyword: z.string().optional(),
  smsShortCode: z.string().optional(),
  url: z.string().optional(),
  cueType: z.enum(['instant', 'window', 'scheduled']),
  deadline: z.string().optional(),
  verbatimQuote: z.string(),                 // for the alert + for debugging
  notes: z.string().optional(),
});
```

`verbatimQuote` matters more than it looks — it's what you show in the push notification so
you can judge in one glance whether to act.

---

## 6. Resolve, dedup, route

**Dedup.** A station promotes the same contest 20+ times a day. Hash on
`(stationId, normalizedPrize, entryMethod, target)` within a rolling window; keep one
`contest` document and append to a `mentions` subcollection. Without this, the alert channel
is unusable by day two.

**Resolve.** For web contests, the DJ says "go to kiss one-oh-eight dot com" and you need an
actual form URL: normalize the spoken domain, crawl the station's `/contests` page, match by
prize keywords, cache the mapping per station.

**Route** into three lanes:

| Lane | Applies to | Behavior |
|---|---|---|
| **1. Auto-submit** | Web forms only, opt-in per station | Playwright fills from the stored profile and submits. Bails to Lane 2 on any CAPTCHA, login, or OTP. Hard-capped at the contest's stated entry limit. Off by default — see §1. |
| **2. One-tap assist** (default) | Everything actionable | FCM push with prize, station, deadline countdown, and a single tap target: `tel:` for caller-in, `sms:` pre-populated with keyword + shortcode, or a deep link to the pre-filled form in your own browser. |
| **3. Raw alert** | Unparseable | Push with the 30 s audio clip and transcript. You decide. |

Lane 2 is the product. It covers caller-in contests — the majority, and the ones Lane 1 can
never touch — and it's the lane where an RTL-SDR's latency win converts into actual wins.

**Notification transport:** FCM is already available (the project is on Firebase) and
handles web + mobile push. Email via the existing `sendEmailFlow` is far too slow for
instant cues — reserve it for daily digests. [ntfy.sh](https://ntfy.sh) or Pushover are
zero-effort alternatives if you want this working before touching FCM setup.

---

## 7. Data model (Firestore)

```
stations/{stationId}
  name, market, streamUrl, sdrFrequency?, enabled,
  autoEntryEnabled: boolean, lastHeartbeat, status

stations/{stationId}/transcripts/{segmentId}
  text, startedAt, endedAt, modelVersion        // TTL ~7 days

contests/{contestId}
  stationId, prize, entryMethod, target, cueType, deadline,
  firstHeardAt, lastHeardAt, mentionCount, status, confidence

contests/{contestId}/mentions/{mentionId}
  heardAt, verbatimQuote, audioClipPath, confidence

entries/{entryId}
  contestId, method, lane, submittedAt, outcome, screenshotPath, error?

alerts/{alertId}
  contestId, sentAt, channel, acknowledgedAt?, userAction?

profiles/{userId}                              // see security note below
  name, email, phone, address, dob
```

The dashboard reads this live through the app's existing `useCollection` /
`useDoc` hooks in `src/firebase/firestore/` — no new frontend data layer.

**Security note:** the auto-fill profile is real PII (name, address, DOB). Don't put it in
Firestore in plaintext alongside app data. Keep it in Google Secret Manager or encrypted at
rest with a key the worker holds, and extend `firestore.rules` so nothing client-side can
read it.

---

## 8. Deployment

Firebase App Hosting can't run this. It's request-scoped Cloud Run, and `apphosting.yaml`
is pinned at `maxInstances: 1` — a 24/7 audio daemon doesn't fit that model. The worker runs
separately and communicates only through Firestore, which keeps the split clean:

| Option | Cost | Best for |
|---|---|---|
| **Home mini-PC / Pi 5** | ~$0/mo | **Recommended if your stations are local.** Only option that supports RTL-SDR, and the latency win is the whole game for caller-in contests. |
| VPS (Hetzner / DO / Fly) | $10–40/mo | Internet streams only, out-of-market stations, no hardware to babysit |
| Cloud Run, min-instances=1 | $30–60/mo | If you want everything in GCP; always-on CPU billing required |

**Why local ASR rather than a speech API:** Deepgram Nova-3 streaming is
[$0.0077/min ≈ $0.46/hr](https://deepgram.com/pricing). Running one station 24/7 is ~$333/mo;
six stations is ~$2,000/mo. Even gating on speech-only segments leaves it around $100/mo per
station. Local `base.en` on hardware you already own is the only sane always-on economics.
Cloud ASR stays useful as an optional stage-B second opinion.

**Total realistic running cost:** $0–40/mo infrastructure + a few dollars a month of Gemini
Flash calls.

---

## 9. Phases

**Phase 0 — viability spike (a weekend).** One station. `ffmpeg` → `faster-whisper base.en`
→ grep for "caller". Print hits with timestamps. Two measurements decide everything
downstream: actual real-time factor on your hardware, and actual end-to-end stream latency
(play the stream next to a live radio and count the offset). No Firestore, no app changes.

**Phase 1 — detection + alerting.** Stages A and B, dedup, Firestore writes, FCM push, and a
dashboard page in the existing app. Alert-only, no entry. *This alone is the useful product
and everything after it is optional.*

**Phase 2 — one-tap assist.** `tel:` / `sms:` / deep-link actions in the push payload, plus
the contest-page resolver for web entries. Highest value-per-hour in the whole plan.

**Phase 3 — opt-in auto-submit.** Playwright, encrypted profile vault, entry ledger with
per-contest rate limits, screenshot-on-submit for evidence. Per-station toggle, default off.

**Phase 4 — scale and tune.** Additional stations, speech/music gating to cut ASR cost,
RTL-SDR for local FM, and a labeling loop in the dashboard where marking false positives
feeds back into stage-A thresholds.

---

## 10. Known risks

| Risk | Mitigation |
|---|---|
| Automated entry voids prizes (§1) | Human-in-the-loop by default; auto-submit is opt-in and per-station |
| Stream latency makes caller-in contests unwinnable | RTL-SDR for local stations; measure in Phase 0 before building around it |
| ASR mangles shortcodes and phone numbers | Stage B reads the original audio, never the tier-1 transcript |
| Alert fatigue from repeated promos | Dedup on contest identity is a Phase 1 requirement, not a later optimization |
| Auto-dialing contest lines | Not built. Prohibited by station rules, and the lines are a busy-signal wall anyway — `tel:` links let you dial in one tap instead |
| PII in the auto-fill profile | Secret Manager or encrypted at rest; never client-readable |
| Station stream URLs rotate / break | Per-station resolvers, heartbeat monitoring, dashboard status indicator |

---

## 11. Open questions

1. Which stations, and how many? Local FM (RTL-SDR viable) or out-of-market?
2. What hardware is available — a home box that can run 24/7, or should this be cloud?
3. Which contest types matter most? Caller-in and web have almost nothing in common
   architecturally, and the answer reorders Phases 2 and 3.
