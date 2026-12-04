import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { commitImport, deleteRecord, previewImport, readTable, saveLayout, saveRecord } from '../lib/local-table';

beforeEach(() => {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { locks: { request: async (_key: string, run: () => unknown) => run() } },
  });
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value) },
  });
});

test('starts with the study records and persists edits, columns and deletion', async () => {
  const initial = readTable();
  assert.equal(initial.entries.length, 5);
  assert.ok(initial.entries.every(entry => entry.origin));
  const [record] = initial.entries;
  await saveRecord({...record, chapter: '1'});
  assert.equal(readTable().entries.find(entry => entry.id === record.id)?.chapter, '1');
  await saveLayout({...initial.layout, vertical: true});
  assert.equal(readTable().layout.vertical, true);
  await assert.rejects(saveLayout(initial.layout), /cambiaron/);
  await deleteRecord(record.id);
  assert.equal(readTable().entries.length, 4);
});

test('CSV preview leaves storage intact and an old preview cannot overwrite edits', async () => {
  const csv = 'Sistema analizado,Rasgos > Ejemplo [casilla]\nFamilia de prueba,Sí';
  const preview = previewImport(csv, '', 'merge');
  assert.equal(preview.added, 1);
  const original = readTable();
  await saveRecord({...original.entries[0], chapter: '1'});
  await assert.rejects(commitImport(csv, '', 'merge', preview.revision), /cambió/);
  assert.equal(readTable().entries.length, original.entries.length);
  const fresh = previewImport(csv, '', 'merge');
  await commitImport(csv, '', 'merge', fresh.revision);
  assert.equal(readTable().entries.length, 6);
  assert.equal(readTable().layout.revision, 1);
});

test('fills known study cells and preserves values already captured', async () => {
  const [family] = readTable().entries;
  await saveRecord({...family, origin: 'Por completar', cells: {germanic: 'false', examples: 'México'}});
  const {layout} = readTable();
  await saveLayout({...layout, columns: [
    layout.columns[0],
    {id: 'traits', label: 'Característica jurídica', children: [
      {id: 'roman', label: 'Derecho romano', input: 'checkbox'},
      {id: 'germanic', label: 'Tradición germánica', input: 'checkbox'},
    ]},
    {id: 'examples', label: 'Países / ejemplos'},
    {id: 'other', label: 'Notas del curso'},
    ...layout.columns.slice(1),
  ]});
  const records = readTable().entries;
  const updated = records.find(entry => entry.id === family.id)!;
  assert.equal(updated.origin, family.origin);
  assert.equal(updated.cells.roman, 'true');
  assert.equal(updated.cells.germanic, 'false');
  assert.equal(updated.cells.examples, 'México');
  assert.equal(updated.cells.other, undefined);
  assert.equal(records.find(entry => entry.id === 'family-4')?.cells.examples, records.find(entry => entry.id === 'family-4')?.countries);
});
