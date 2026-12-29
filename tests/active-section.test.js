import assert from 'node:assert/strict';
import test from 'node:test';
import { activeSection } from '../src/shell/active-section.js';

const desktopDocumentPositions = { overview:65, why:666, features:802, privacy:938, download:1074, faq:1213 };
function desktop(hash, scrollTop, maxScroll = 545) {
  const sections = Object.entries(desktopDocumentPositions).map(([id,y]) => ({
    id, top:y - scrollTop, scrollMargin:80,
  }));
  return activeSection(sections, {hash, scrollTop, maxScroll, headerBottom:65});
}

test('the explicit fragment distinguishes anchors with identical positions near the end', () => {
  for (const id of ['why','features','privacy','download','faq']) assert.equal(desktop('#'+id,545),id);
  assert.equal(desktop('#privacy',858,2000),'privacy');
});
test('manual scrolling takes precedence over a stale fragment', () => {
  assert.equal(desktop('#why',0),'overview');
  assert.equal(desktop('#why',240),'overview'); // Still in the hero.
  assert.equal(desktop('#faq',772,2000),'features');
  assert.equal(desktop('',545),'faq');
});
test('an absent or invalid fragment is determined from the visible section', () => {
  assert.equal(desktop('',0),'overview');
  assert.equal(desktop('#unknown',620,2000),'why');
  assert.equal(desktop('#main',620,2000),'why');
});
