import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const facts = JSON.parse(await readFile(new URL('../content/facts.json', import.meta.url), 'utf8'));

test('declares the four languages supported by the app', () => {
  assert.deepEqual(facts.languages, ['it', 'en', 'es', 'zh']);
});

test('defines the same valid colors for every theme', () => {
  const tokens = Object.keys(facts.themes.blue);
  assert.deepEqual(Object.keys(facts.themes), ['blue', 'black', 'white']);
  for (const theme of Object.values(facts.themes)) {
    assert.deepEqual(Object.keys(theme), tokens);
    for (const color of Object.values(theme)) assert.match(color, /^#[0-9A-F]{6}$/);
  }
});

test('download patterns select the right release assets', () => {
  const assets = ['SHA256SUMS', 'VoltManager-portable-1.0.502-win-x64.zip', 'VoltManagerSetup-1.0.502.exe', 'VoltManagerUpdateUiProtocol-v1.txt'];
  const pick = (pattern) => assets.filter((name) => new RegExp(pattern).test(name));
  assert.deepEqual(pick(facts.download.installerPattern), ['VoltManagerSetup-1.0.502.exe']);
  assert.deepEqual(pick(facts.download.portablePattern), ['VoltManager-portable-1.0.502-win-x64.zip']);
});
