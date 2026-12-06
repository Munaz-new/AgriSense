import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOMATO_GUIDANCE, MULTI_CROP_GUIDANCE, FRUIT_GUIDANCE, GUIDE_LANGUAGES, getAppStrings, localizedTreatmentContent, readChecklist, readStartOnScan, readStoredLanguage, readStoredPref, speakGuidanceText, symptomCheckAndTiming, toggleChecklistIndex, treatmentGuidance, treatmentVideoPath, treatmentVideoSearchUrl, writeStartOnScan, writeStoredLanguage, writeStoredPref, GUIDANCE_LIMITATIONS } from '../src/treatmentGuidance.ts';

const modelClasses = JSON.parse(readFileSync(new URL('../../model/configs/tomato.json', import.meta.url))).class_names;
const real = disease => ({ disease, is_mock: false, analysis_status: 'completed' });

test('guidance covers exactly the trained class mapping with explicit unsupported guidance', () => {
  assert.deepEqual(Object.keys(TOMATO_GUIDANCE).sort(), [...modelClasses].sort());
  for (const name of modelClasses) {
    const guidance = treatmentGuidance(real(name));
    assert.ok(guidance.steps.length);
    if (name !== 'healthy' && !guidance.unavailable) {
      assert.ok(guidance.sources.length);
      for (const source of guidance.sources) {
        const url = new URL(source.url);
        assert.equal(url.protocol, 'https:');
        assert.ok(['extension.umn.edu', 'ipm.ucanr.edu'].includes(url.hostname));
      }
    }
  }
  assert.equal(treatmentGuidance(real('Target_Spot')).unavailable, true);
  for (const unknown of [null, 'unknown', 'Early Blight', 'toString', '__proto__']) {
    assert.equal(treatmentGuidance(real(unknown)).unavailable, true);
  }
});

test('mock, record-only, and legacy observations never receive model-derived treatment advice', () => {
  for (const patch of [{ is_mock: true }, { analysis_status: 'not_requested' }, { analysis_status: 'legacy_unknown' }]) {
    assert.equal(treatmentGuidance({ ...real('Early_blight'), ...patch }), null);
  }
});

test('healthy is not a guarantee and guidance does not mutate the prediction', () => {
  const input = Object.freeze(real('healthy'));
  assert.match(treatmentGuidance(input).steps.join(' '), /does not rule out disease/);
  assert.match(GUIDANCE_LIMITATIONS, /not a diagnosis/);
  assert.match(GUIDANCE_LIMITATIONS, /locally approved labels/);
  assert.equal(input.disease, 'healthy');
});

test('multi-crop guidance provides clear plain-English summaries and steps for Apple diseases', () => {
  for (const label of ['Apple___Apple_scab', 'Apple___Black_rot', 'Apple___Cedar_apple_rust', 'Apple___healthy']) {
    assert.ok(Object.hasOwn(MULTI_CROP_GUIDANCE, label), label);
    const guidance = treatmentGuidance(real(label));
    assert.ok(guidance.summary && guidance.summary.length > 20, label);
    assert.ok(guidance.steps.length >= 2, label);
  }
});

test('fruit guidance provides plain-English advice for fresh and rotten fruits', () => {
  for (const label of ['fresh_apple', 'rotten_apple', 'fresh_grape', 'rotten_grape']) {
    assert.ok(Object.hasOwn(FRUIT_GUIDANCE, label), label);
    const guidance = treatmentGuidance(real(label));
    assert.ok(guidance.summary && guidance.summary.length > 20, label);
    assert.ok(guidance.steps.length >= 3, label);
  }
  assert.equal(treatmentVideoPath('Apple___Apple_scab'), '/treatment-videos/Apple___Apple_scab.mp4');
  assert.equal(treatmentVideoPath(null), null);
  assert.ok(treatmentVideoSearchUrl('Apple___Apple_scab').startsWith('https://www.youtube.com/results?search_query='));
});

