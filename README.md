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
└── LICENSE       # MIT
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
