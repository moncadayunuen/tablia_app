"use client";

import { useEffect, useState, type CSSProperties } from 'react';
import { Check, CornerDownRight, Download, Maximize, Minimize, Upload } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { Table, TableHeader, TableHead, TableRow, TableBody, TableCell } from '@/components/ui/table';
import CSVImporter from '@/components/csv-importer';
import { defaultAppearance, ink } from '@/lib/appearance';
import { csvRows, groupRows, groupSpan, headerRows, leaves, valueFor, type Column, type Leaf } from '@/lib/columns';
import { readTable, tableStorageKey } from '@/lib/local-table';
import type { Entry } from '@/lib/atlas';

const hiddenHeadings = new Set([
  'capitulo',
  'orden de importancia',
  'integracion de lagunas',
  'costumbre condicionada',
  'costumbre condiconada',
  'propiedad y economia',
  'periodo',
  'referencia del capitulo',
  'ano',
  'fecha',
  'enfoque',
  'recepcion',
  'profesion juridica',
]);

function visibleColumns(columns: Column[]): Column[] {
  let reachedEnd = false;
  function visit(nodes: Column[]): Column[] {
    const visible: Column[] = [];
    for (const column of nodes) {
      if (reachedEnd) break;
      if (column.field === 'chapter') continue;
      const label = column.label.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (column.field !== 'name' && /\bjusticia indigena\b/.test(label)) {
        reachedEnd = true;
        break;
      }
      const children = column.children ? visit(column.children) : undefined;
      if (column.field !== 'name' && (hiddenHeadings.has(label) || /\borganizacion politica\b/.test(label))) continue;
      if (!children) visible.push(column);
      else if (children.length) visible.push({ ...column, children });
    }
    return visible;
  }
  return visit(columns);
}

function compareEntries(a: Entry, b: Entry) {
  return a.order - b.order || a.name.localeCompare(b.name, 'es');
}

function CellValue({ entry, column }: { entry: Entry; column: Leaf }) {
  const value = valueFor(entry, column);
  if (column.input === 'checkbox') {
    return (
      <div className="matrix-check">
        {value === 'true' && <span className="matrix-mark" role="img" aria-label="Sí"><Check size={14} /></span>}
        {value === 'false' && <span className="matrix-mark" role="img" aria-label="No" />}
        {value && value !== 'true' && value !== 'false' && <small>{value}</small>}
      </div>
    );
  }
  if (!value.trim() || value.trim().toLowerCase() === 'por completar') {
    return <span className="missing">-</span>;
  }
  if (column.field === 'type') {
    return <span className="badge">{value}</span>;
  }
  return <span className="cell-text">{value}</span>;
}

