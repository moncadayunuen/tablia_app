import { z } from 'zod';
import { recordSchema } from './atlas';
import { layoutSchema } from './columns';
import data from './published-table.json';

export const publishedTable = z.object({
  entries: recordSchema.array(),
  layout: layoutSchema,
}).parse(data);
