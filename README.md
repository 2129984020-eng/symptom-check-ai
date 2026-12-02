# SymptomCheck AI

**Understand your symptoms. Know what to do next.**

A free, privacy-first symptom self-check web app. Tap your symptoms, get the most likely
common causes ranked by match, a clear triage level (manage at home / see a doctor soon /
seek urgent care now), home-care tips, and the warning signs that mean "call emergency
services". No account, no data leaves your browser — everything runs client-side.

Built solo by **KyoXJ** for the **AI for Medicine Hackathon** (Devpost, Dec 2026).

🔗 **Try it:** https://2129984020-eng.github.io/symptom-check-ai/
📺 **Demo video:** see [`demo/symptom-check-ai-demo.mp4`](../demo/symptom-check-ai-demo.mp4) in the
project folder (also linked in the Devpost submission)

---

## The problem

When you wake up feeling sick, the questions are always the same: *What could this be?
Can I wait it out, or do I need a doctor — now?* Search results give you a wall of
possibilities, and symptom-checker apps either demand an account, send your health data to
a server, or answer in medical jargon. People without easy access to a clinic end up either
ignoring something serious or panicking over a cold.

## What it does

1. **Pick your symptoms** — 32 common symptoms as tap-to-select chips, grouped by body
   system (general, breathing & throat, stomach & digestion, pain, skin & eyes). Symptoms
   that can signal an emergency are marked ⚠.
2. **Add a little context** — how long you've been ill, highest temperature, age group.
   All optional.
3. **Get a plain-English answer:**
   - **Triage banner** — green (*likely manageable at home*), amber (*see a doctor soon*),
     or red (*seek urgent care now*), decided by warning signs, fever, duration, age, and
     the top match.
   - **Top 3 most likely causes** — ranked by match percentage, each with *why it matches*,
     what helps at home, when to see a doctor, and the typical course of the illness.
   - **Red-flag box** — if any of your answers is a warning sign (chest pain, shortness of
     breath, stiff neck with fever, confusion, blood in vomit/stool…), it appears in red
     with "call emergency services" guidance.
   - **Next steps** — a short checklist, plus save/print your results.

## How the matching works

A curated knowledge base of **24 common conditions** (cold, flu, COVID-19, strep throat,
sinusitis, bronchitis, pneumonia, asthma flare-up, migraine, gastroenteritis, food
poisoning, appendicitis, UTI, eczema, hives, chickenpox, pink eye, ear infection, muscle
strain, dehydration, acid reflux, and more). Each condition lists its symptoms with
weights — 3 for hallmark symptoms, 2 for common ones, 1 for occasional ones — plus a
few **negative weights** for symptoms that argue *against* a condition (for example,
a cough makes strep throat much less likely, which is how clinicians actually rule it
out). The match score is the weighted overlap, with a small capped bonus for hallmark
symptoms. Conditions need at least two matching symptoms to rank, so a single shared
symptom can't push an unrelated condition to the top.

The content is general information distilled from widely published public guidance
(CDC, NHS, WHO) on common conditions — deliberately limited to common illnesses, so the
tool never invents a rare disease to explain ordinary symptoms.

## Evaluation — measured, not claimed

A demo proves the app runs. It doesn't prove it gives the right answers. So I
measured it: **15 hand-written symptom clusters**, each entered through the real
app in a headless browser (Puppeteer + Chromium), exactly the way a user would —
tap the symptom chips, set duration / temperature / age, hit "Check my symptoms".
For each case I wrote down the expected top diagnosis and the expected triage
level *before* running it, based on what a clinician would most likely say for
that symptom cluster. Then I compared the app's actual top 3 and triage banner
against those expectations.

**Headline results (15 cases, Dec 2, 2026):**

| Metric | Score |
|---|---|
| Top-1 correct (best guess matches the expected condition) | **13 / 15 — 86.7%** |
| Top-3 correct (expected condition in the top 3) | **15 / 15 — 100%** |
| Triage correct (home / see a doctor / urgent care) | **13 / 15 — 86.7%** |
| Page errors during the whole run | 0 |

**Full results:**

| Case | Symptoms | Expected | App's top 1 | Triage (expected → got) |
|---|---|---|---|---|
| Common cold | runny nose, stuffy nose, sneezing, sore throat, cough | Common Cold | Common Cold (86%) | home → home ✓ |
| Influenza | fever, chills, body aches, fatigue, cough, headache | Influenza | Influenza (94%) | doctor → doctor ✓ |
| COVID-19, mild | fever, cough, fatigue, loss of taste/smell, sore throat | COVID-19 | COVID-19 (77%) | home → home ✓ |
| Strep throat | sore throat, fever, swollen glands, headache (no cough) | Strep Throat | Strep Throat (85%)* | doctor → doctor ✓ |
| Pneumonia | fever, cough, breathlessness, chest pain, chills | Pneumonia | Pneumonia (86%) | urgent → urgent ✓ |
| Gastroenteritis | nausea, vomiting, diarrhea, abdominal pain, appetite loss, low fever | Gastroenteritis | **Appendicitis (100%)** | home → urgent ✗ |
| Food poisoning | nausea, vomiting, diarrhea, abdominal pain, chills, fever | Food Poisoning | Food Poisoning (100%) | home → home ✓ |
| Appendicitis | abdominal pain, nausea, appetite loss, fever, vomiting | Appendicitis | Appendicitis (100%) | urgent → urgent ✓ |
| UTI | painful urination, abdominal pain, fever, nausea | UTI | UTI (93%) | doctor → home ✗ |
| Migraine | headache, nausea, light sensitivity, dizziness | Migraine | Migraine (92%) | home → home ✓ |
| Asthma flare-up | breathlessness, wheezing, cough, chest pain | Asthma | Asthma (100%) | urgent → urgent ✓ |
| Eczema | itchy skin, rash, lasting >1 week | Eczema | Eczema (96%) | doctor → doctor ✓ |
| Sinusitis | stuffy nose, headache, runny nose, sore throat, 4–7 days | Sinusitis | Sinusitis (72%) | home → home ✓ |
| Ear infection | ear pain, fever 38–39 °C, headache, appetite loss | Ear Infection | Ear Infection (83%) | doctor → doctor ✓ |
| Dehydration | dizziness, fatigue, headache, nausea | Dehydration | **Tension Headache (88%)** | home → home ✓ |

