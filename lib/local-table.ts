import { z } from 'zod';
import { recordSchema, type Entry } from './atlas';
import { defaultColumns, layoutSchema, leaves, valueFor, type Layout } from './columns';
import { norm, planImport } from './csv-import';
import initialRecords from './initial-records.json';

export const tableStorageKey = 'tablia.table.v1';
const stateSchema = z.object({
  entries: recordSchema.array(),
  layout: layoutSchema,
  revision: z.number().int().nonnegative(),
});

const studyFamilies = [
  { names: ['familia neorromanista'], marks: ['caracteristica juridica>derecho romano', 'caracteristica juridica>tradicion germanica'] },
  { names: ['common law o familia anglosajona', 'common law / anglosajona'], marks: ['caracteristica juridica>derecho jurisprudencial'] },
  { names: ['sistemas religiosos'], marks: ['caracteristica juridica>relaciones humanas'] },
  { names: ['familia mixta o hibrida', 'familia mixta / hibrida'], marks: ['sistema juridico>amalgama de tradiciones'] },
  { names: ['familia socialista historica', 'familia socialista'], marks: ['sistema juridico>tradicion socialista'] },
];

const studyFields = {
  'tipo': 'type',
  'origen': 'origin',
  'antecedentes e influencias': 'influences',
  'caracter juridico predominante': 'character',
  'fuentes del derecho': 'sources',
  'paises o ejemplos': 'countries',
  'paises / ejemplos': 'countries',
  'sistema juridico o legado': 'legacy',
} as const;

export function readTable() {
  const saved = localStorage.getItem(tableStorageKey);
  const state = stateSchema.parse(saved === null ? {
    entries: initialRecords,
    layout: {columns: defaultColumns, vertical: false, revision: 0},
    revision: 0,
  } : JSON.parse(saved));
  const columns = leaves(state.layout.columns);
  for (const entry of state.entries) {
    if (entry.kind !== 'family') continue;
    const index = studyFamilies.findIndex(family => family.names.includes(norm(entry.name)));
    if (index === -1) continue;
    const summary = initialRecords[index];
    for (const column of columns) {
      const current = valueFor(entry, column).trim();
      if (current && norm(current) !== 'por completar') continue;
      const label = norm(column.label);
      const field = column.field ?? (Object.hasOwn(studyFields, label) ? studyFields[label as keyof typeof studyFields] : undefined);
      if (column.input === 'checkbox') {
        const path = column.path.map(norm).join('>');
        if (!column.field && studyFamilies[index].marks.includes(path)) entry.cells[column.id] = 'true';
      } else if (field && field !== 'name' && field !== 'chapter') {
        if (column.field) entry[column.field] = summary[field];
        else entry.cells[column.id] = summary[field];
      }
    }
  }
  return state;
}

type TableState = ReturnType<typeof readTable>;

async function updateTable<T>(update: (state: TableState) => T) {
  const save = () => {
    const state = readTable();
    const result = update(state);
    localStorage.setItem(tableStorageKey, JSON.stringify({...state, revision: state.revision + 1}));
    return result;
  };
  return navigator.locks ? navigator.locks.request(tableStorageKey, save) : save();
}

export function saveRecord(entry: Entry) {
  return updateTable(state => {
    const record = recordSchema.parse(entry);
    const parent = state.entries.find(item => item.id === record.parent);
    const current = state.entries.find(item => item.id === record.id);
    if (record.kind === 'family' && record.parent) throw new Error('Una familia principal no puede tener otra familia como superior.');
    if (record.kind === 'related' && (!parent || parent.kind !== 'family' || parent.id === record.id)) {
      throw new Error('Selecciona una familia principal válida.');
    }
    if (record.kind === 'family' && /^(ley de las xii tablas|ley hortensia|corpus iuris civilis|monarquía romana|república romana|principado|imperio absoluto|compilación de justiniano)$/i.test(record.name)) {
      throw new Error('Clasifica esta etapa o antecedente como registro relacionado.');
    }
    if (current?.kind !== record.kind && state.entries.some(item => item.parent === record.id)) {
      throw new Error('Reasigna primero los registros vinculados para cambiar este nivel.');
    }
    state.entries = [...state.entries.filter(item => item.id !== record.id), record];
  });
}

export function deleteRecord(id: string) {
  return updateTable(state => {
    if (state.entries.some(item => item.parent === id)) {
      throw new Error('Reasigna o elimina primero los registros vinculados.');
    }
    state.entries = state.entries.filter(item => item.id !== id);
  });
}

export function saveLayout(layout: Layout) {
  return updateTable(state => {
    if (layout.revision !== state.layout.revision) {
      throw new Error('Los encabezados cambiaron en otra pestaña. Recarga la tabla e intenta de nuevo.');
    }
    state.layout = layoutSchema.parse({...layout, revision: layout.revision + 1});
    return state.layout;
  });
}

export function previewImport(csv: string, chapter: string, mode: 'merge' | 'add') {
  const state = readTable();
  return {...planImport(csv, state.entries, state.layout, chapter, mode), revision: state.revision};
}

export function commitImport(csv: string, chapter: string, mode: 'merge' | 'add', revision: number) {
  return updateTable(state => {
    if (state.revision !== revision) throw new Error('La tabla cambió. Genera otra vista previa antes de importar.');
    const plan = planImport(csv, state.entries, state.layout, chapter, mode);
    const records = new Map(state.entries.map(entry => [entry.id, entry]));
    for (const entry of plan.records) records.set(entry.id, entry);
    state.entries = Array.from(records.values());
    if (JSON.stringify(plan.layout.columns) !== JSON.stringify(state.layout.columns)) {
      state.layout = {...plan.layout, revision: state.layout.revision + 1};
    }
    return plan;
  });
}
