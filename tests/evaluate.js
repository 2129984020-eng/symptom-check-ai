/**
 * Evaluation harness for SymptomCheck AI.
 * Loads index.html in headless Chromium (puppeteer-core + hatch sandbox),
 * feeds each test case's symptoms through the real UI (chip clicks + selects
 * + Check button), and records the app's actual top-3 ranking and triage.
 *
 * Run:  node eval.js        (from /tmp/symptom-test)
 * Output: results.json + human-readable summary on stdout.
 */
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const APP = path.join(__dirname, '..', 'index.html');

// ---------------------------------------------------------------------------
// Test cases. "expected" = the condition a clinician would most likely name
// for this symptom cluster. "triage" = what a clinician would advise:
//   home   = manageable at home (green) | doctor = see a clinician (amber)
//   urgent = emergency care now (red)
// Context: duration 0=<24h 1=1-3d 2=4-7d 3=>1wk; fever 0=none 1=<38C 2=38-39C 3=>39C
// ---------------------------------------------------------------------------
const CASES = [
  { id: 'C01', name: 'Common cold', symptoms: ['Runny nose','Stuffy nose / congestion','Sneezing','Sore throat','Cough'],
    duration: '1', fever: '0', age: 'adult', expected: 'Common Cold', triage: 'home',
    note: 'Classic cold cluster: nasal symptoms dominate.' },
  { id: 'C02', name: 'Influenza', symptoms: ['Fever','Chills / shivering','Body aches','Fatigue / tiredness','Cough','Headache'],
    duration: '1', fever: '2', age: 'adult', expected: 'Influenza (Flu)', triage: 'doctor',
    note: 'Sudden fever + aches + chills; fever 38-39C should prompt a clinician visit.' },
  { id: 'C03', name: 'COVID-19, mild', symptoms: ['Fever','Cough','Fatigue / tiredness','Loss of taste or smell','Sore throat'],
    duration: '1', fever: '1', age: 'adult', expected: 'COVID-19', triage: 'home',
    note: 'Loss of taste/smell is the distinguishing symptom; mild case is home-manageable.' },
  { id: 'C04', name: 'Strep throat', symptoms: ['Sore throat','Fever','Swollen glands (neck)','Headache'],
    duration: '1', fever: '2', age: 'adult', expected: 'Strep Throat', triage: 'doctor',
    note: 'Sore throat + fever + swollen glands, no cough (cough argues against strep).' },
  { id: 'C05', name: 'Pneumonia', symptoms: ['Fever','Cough','Shortness of breath','Chest pain or pressure','Chills / shivering'],
    duration: '2', fever: '2', age: 'adult', expected: 'Pneumonia', triage: 'urgent',
    note: 'Fever + cough + breathlessness + chest pain over 4-7 days; emergency.' },
  { id: 'C06', name: 'Gastroenteritis', symptoms: ['Nausea','Vomiting','Diarrhea','Stomach / abdominal pain','Loss of appetite','Fever'],
    duration: '0', fever: '1', age: 'adult', expected: 'Gastroenteritis (Stomach Bug)', triage: 'home',
    note: 'Stomach bug; loss of appetite separates it from food poisoning in the KB.' },
  { id: 'C07', name: 'Food poisoning', symptoms: ['Nausea','Vomiting','Diarrhea','Stomach / abdominal pain','Chills / shivering','Fever'],
    duration: '0', fever: '1', age: 'adult', expected: 'Food Poisoning', triage: 'home',
    note: 'Same gut cluster as C06 but with chills and no appetite loss.' },
  { id: 'C08', name: 'Appendicitis', symptoms: ['Stomach / abdominal pain','Nausea','Loss of appetite','Fever','Vomiting'],
    duration: '1', fever: '1', age: 'adult', expected: 'Appendicitis', triage: 'urgent',
    note: 'Pain + nausea + appetite loss + low fever; needs emergency care, not a 24-48h appointment.' },
  { id: 'C09', name: 'UTI', symptoms: ['Pain when urinating','Stomach / abdominal pain','Fever','Nausea'],
    duration: '1', fever: '1', age: 'adult', expected: 'Urinary Tract Infection (UTI)', triage: 'doctor',
    note: 'Painful urination is the hallmark; UTIs need antibiotics, so a clinician visit is required.' },
  { id: 'C10', name: 'Migraine', symptoms: ['Headache','Nausea','Sensitivity to light','Dizziness'],
    duration: '0', fever: '0', age: 'adult', expected: 'Migraine', triage: 'home',
    note: 'Headache + nausea + light sensitivity; typical migraine is home-manageable.' },
  { id: 'C11', name: 'Asthma flare-up', symptoms: ['Shortness of breath','Wheezing','Cough','Chest pain or pressure'],
    duration: '0', fever: '0', age: 'adult', expected: 'Asthma Flare-up', triage: 'urgent',
    note: 'Breathlessness + wheeze + chest pain; emergency red flags.' },
  { id: 'C12', name: 'Eczema', symptoms: ['Itchy skin','Skin rash / spots'],
    duration: '3', fever: '0', age: 'adult', expected: 'Eczema / Contact Dermatitis', triage: 'doctor',
    note: 'Only two symptoms, but both hallmark; rash >1 week should be seen by a clinician.' },
  { id: 'C13', name: 'Sinusitis', symptoms: ['Stuffy nose / congestion','Headache','Runny nose','Sore throat'],
    duration: '2', fever: '0', age: 'adult', expected: 'Sinusitis', triage: 'home',
    note: 'Congestion + headache, 4-7 days; close call with common cold.' },
  { id: 'C14', name: 'Ear infection', symptoms: ['Ear pain','Fever','Headache','Loss of appetite'],
    duration: '1', fever: '2', age: 'adult', expected: 'Ear Infection (Otitis Media)', triage: 'doctor',
    note: 'Ear pain + fever 38-39C; needs a clinician check.' },
  { id: 'C15', name: 'Dehydration', symptoms: ['Dizziness','Fatigue / tiredness','Headache','Nausea'],
    duration: '0', fever: '0', age: 'adult', expected: 'Dehydration', triage: 'home',
    note: 'Dizziness + fatigue + headache; overlaps migraine/tension headache.' },
];

