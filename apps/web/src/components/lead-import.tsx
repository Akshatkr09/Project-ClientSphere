'use client';
import { ChangeEvent, useState } from 'react';
import { FileUp, RefreshCw } from 'lucide-react';
type Preview = { totalRows: number; validRows: number; duplicateRows: number; invalidRows: number; accepted: Record<string, unknown>[]; duplicates: { row: number; duplicateOfRow?: number; reason: string }[]; invalid: { row: number; errors: string }[] };
function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []; let row: string[] = []; let cell = ''; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch; }
    else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (quoted) throw new Error('CSV contains an unclosed quoted field.');
  if (cell.length || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row); }
  const headers = (rows.shift() ?? []).map(v => v.trim().toLowerCase().replace(/[ _-]/g, ''));
  const aliases: Record<string, string> = { firstname: 'firstName', lastname: 'lastName', email: 'email', phone: 'phone', company: 'companyName', companyname: 'companyName', source: 'source' };
  if (!headers.includes('firstname') || !headers.includes('lastname')) throw new Error('CSV must contain firstName and lastName columns.');
  return rows.filter(r => r.some(v => v.trim())).map(r => Object.fromEntries(headers.map((header, i) => [aliases[header] ?? header, r[i]?.trim() ?? '']).filter(([key]) => ['firstName','lastName','email','phone','companyName','source'].includes(String(key)))));
}
export function LeadImport() {
  const [rows, setRows] = useState<Record<string,string>[]>([]); const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  async function choose(event: ChangeEvent<HTMLInputElement>) {
    setError(''); setMessage(''); setPreview(null);
    const file = event.target.files?.[0]; if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) { setError('Choose a CSV file.'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('CSV must be 5 MB or smaller.'); return; }
    try { const parsed = parseCsv(await file.text()); if (!parsed.length) throw new Error('The CSV has no data rows.'); if (parsed.length > 5000) throw new Error('Maximum 5,000 rows per preview.'); setRows(parsed); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not read CSV.'); }
  }
  async function runPreview() {
    setBusy(true); setError(''); setMessage('');
    try { const response = await fetch('/api/crm/intelligence/leads/preview', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({rows}) }); const payload = await response.json(); if (!response.ok) throw new Error(payload.error?.message ?? payload.error ?? 'Preview failed.'); setPreview(payload.data); }
    catch (e) { setError(e instanceof Error ? e.message : 'Preview failed.'); } finally { setBusy(false); }
  }
  async function importAccepted() {
    if (!preview?.accepted.length) return;
    setBusy(true); setError(''); setMessage('');
    const accepted = preview.accepted.slice(0, 500).map(row => ({ firstName:row.firstName, lastName:row.lastName, email:row.email || undefined, phone:row.phone || undefined, companyName:row.companyName || undefined, source:row.source || 'IMPORT' }));
    try { const response = await fetch('/api/crm/imports/leads', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({rows:accepted}) }); const payload = await response.json(); if (!response.ok) throw new Error(payload.error?.message ?? payload.error ?? 'Import failed.'); setMessage(`Import complete: ${payload.data.created} created, ${payload.data.duplicateCount} duplicates skipped, ${payload.data.invalidCount} invalid.`); setRows([]); setPreview(null); }
    catch (e) { setError(e instanceof Error ? e.message : 'Import failed.'); } finally { setBusy(false); }
  }
  return <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600"><FileUp size={18}/></div><div><h2 className="text-sm font-semibold text-slate-900">Import leads from CSV</h2><p className="mt-1 text-xs text-slate-500">Preview validation, duplicate candidates, and explainable lead scores before import.</p></div></div>
    <div className="mt-4 flex flex-wrap items-center gap-3"><input type="file" accept=".csv,text/csv" onChange={choose} className="max-w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-700"/><button disabled={!rows.length || busy} onClick={() => void runPreview()} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2.5 text-xs font-semibold text-white disabled:opacity-50"><RefreshCw size={13}/>{busy ? 'Working…' : `Preview ${rows.length || ''} rows`}</button></div>
    {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}{message && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{message}</p>}
    {preview && <div className="mt-5 space-y-4"><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[['Rows',preview.totalRows],['Valid',preview.validRows],['Duplicates',preview.duplicateRows],['Invalid',preview.invalidRows]].map(([label,value])=><div key={String(label)} className="rounded-xl bg-slate-50 p-3"><div className="text-[10px] text-slate-500">{label}</div><div className="mt-1 text-lg font-semibold text-slate-900">{value}</div></div>)}</div>
      {preview.accepted.length > 0 && <div className="max-h-48 overflow-auto rounded-lg border border-slate-100"><table className="w-full text-left text-xs"><thead className="sticky top-0 bg-slate-50 text-slate-500"><tr><th className="px-3 py-2">Lead</th><th className="px-3 py-2">Company</th><th className="px-3 py-2">Score</th></tr></thead><tbody>{preview.accepted.slice(0,100).map((r,i)=><tr key={String(r.fingerprint ?? i)} className="border-t border-slate-100"><td className="px-3 py-2">{String(r.firstName ?? '')} {String(r.lastName ?? '')}</td><td className="px-3 py-2">{String(r.companyName ?? '—')}</td><td className="px-3 py-2 font-semibold">{String(r.score ?? '—')}/100</td></tr>)}</tbody></table></div>}
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[10px] text-slate-500">Import rechecks duplicates against current organization data; maximum 500 records per commit.</p><button disabled={!preview.accepted.length || busy} onClick={() => void importAccepted()} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{busy ? 'Importing…' : `Import ${Math.min(preview.accepted.length,500)} valid leads`}</button></div>
    </div>}
  </section>;
}
