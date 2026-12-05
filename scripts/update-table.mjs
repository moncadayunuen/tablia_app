import { build } from 'esbuild';

const files = process.argv.slice(2);
if (!files.length) {
  console.error('Uso: npm run data:update -- archivo1.csv archivo2.csv');
  process.exit(1);
}

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: 'ts',
    contents: `
      import { readFileSync, writeFileSync } from 'node:fs';
      import { planImport } from './lib/csv-import';
      import { defaultColumns, type Layout } from './lib/columns';
      import { recordSchema } from './lib/atlas';
      import base from './lib/initial-records.json';

      const records = new Map(recordSchema.array().parse(base).map(record => [record.id, record]));
      let layout: Layout = { columns: defaultColumns, vertical: false, revision: 0 };
      for (const file of ${JSON.stringify(files)}) {
        const plan = planImport(readFileSync(file, 'utf8'), Array.from(records.values()), layout);
        for (const record of plan.records) records.set(record.id, record);
        layout = plan.layout;
      }

      writeFileSync('lib/published-table.json', JSON.stringify({ entries: Array.from(records.values()), layout }, null, 2) + '\\n');
      console.log('Guardados ' + records.size + ' registros como parte del proyecto.');
    `,
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});

await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