const TRIAGE_MAP = { green: 'home', amber: 'doctor', red: 'urgent' };

(async () => {
  const browser = await puppeteer.launch({
    // Set CHROMIUM_PATH to your Chrome/Chromium binary; defaults to the sandbox build used here.
    executablePath: process.env.CHROMIUM_PATH || '/opt/hatch/bin/hatch-chromium-sandbox',
    headless: 'new',
    pipe: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,900'],
  });
  const html = fs.readFileSync(APP, 'utf8');
  const errors = [];
  const results = [];

  for (const c of CASES) {
    // Fresh page per case: setContent is unreliable when re-run on the same page.
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    page.on('console', m => { if (m.type() === 'error') errors.push(`${c.id} console: ` + m.text()); });
    page.on('pageerror', e => errors.push(`${c.id} pageerror: ` + e.message));
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelectorAll('.chip').length === 32, { timeout: 8000 });

    // click symptom chips by exact label
    for (const label of c.symptoms) {
      await page.evaluate((lbl) => {
        const chips = [...document.querySelectorAll('.chip')];
        const chip = chips.find(x => x.textContent.trim() === lbl);
        if (!chip) throw new Error('chip not found: ' + lbl);
        chip.click();
      }, label);
    }
    await page.select('#duration', c.duration);
    await page.select('#fever', c.fever);
    await page.select('#age', c.age);
    await page.click('#check-btn');
    await new Promise(r => setTimeout(r, 900));

    const res = await page.evaluate(() => {
      const box = document.getElementById('triage-box');
      const level = ['green', 'amber', 'red'].find(l => box.className.includes(l)) || 'unknown';
      const tops = [...document.querySelectorAll('.result-card')].map(card => {
        const h = card.querySelector('h3').textContent.replace(/^\d+\.\s*/, '');
        const pct = parseInt(card.querySelector('.match b').textContent, 10);
        return { name: h, pct };
      });
      return {
        triageLevel: level,
        triageTitle: document.getElementById('triage-title').textContent,
        redFlagsVisible: document.getElementById('redflags-box').style.display !== 'none',
        top3: tops,
      };
    });

    const top1 = res.top3[0] ? res.top3[0].name : null;
    const top1Hit = top1 === c.expected;
    const top3Hit = res.top3.some(t => t.name === c.expected);
    const triageActual = TRIAGE_MAP[res.triageLevel] || res.triageLevel;
    const triageHit = triageActual === c.triage;

    results.push({
      id: c.id, case: c.name, symptoms: c.symptoms,
      duration: c.duration, fever: c.fever, age: c.age,
      expected: c.expected, expectedTriage: c.triage,
      top1, top1Pct: res.top3[0] ? res.top3[0].pct : null,
      top3: res.top3.map(t => `${t.name} (${t.pct}%)`),
      top1Hit, top3Hit,
      triageActual, triageHit, redFlags: res.redFlagsVisible,
      note: c.note,
    });
    console.log(`${c.id} ${c.name}: top1=${top1} (${res.top3[0] ? res.top3[0].pct : '?'}%) ` +
      `| top1Hit=${top1Hit} top3Hit=${top3Hit} | triage=${triageActual} (expected ${c.triage}) ${triageHit ? 'OK' : 'MISS'}`);
    await page.close();
  }

  await browser.close();

  const n = results.length;
  const top1Acc = results.filter(r => r.top1Hit).length;
  const top3Acc = results.filter(r => r.top3Hit).length;
  const triageAcc = results.filter(r => r.triageHit).length;
  const misses = results.filter(r => !r.top1Hit || !r.triageHit);

  const summary = {
    runAt: new Date().toISOString(),
    app: 'SymptomCheck AI (index.html, 24 conditions, 32 symptoms)',
    method: 'Headless Chromium (puppeteer-core + hatch sandbox). Each case entered through the real UI: chip clicks + duration/fever/age selects + Check button. Top-3 ranking and triage banner read back from the rendered DOM.',
    n,
    top1Accuracy: `${top1Acc}/${n} = ${(100 * top1Acc / n).toFixed(1)}%`,
    top3Accuracy: `${top3Acc}/${n} = ${(100 * top3Acc / n).toFixed(1)}%`,
    triageAccuracy: `${triageAcc}/${n} = ${(100 * triageAcc / n).toFixed(1)}%`,
    pageErrors: errors,
    results,
    misses: misses.map(m => ({ id: m.id, case: m.case, expected: m.expected, top1: m.top1, expectedTriage: m.expectedTriage, triageActual: m.triageActual })),
  };

  fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify(summary, null, 2));
  console.log('\n=== SUMMARY ===');
  console.log(`Cases: ${n}`);
  console.log(`Top-1 accuracy: ${summary.top1Accuracy}`);
  console.log(`Top-3 accuracy: ${summary.top3Accuracy}`);
  console.log(`Triage accuracy: ${summary.triageAccuracy}`);
  console.log(`Page errors: ${errors.length ? errors.join(' | ') : 'none'}`);
  console.log('Misses:');
  misses.forEach(m => console.log(`  ${m.id} ${m.case}: expected top1=${m.expected}, got ${m.top1}; expected triage=${m.expectedTriage}, got ${m.triageActual}`));
})().catch(e => { console.error('EVAL FAILED:', e); process.exit(1); });