\* Strep vs. tonsillitis tied at 85% — the two are genuinely hard to separate
from symptoms alone, and the tie-break (list order) landed on strep.

**The three misses, and why they happened:**

1. **Gastroenteritis → Appendicitis (100% vs. 98%).** The stomach-bug cluster
   (nausea, vomiting, diarrhea, belly pain, no appetite, low fever) nearly
   saturates appendicitis too: appendicitis lists few symptoms, so its score
   denominator is small, and appetite loss counts double for it. The app can't
   tell the two apart because it never asks *where* the pain is or *how it
   moves* — the questions that actually separate them. This is the most
   important miss: a stomach bug ranked as appendicitis sends the triage
   banner to "urgent care now" too.
2. **UTI triage: home instead of "see a doctor".** The ranking was right
   (93%), but the triage rule only escalated "see a doctor" conditions when
   fever hit 38 °C or symptoms lasted 4+ days. A UTI needs antibiotics
   regardless of fever, so the banner understated it.
3. **Dehydration → Tension Headache (88% vs. 78%).** A denominator effect:
   tension headache lists only 6 symptom weights, so three generic symptoms
   (headache, fatigue, dizziness) nearly max it out, while dehydration lists
   11 and scores lower on the same cluster. The right answer was still #2.

**One fix made during evaluation (then re-tested):** the first run scored
triage 12/15 — the appendicitis case came back "see a doctor soon" even though
the app's own appendicitis card says "get to an emergency department as soon as
possible". The banner was ignoring the knowledge base's own "urgent" label
unless a red-flag symptom was present. I changed one rule — a top match whose
triage is "urgent" now goes straight to the red banner — and re-ran all 15
cases: triage improved to 13/15 with no regressions. The demo video is
unaffected (its flu case and chest-pain case produce the same banners as before).

**Limitations — read before quoting the numbers:**

- 15 cases is a small test set, and I wrote them myself from textbook symptom
  clusters. They are not real patients, and they were designed to be
  distinguishable — real life is messier.
- The knowledge base covers only 24 common conditions. Anything outside it
  (rare diseases, chronic illness, mental health, pregnancy-related symptoms)
  simply isn't in the running.
- No clinician reviewed the weights or the test expectations. These numbers
  measure "does the app do what its own knowledge base says it should", not
  "is this medically validated".
- Match percentages are confidence in the scoring formula, not probabilities.

**Reproduce it:**

```bash
cd tests
npm install          # installs puppeteer-core
node evaluate.js     # runs all 15 cases, writes results.json, prints the table
```

`evaluate.js` loads `../index.html` in headless Chromium and drives the real
UI — it doesn't call the scoring function directly, so what you see is what a
user gets. Set `CHROMIUM_PATH` to your own Chrome/Chromium binary if the
default sandbox path doesn't exist on your machine. Raw results:
[`tests/results.json`](tests/results.json).

## Tech

- **Pure front-end, zero dependencies.** One `index.html` — HTML + CSS + vanilla JS.
  No build step, no backend, no tracking, no cookies.
- **Runs anywhere.** Open `index.html` in any browser, or serve it with any static host.
  Deployed on GitHub Pages.
- **Mobile-first responsive** layout; works on a phone in one hand.

## Run it

```bash
# Option 1: just open the file
open index.html

# Option 2: serve locally
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Project layout

```
symptom-check-ai/
├── index.html    # the whole app (markup, styles, knowledge base, logic)
├── README.md
├── LICENSE       # MIT
└── tests/
    ├── evaluate.js   # 15-case evaluation harness (headless Chromium, real UI)
    ├── package.json  # puppeteer-core
    └── results.json  # raw results of the latest run
```

## Roadmap (what I'd add next)

- A short guided questionnaire ("does it hurt more when you breathe in?") to sharpen
  the top matches instead of a flat symptom list.
- Multi-language UI — the interface is English today; symptom labels and advice should
  be localizable.
- Optional, on-device history (localStorage only) so returning users can see whether
  symptoms are getting better or worse.
- A clinician-reviewed content pass with a doctor to validate the weights and red flags.

## ⚠️ Disclaimer

This tool provides **general health information only**. It is not a diagnosis, not
medical advice, and it does not replace a doctor, nurse, or pharmacist. Always seek
professional care if you are worried, if symptoms persist or worsen, or if you notice
any warning sign listed by the app. In an emergency, call your local emergency number
(120 in China, 911 in the US, 999 in the UK, 112 in the EU).

## License

MIT — see [LICENSE](LICENSE). Use it, fork it, improve it.