export default function ComparisonView({ showCSV = false }: { showCSV?: boolean }) {
  const [importing, setImporting] = useState(false);
  const [table, setTable] = useState<ReturnType<typeof readTable> | null>(null);
  const [error, setError] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenAvailable, setFullscreenAvailable] = useState(false);

  function load() {
    try {
      setTable(readTable());
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo abrir la tabla.');
    }
  }

  useEffect(() => {
    const syncFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    const frame = requestAnimationFrame(() => {
      load();
      setFullscreenAvailable(Boolean(document.fullscreenEnabled));
      syncFullscreen();
    });
    const onStorage = (event: StorageEvent) => {
      if (event.key === tableStorageKey || event.key === null) load();
    };
    window.addEventListener('storage', onStorage);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('fullscreenchange', syncFullscreen);
    };
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      toast.error('El navegador no pudo cambiar el modo de pantalla completa.');
    }
  }

  const appearance = { ...defaultAppearance, ...table?.layout.appearance };
  const columnTree = visibleColumns(table?.layout.columns ?? []);
  const columns = leaves(columnTree);
  const headings = headerRows(columnTree);
  const entries = table?.entries.slice().sort(compareEntries) ?? [];
  const rows = groupRows(entries.filter(entry => entry.kind === 'family').flatMap(family => [
    family,
    ...entries.filter(entry => entry.kind === 'related' && entry.parent === family.id),
  ]));
  const hasGroups = rows.some(entry => entry.rowGroup);
  const columnWidths = columns.map(column => {
    if (column.field === 'type' || column.label.trim().toLowerCase() === 'tipo') return 280;
    if (column.field === 'name') return 220;
    if (column.field === 'countries') return 240;
    return column.input === 'checkbox' ? 58 : 200;
  });
  const groupWidth = hasGroups ? 280 : 0;
  const width = columnWidths.reduce((total, value) => total + value, groupWidth);
  const printWidths = columns.map((column, index) => column.field === 'countries' ? 255 : columnWidths[index]);
  const printWidth = printWidths.reduce((total, value) => total + value, groupWidth);
  const columnStyle = (value: number, printedValue = value) => ({
    width: `${value / width * 100}%`,
    '--print-column-width': `${printedValue / printWidth * 100}%`,
  }) as CSSProperties;
  const tableStyle = {
    '--table-font': appearance.font,
    '--table-size': `${appearance.size}px`,
    '--table-pad': `${appearance.padding}px`,
    '--table-head': appearance.header,
    '--table-accent': appearance.accent,
    '--head-ink': ink(appearance.header),
    '--accent-ink': ink(appearance.accent),
    '--table-align': appearance.align,
    '--table-border': appearance.borders ? '1px solid #dfe4e9' : '0',
    '--print-scale': Math.min(1, 1495 / Math.max(width, printWidth, 1)),
  } as CSSProperties;

  function downloadCSV() {
    const cells = csvRows(rows, columnTree, entries.filter(entry => entry.kind === 'family'));
    const csv = cells.map(row => row.map(value => {
      const safeValue = /^[=+\-@\t\r\n]/.test(value) ? "'" + value : value;
      return '"' + safeValue.replaceAll('"', '""') + '"';
    }).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tabla-comparativa-completa.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main className="table-view">
      <Toaster richColors position="bottom-right" />
      <div className="view-heading">
        <h1 id="comparison-title">{appearance.title}</h1>
        <div className="table-controls">
          <button className="outline" type="button" disabled={!fullscreenAvailable} onClick={() => void toggleFullscreen()}>
            {fullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
            {fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
          </button>
          {showCSV && <>
            <button className="outline" type="button" disabled={!table || !!error} onClick={() => setImporting(true)}>
              <Upload size={16} />Importar CSV
            </button>
            <button className="outline" type="button" disabled={!rows.length || !!error} onClick={downloadCSV}>
              <Download size={16} />Descargar CSV
            </button>
          </>}
        </div>
      </div>
      <section className="panel" aria-labelledby="comparison-title" style={tableStyle}>
        {error ? <p className="empty" role="alert">{error}</p> : !table ? (
          <p className="empty" role="status">Cargando tabla…</p>
        ) : (
          <>
            <Table className={`comparison-table ${table.layout.vertical ? 'vertical-headers' : ''}`} style={{ minWidth: width }}>
              <colgroup>
                {hasGroups && <col style={columnStyle(groupWidth)} />}
                {columns.map((column, index) => <col key={column.id} style={columnStyle(columnWidths[index], printWidths[index])} />)}
              </colgroup>
              <TableHeader>
                {headings.map((row, index) => (
                  <TableRow key={index}>
                    {index === 0 && hasGroups && <TableHead rowSpan={headings.length} scope="col">Grupo de filas</TableHead>}
                    {row.map(({ column, colSpan, rowSpan, level }) => (
                      <TableHead
                        key={column.id}
                        id={`heading-${column.id}`}
                        colSpan={colSpan}
                        rowSpan={rowSpan}
                        scope={column.children ? 'colgroup' : 'col'}
                        className={`${column.children ? 'group-header' : level > 0 ? 'sub-header' : ''} ${column.field === 'name' ? 'identifier' : ''}`}
                      >
                        <span>{column.label}</span>
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {rows.map((entry, index) => {
                  const span = hasGroups ? groupSpan(rows, index) : 0;
                  return (
                    <TableRow key={entry.id} className={entry.kind === 'related' ? 'related' : 'family'}>
                      {span > 0 && (
                        <TableCell className="row-group" rowSpan={span}>
                          <span className="cell-text">{entry.rowGroup || '-'}</span>
                        </TableCell>
                      )}
                      <TableCell className="record-identifier" headers={`heading-${columns[0].id}`}>
                        <div className="name-cell">
                          {entry.kind === 'related' && <CornerDownRight className="branch" size={16} aria-hidden="true" />}
                          <span className="record-name">{entry.name}</span>
                        </div>
                      </TableCell>
                      {columns.slice(1).map(column => (
                        <TableCell key={column.id} headers={column.headerIds.map(id => `heading-${id}`).join(' ')}>
                          <CellValue entry={entry} column={column} />
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {!rows.length && <p className="empty">Todavía no hay registros.</p>}
          </>
        )}
      </section>
      {showCSV && importing && <CSVImporter onClose={() => setImporting(false)} onImported={() => {
        setImporting(false);
        load();
      }} />}
    </main>
  );
}