test('localized treatment guidance translates farmer steps cleanly and toggles checklist items', () => {
  const appleGuidance = treatmentGuidance(real('Apple___Apple_scab'));
  assert.ok(GUIDE_LANGUAGES.some(l => l.code === 'hi') && GUIDE_LANGUAGES.some(l => l.code === 'kn') && GUIDE_LANGUAGES.some(l => l.code === 'ml') && GUIDE_LANGUAGES.some(l => l.code === 'es'));
  const kn = localizedTreatmentContent('Apple___Apple_scab', appleGuidance, 'kn');
  assert.match(kn.heading, /ಚಿಕಿತ್ಸೆ/);
  assert.ok(kn.steps.length >= 3);
  const hi = localizedTreatmentContent('Apple___Apple_scab', appleGuidance, 'hi');
  assert.match(hi.heading, /उपचार/);
  assert.ok(hi.steps.length >= 3);
  const en = localizedTreatmentContent('Apple___Apple_scab', appleGuidance, 'en');
  assert.deepEqual(en.steps, appleGuidance.steps);

  assert.deepEqual(readChecklist('chk-test-1'), []);
  assert.deepEqual(toggleChecklistIndex('chk-test-1', 1), [1]);
  assert.deepEqual(toggleChecklistIndex('chk-test-1', 0), [0, 1]);
  assert.deepEqual(toggleChecklistIndex('chk-test-1', 1), [0]);

  assert.equal(getAppStrings('en').scanPlantBtn, 'Scan Plant');
  assert.match(getAppStrings('kn').scanPlantBtn, /ಸ್ಕ್ಯಾನ್/);
  writeStoredLanguage('kn');
  assert.equal(readStoredLanguage(), 'kn');
  writeStoredLanguage('en');
  writeStartOnScan(true);
  assert.equal(readStartOnScan(), true);
  writeStartOnScan(false);
  const check = symptomCheckAndTiming('Apple___Apple_scab', 'en');
  assert.ok(check && check.symptoms.includes('spots') && check.timing.includes('morning'));

  writeStoredPref('agrisense:test_pref', 'dark');
  assert.equal(readStoredPref('agrisense:test_pref'), 'dark');
  writeStoredPref('agrisense:test_pref', null);
  assert.equal(readStoredPref('agrisense:test_pref'), null);

  const dynamicGuidance = treatmentGuidance({
    is_mock: false,
    analysis_status: 'completed',
    disease: 'Black Pepper — Fungal Leaf Spot',
    diagnosis: {
      plant_common_name: 'Black Pepper',
      plant_scientific_name: 'Piper nigrum',
      plant_part: 'leaf',
      condition_name: 'Fungal Leaf Spot',
      is_healthy: false,
      causal_agent: 'Fungus',
      summary: 'Identified plant as Black Pepper.',
      symptoms: ['Leaf spots'],
      treatment_steps: ['1. Remove infected leaves.'],
      prevention_steps: ['Maintain airflow.'],
      analysis_engine: 'bioclip',
    },
  });
  const dynamicHi = localizedTreatmentContent('Black Pepper — Fungal Leaf Spot', dynamicGuidance, 'hi');
  assert.match(dynamicHi.heading, /उपचार/);
  assert.match(dynamicHi.listenLabel, /आवाज़/);
  assert.equal(dynamicHi.doneSuffix, 'पूर्ण');
  assert.ok(!dynamicHi.steps[0].startsWith('1. Remove'));

  const dynamicKnRot = localizedTreatmentContent('Pomegranate Fruit — Rotten / Spoiled', dynamicGuidance, 'kn');
  assert.match(dynamicKnRot.heading, /ಚಿಕಿತ್ಸೆ/);
  assert.match(dynamicKnRot.summary, /ಹಣ್ಣಿನಲ್ಲಿ ಕೊಳೆತ/);

  assert.match(getAppStrings('kn').checkPlantTitle, /ಗಿಡವನ್ನು ಪರಿಶೀಲಿಸಿ/);
  for (const lang of ['kn', 'hi', 'mr', 'ta', 'te', 'ml', 'es']) {
    const s = symptomCheckAndTiming('Early_blight', lang);
    assert.ok(s && !s.symptoms.includes('Confirm dark/olive spots'), lang);
  }
});
