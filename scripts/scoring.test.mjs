import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreComposite, temperatureFromIndex } from './scoring.mjs';

test('maps the NIER normal range to the cycle temperature scale', () => {
  assert.equal(temperatureFromIndex(80), 0);
  assert.equal(temperatureFromIndex(100), 50);
  assert.equal(temperatureFromIndex(120), 100);
  assert.equal(temperatureFromIndex(70), 0);
  assert.equal(temperatureFromIndex(130), 100);
});

test('keeps a neutral composite at 50 when each input is neutral', () => {
  assert.equal(scoreComposite({
    sentiment: 100,
    gdpGrowth: 0,
    unemployment: 8,
    unemploymentAverage: 8,
    cpif: 2,
    policyRateChange: 0,
  }), 50);
});

test('rewards easing policy pressure and lower unemployment', () => {
  const baseline = {
    sentiment: 100,
    gdpGrowth: 0,
    unemployment: 8,
    unemploymentAverage: 8,
    cpif: 2,
    policyRateChange: 0,
  };
  assert.ok(scoreComposite({ ...baseline, policyRateChange: -0.25 }) > scoreComposite(baseline));
  assert.ok(scoreComposite({ ...baseline, unemployment: 7 }) > scoreComposite(baseline));
});
