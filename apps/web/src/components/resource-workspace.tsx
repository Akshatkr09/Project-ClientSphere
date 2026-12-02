'use client';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';

type Field = { name: string; label: string; required?: boolean; type?: 'text'|'email'|'tel'|'date'|'number'|'textarea'|'select'; options?: string[]; placeholder?: string };
type Column = { key: string; label: string };
type Props = { resource: string; title: string; description: string; fields: Field[]; columns: Column[]; empty: string };
const human = (value: unknown) => {
  if (value === null || value === undefined || value === '') return '—';
  if (Array.isArray(value)) return value.map(entry => {
    if (entry && typeof entry === 'object') {
      const record = entry as Record<string, unknown>;
      const nested = (record.company ?? record.contact) as Record<string, unknown> | undefined;
      if (nested) return [nested.name, nested.firstName, nested.lastName].filter(Boolean).join(' ');
    }
    return String(entry);
  }).filter(Boolean).join(', ') || '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};
const inputValue = (field: Field, item?: Record<string, unknown>) => {
  const raw = item?.[field.name];
  if (raw === null || raw === undefined) return '';
  if (field.type === 'date' && typeof raw === 'string') return raw.slice(0, 10);
  return String(raw);
};
export function ResourceWorkspace({ resource, title, description, fields, columns, empty }: Props) {
  const [items,setItems]=useState<Record<string,unknown>[]>([]);
  const [query,setQuery]=useState(''); const [search,setSearch]=useState('');
  const [loading,setLoading]=useState(true); const [saving,setSaving]=useState(false);
  const [error,setError]=useState(''); const [notice,setNotice]=useState('');
  const [modal,setModal]=useState(false); const [editing,setEditing]=useState<Record<string,unknown>|null>(null);
  const [values,setValues]=useState<Record<string,string>>({});
  const load=useCallback(async(term='')=>{
    setLoading(true);setError('');
    try{
      const suffix=term?`?search=${encodeURIComponent(term)}`:'';
      const response=await fetch(`/api/crm/${resource}${suffix}`,{cache:'no-store'});
      const payload=await response.json();
      if(!response.ok)throw new Error(payload.error?.message??payload.error??`Could not load ${title.toLowerCase()}.`);
      setItems(Array.isArray(payload.data)?payload.data:[]);
    }catch(e){setError(e instanceof Error?e.message:'Something went wrong.');}
    finally{setLoading(false);}
  },[resource,title]);
  useEffect(()=>{void load();},[load]);
  function openCreate(){setEditing(null);setValues({});setError('');setModal(true);}
  function openEdit(item:Record<string,unknown>){setEditing(item);setValues(Object.fromEntries(fields.map(f=>[f.name,inputValue(f,item)])));setError('');setModal(true);}
  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setSaving(true);setError('');setNotice('');
    const body:Record<string,unknown>={};
    for(const field of fields){
      const raw=values[field.name]?.trim()??'';
      if(raw!==''){
        if(field.type==='number')body[field.name]=Number(raw);
        else if(field.type==='date')body[field.name]=new Date(`${raw}T00:00:00.000Z`).toISOString();
        else if(field.name==='website'&&!/^https?:\/\//i.test(raw))body[field.name]=`https://${raw}`;
        else body[field.name]=raw;
      } else if(editing && ['email','phone','title','website','industry','description','notes'].includes(field.name)) body[field.name]=field.name==='dueAt'?null:'';
    }
    try{
      const response=await fetch(`/api/crm/${resource}${editing?`/${editing.id}`:''}`,{
        method:editing?'PATCH':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
      });
      const payload=response.status===204?null:await response.json().catch(()=>null);
      if(!response.ok)throw new Error(payload?.error?.message??payload?.error??'Could not save this record. Check the fields and try again.');
      setModal(false);setEditing(null);setValues({});
      setNotice(`${title.slice(0,-1)||title} ${editing?'updated':'created'} successfully.`);
      await load(search);
    }catch(e){setError(e instanceof Error?e.message:'Unable to save this record.');}
    finally{setSaving(false);}
  }
  async function remove(item:Record<string,unknown>){
    const label=columns.length?human(item[columns[0].key]):'this record';
    if(!window.confirm(`Delete ${label}? This action cannot be undone.`))return;
    setError('');setNotice('');
    try{
      const response=await fetch(`/api/crm/${resource}/${item.id}`,{method:'DELETE'});
      const payload=response.status===204?null:await response.json().catch(()=>null);
      if(!response.ok)throw new Error(payload?.error?.message??payload?.error??'Could not delete this record.');
      setNotice('Record deleted successfully.');await load(search);
    }catch(e){setError(e instanceof Error?e.message:'Unable to delete this record.');}
  }
  function runSearch(event:FormEvent){event.preventDefault();setSearch(query.trim());void load(query.trim());}
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold text-slate-900">{title}</h1><p className="mt-1 text-sm text-slate-500">{description}</p></div><button onClick={openCreate} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"><Plus size={15}/> Add {title.endsWith('s')?title.slice(0,-1).toLowerCase():title.toLowerCase()}</button></div>
    {notice&&<div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{notice}</div>}
    {error&&!modal&&<div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</div>}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><form onSubmit={runSearch} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2"><Search size={15} className="text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} className="w-48 text-xs outline-none" placeholder={`Search ${title.toLowerCase()}…`}/><button type="submit" className="text-xs font-semibold text-blue-600">Search</button></form><button onClick={()=>void load(search)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50"><RefreshCw size={13}/> Refresh</button></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400"><tr>{columns.map(c=><th key={c.key} className="px-5 py-3 font-semibold">{c.label}</th>)}<th className="px-5 py-3 text-right font-semibold">Actions</th></tr></thead><tbody>
      {loading?<tr><td colSpan={columns.length+1} className="px-5 py-12 text-center text-xs text-slate-400">Loading {title.toLowerCase()}…</td></tr>:items.length===0?<tr><td colSpan={columns.length+1} className="px-5 py-12 text-center text-xs text-slate-400">{empty}</td></tr>:items.map((item,index)=><tr key={String(item.id??index)} className="border-t border-slate-100 text-xs">{columns.map((column,cell)=><td key={column.key} className={`px-5 py-4 ${cell===0?'font-semibold text-slate-800':'text-slate-600'}`}>{human(item[column.key])}</td>)}<td className="px-5 py-3"><div className="flex justify-end gap-1"><button onClick={()=>openEdit(item)} aria-label="Edit record" title="Edit" className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Pencil size={14}/></button><button onClick={()=>void remove(item)} aria-label="Delete record" title="Delete" className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700"><Trash2 size={14}/></button></div></td></tr>)}
      </tbody></table></div>
      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-[10px] text-slate-400"><span>{items.length} record{items.length===1?'':'s'} loaded · Live API data</span><span>Organization-scoped results</span></div>
    </section>
    {modal&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget&&!saving)setModal(false);}}><section role="dialog" aria-modal="true" aria-labelledby="resource-form-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><h2 id="resource-form-title" className="text-lg font-semibold text-slate-900">{editing?'Edit':'Add'} {title.endsWith('s')?title.slice(0,-1).toLowerCase():title.toLowerCase()}</h2><p className="mt-1 text-xs text-slate-500">Required fields are marked.</p></div><button onClick={()=>setModal(false)} disabled={saving} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X size={18}/></button></div>
      {error&&<p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      <form onSubmit={save} className="mt-6 grid gap-4 sm:grid-cols-2">{fields.map(field=><label key={field.name} className={field.type==='textarea'?'sm:col-span-2':''}><span className="text-xs font-medium text-slate-700">{field.label}{field.required?' *':''}</span>{field.type==='textarea'?<textarea required={field.required} value={values[field.name]??''} onChange={e=>setValues(v=>({...v,[field.name]:e.target.value}))} rows={3} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"/>:field.type==='select'?<select required={field.required} value={values[field.name]??''} onChange={e=>setValues(v=>({...v,[field.name]:e.target.value}))} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"><option value="">Select…</option>{field.options?.map(option=><option key={option} value={option}>{option}</option>)}</select>:<input required={field.required} type={field.type??'text'} placeholder={field.placeholder} value={values[field.name]??''} onChange={e=>setValues(v=>({...v,[field.name]:e.target.value}))} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"/>}</label>)}<div className="mt-2 flex justify-end gap-2 sm:col-span-2"><button type="button" disabled={saving} onClick={()=>setModal(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600">Cancel</button><button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60">{saving?'Saving…':editing?'Save changes':'Create record'}</button></div></form></section></div>}
  </div>;
}
