import assert from 'node:assert/strict';
import { test } from 'node:test';
import { publishedTable } from '../lib/published-table';

test('includes every study chapter and resolves all related entries', () => {
  const { entries } = publishedTable;
  assert.ok(entries.length >= 203);
  const chapters = new Set(entries.map(entry => entry.chapter));
  for (let chapter = 1; chapter <= 15; chapter++) assert.ok(chapters.has(String(chapter)));
  const familyIds = new Set(entries.filter(entry => entry.kind === 'family').map(entry => entry.id));
  assert.ok(entries.some(entry => entry.kind === 'family' && entry.name === 'Familia supranacional'));
  assert.ok(entries.every(entry => entry.kind === 'family' || (entry.parent && familyIds.has(entry.parent))));
});
