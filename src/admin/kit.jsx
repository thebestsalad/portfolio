import React, { useEffect, useId, useState } from 'react'
import { supabase } from '../lib/supabase'

/*
  Admin building blocks. Every editor is a schema (a list of fields) rendered by <Form>.
  Field: { key, label, type, wide?, rows?, options?, folder?, accept?, of?, title?, hint? }
  Types: text | number | date | textarea | markdown | bool | select | image | file |
         strings (array of text) | list (array of objects, `of` = item schema) | object (nested `of`)
*/

export const INPUT =
  'w-full bg-well border border-line text-white px-3 py-2.5 text-[15px] tracking-normal font-sans placeholder:text-fg-5 focus:border-fg-4'
export const BTN = 'min-h-10 px-4 border font-bold text-sm cursor-pointer disabled:opacity-40 disabled:cursor-default'
export const BTN_PRIMARY = `${BTN} bg-white text-black border-white hover:opacity-85`
export const BTN_GHOST = `${BTN} bg-transparent text-white border-line-input hover:border-white`
export const BTN_RED = `${BTN} bg-red text-black border-red hover:opacity-85`
export const LABEL = 'font-mono text-[11px] tracking-[0.12em] text-fg-4 uppercase'

// Matches the bucket's allow-list (v3-security.sql). No SVG: it can carry script.
export const IMAGE_TYPES = 'image/jpeg,image/png,image/webp,image/gif,image/avif'

export const PROMPT = /\[[^\]]+\]/ // a writing prompt left in seeded copy

// ---------------- UPLOAD ----------------
async function uploadToStorage(file, folder) {
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `${folder}/${Date.now()}-${safe}`
  const { error } = await supabase.storage.from('media').upload(path, file, { upsert: false })
  if (error) throw error
  return supabase.storage.from('media').getPublicUrl(path).data.publicUrl
}

export function UploadButton({ folder, accept, onUploaded, label = 'Upload' }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  return (
    <span className="inline-flex items-center gap-2">
      <label className={`${BTN_GHOST} inline-flex items-center ${busy ? 'opacity-50 pointer-events-none' : ''}`}>
        {busy ? 'Uploading…' : label}
        <input
          type="file"
          accept={accept}
          className="sr-only"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (!f) return
            setBusy(true)
            setErr('')
            try {
              onUploaded(await uploadToStorage(f, folder), f.name)
            } catch (x) {
              setErr(x.message)
            } finally {
              setBusy(false)
              e.target.value = ''
            }
          }}
        />
      </label>
      {err && <span role="alert" className="font-mono text-xs text-red">{err}</span>}
    </span>
  )
}

// ---------------- FORM ----------------
export function Form({ schema, value, onChange }) {
  const v = value || {}
  return (
    <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))]">
      {schema.map((f) => (
        <Field key={f.key} f={f} v={v[f.key]} set={(x) => onChange({ ...v, [f.key]: x })} />
      ))}
    </div>
  )
}

const WIDE = ['textarea', 'markdown', 'strings', 'list', 'object', 'image', 'file']

function Field({ f, v, set }) {
  const id = useId()
  const wide = f.wide ?? WIDE.includes(f.type)
  const flagged = typeof v === 'string' && PROMPT.test(v)
  const head = (
    <span className="flex items-center gap-2">
      <span className={LABEL}>{f.label}</span>
      {flagged && <span className="font-mono text-[10px] px-1.5 border border-red text-red">PROMPT</span>}
    </span>
  )
  const wrap = (body, asLabel = true) => (
    <div className={wide ? 'col-span-full' : ''}>
      {asLabel ? (
        <label htmlFor={id} className="flex flex-col gap-1.5">
          {head}
          {body}
        </label>
      ) : (
        <div className="flex flex-col gap-1.5">
          {head}
          {body}
        </div>
      )}
      {f.hint && <p className="mt-1 mb-0 font-mono text-[11px] text-fg-5">{f.hint}</p>}
    </div>
  )

  switch (f.type) {
    case 'bool':
      return (
        <label className={`flex items-center gap-3 min-h-11 ${wide ? 'col-span-full' : ''}`}>
          <input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} className="w-[18px] h-[18px] accent-red" />
          <span className="text-[15px]">{f.label}</span>
        </label>
      )
    case 'select':
      return wrap(
        <select id={id} value={v ?? ''} onChange={(e) => set(e.target.value || null)} className={`${INPUT} font-mono text-sm`}>
          {(f.options || []).map((o) => {
            const [val, text] = Array.isArray(o) ? o : [o, o]
            return <option key={val} value={val}>{text}</option>
          })}
        </select>
      )
    case 'textarea':
    case 'markdown':
      return wrap(
        <textarea
          id={id}
          rows={f.rows || (f.type === 'markdown' ? 14 : 3)}
          value={v ?? ''}
          onChange={(e) => set(e.target.value)}
          className={`${INPUT} resize-y leading-[1.55] ${f.type === 'markdown' || f.mono ? 'font-mono text-[13px]' : ''}`}
        />
      )
    case 'image':
    case 'file':
      return wrap(
        <div className="flex flex-wrap items-center gap-3">
          {f.type === 'image' && v && <img src={v} alt="" className="w-20 h-14 object-cover border border-line" />}
          <input id={id} type="url" value={v ?? ''} onChange={(e) => set(e.target.value)} placeholder="https://… or upload" className={`${INPUT} flex-1 min-w-[200px] font-mono text-xs`} />
          <UploadButton folder={f.folder || 'site'} accept={f.accept || (f.type === 'image' ? IMAGE_TYPES : undefined)} onUploaded={(url) => set(url)} />
          {v && <button type="button" onClick={() => set('')} className={BTN_GHOST}>Clear</button>}
        </div>
      )
    case 'strings':
      return wrap(
        <ListEditor
          items={v || []}
          onChange={set}
          blank=""
          title={(s) => s}
          render={(s, put) =>
            f.rows > 1 ? (
              <textarea rows={f.rows} value={s} onChange={(e) => put(e.target.value)} className={`${INPUT} resize-y`} aria-label={f.label} />
            ) : (
              <input value={s} onChange={(e) => put(e.target.value)} className={INPUT} aria-label={f.label} />
            )
          }
          inline
        />,
        false
      )
    case 'list':
      return wrap(
        <ListEditor
          items={v || []}
          onChange={set}
          blank={{}}
          title={f.title}
          render={(item, put) => <Form schema={f.of} value={item} onChange={put} />}
        />,
        false
      )
    case 'object':
      return wrap(
        <fieldset className="m-0 border border-line p-4">
          <Form schema={f.of} value={v} onChange={set} />
        </fieldset>,
        false
      )
    default:
      return wrap(
        <input
          id={id}
          type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
          value={v ?? ''}
          onChange={(e) => set(f.type === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value || (f.type === 'date' ? null : ''))}
          className={`${INPUT} ${f.mono ? 'font-mono text-sm' : ''}`}
        />
      )
  }
}

// Array editor: reorder, remove, add. Object items collapse under a title.
function ListEditor({ items, onChange, blank, title, render, inline }) {
  const put = (i, x) => onChange(items.map((it, n) => (n === i ? x : it)))
  const move = (i, d) => {
    const next = [...items]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    onChange(next)
  }
  const tools = (i) => (
    <span className="flex gap-1 shrink-0">
      <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className={`${BTN_GHOST} px-2.5`}>↑</button>
      <button type="button" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)} className={`${BTN_GHOST} px-2.5`}>↓</button>
      <button type="button" aria-label="Remove" onClick={() => onChange(items.filter((_, n) => n !== i))} className={`${BTN_GHOST} px-2.5 hover:border-red hover:text-red`}>✕</button>
    </span>
  )
  return (
    <div className="flex flex-col gap-2">
      {items.map((it, i) =>
        inline ? (
          <div key={i} className="flex gap-2 items-start">
            <div className="flex-1">{render(it, (x) => put(i, x))}</div>
            {tools(i)}
          </div>
        ) : (
          <details key={i} className="border border-line bg-black" open={!title?.(it)}>
            <summary className="flex items-center justify-between gap-3 px-4 py-2.5 cursor-pointer list-none">
              <span className="font-mono text-xs text-fg-3 truncate">
                {String(i + 1).padStart(2, '0')} · {title?.(it) || 'New item'}
              </span>
              {tools(i)}
            </summary>
            <div className="p-4 border-t border-line">{render(it, (x) => put(i, x))}</div>
          </details>
        )
      )}
      <button type="button" onClick={() => onChange([...items, structuredClone(blank)])} className={`${BTN_GHOST} self-start border-dashed`}>
        + Add
      </button>
    </div>
  )
}

// ---------------- TABLE EDITOR ----------------
// List of rows on the left, the selected row's form on the right.
export function TableEditor({ table, title, schema, order = 'created_at', ascending = false, rowTitle, rowMeta, blank, prepare = (r) => r, publicPath, preview, initialId, publishable = true, fromJson, matchKeys = [] }) {
  const [rows, setRows] = useState(null)
  const [sel, setSel] = useState(null) // the row being edited (a draft copy)
  const [dirty, setDirty] = useState(false)
  const [msg, setMsg] = useState('')

  const load = (keepId) =>
    supabase
      .from(table)
      .select('*')
      .order(order, { ascending })
      .then(({ data, error }) => {
        if (error) return setMsg(error.message)
        setRows(data)
        const want = keepId ?? initialId
        if (want) setSel(data.find((r) => r.id === want) || null)
      })
  useEffect(() => {
    load()
  }, [table]) // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (r) => {
    if (dirty && !confirm('Discard unsaved changes?')) return
    setSel(r)
    setDirty(false)
    setMsg('')
  }

  const save = async () => {
    setMsg('Saving…')
    let prepared
    try {
      prepared = await prepare(sel) // may do work first, e.g. make a cover image
    } catch (e) {
      return setMsg(e.message)
    }
    const { id, created_at: _c, updated_at: _u, ...payload } = prepared
    const res = id
      ? await supabase.from(table).update(payload).eq('id', id).select().single()
      : await supabase.from(table).insert(payload).select().single()
    if (res.error) return setMsg(friendly(res.error))
    setDirty(false)
    setMsg(`Saved ${new Date().toLocaleTimeString()}`)
    await load(res.data.id)
  }

  // Import JSON: one object fills the form for review (an existing row with the same case no. or
  // slug is updated rather than duplicated); a list is added straight in as drafts.
  const importJson = async (file) => {
    if (!file || (dirty && !confirm('Discard unsaved changes?'))) return
    setMsg('')
    try {
      const parsed = JSON.parse(await file.text())
      const list = (Array.isArray(parsed) ? parsed : [parsed]).map(fromJson)
      if (!list.length) return setMsg('That file has no case files in it.')
      const existing = (r) => rows.find((x) => matchKeys.some((k) => r[k] && x[k] === r[k]))
      if (list.length === 1) {
        const r = list[0]
        const old = existing(r)
        const base = typeof blank === 'function' ? blank(rows) : { ...blank }
        setSel(old ? { ...old, ...r, id: old.id, published: old.published } : { ...base, ...r, [matchKeys[0]]: r[matchKeys[0]] || base[matchKeys[0]] })
        setDirty(true)
        return setMsg(old ? `Imported over “${rowTitle(old)}”. Review, then Save.` : 'Imported. Review, then Save.')
      }
      const fresh = list.filter((r) => !existing(r))
      if (!confirm(`Add ${fresh.length} new draft${fresh.length === 1 ? '' : 's'}?${fresh.length < list.length ? ` ${list.length - fresh.length} already exist and will be skipped.` : ''}`)) return
      let next = rows
      for (const r of fresh) {
        const base = typeof blank === 'function' ? blank(next) : { ...blank }
        const row = await prepare({ ...base, ...r, [matchKeys[0]]: r[matchKeys[0]] || base[matchKeys[0]] })
        const res = await supabase.from(table).insert(row).select().single()
        if (res.error) {
          setMsg(`Stopped at “${row.title}”: ${friendly(res.error)}`)
          return load()
        }
        next = [...next, res.data]
      }
      setMsg(`Added ${fresh.length} draft${fresh.length === 1 ? '' : 's'}.`)
      load()
    } catch (e) {
      setMsg(e instanceof SyntaxError ? 'That isn’t valid JSON.' : e.message)
    }
  }

  const remove = async () => {
    if (!sel.id || !confirm(`Delete “${rowTitle(sel)}”? This cannot be undone.`)) return
    const { error } = await supabase.from(table).delete().eq('id', sel.id)
    if (error) return setMsg(friendly(error))
    setSel(null)
    setDirty(false)
    load()
  }

  if (!rows) return <p className="p-4 md:p-8 font-mono text-xs text-fg-5">{msg || 'Loading…'}</p>

  return (
    <div className="flex flex-wrap min-h-[calc(100vh-67px)]">
      <section className={`w-full md:flex-[1_1_300px] md:max-w-[400px] md:border-r border-line ${sel ? 'hidden md:block' : ''}`}>
        <div className="flex justify-between items-center px-5 py-[18px] border-b border-line">
          <h2 className="m-0 display text-[22px] tracking-[-0.02em]">{title}</h2>
          <div className="flex gap-1.5">
            {fromJson && (
              <label className={`${BTN_GHOST} min-h-9 px-3 inline-flex items-center`} title="Import case files from a .json file">
                Import JSON
                <input
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={(e) => {
                    importJson(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </label>
            )}
            <button type="button" onClick={() => choose(typeof blank === 'function' ? blank(rows) : { ...blank })} className={`${BTN_PRIMARY} min-h-9 px-3`}>
              + New
            </button>
          </div>
        </div>
        {msg && !sel && <p role="status" className="m-0 px-5 py-3 border-b border-line font-mono text-xs text-fg-3">{msg}</p>}
        <ul className="m-0 p-0 list-none">
          {rows.map((r) => {
            const on = sel?.id === r.id
            return (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => choose(r)}
                  aria-current={on ? 'true' : undefined}
                  className={`w-full min-h-[58px] flex items-center gap-3 px-5 border-0 border-b border-line-soft text-left cursor-pointer ${on ? 'bg-white text-black' : 'bg-black text-white hover:bg-[#0F0F0F]'}`}
                >
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] font-bold truncate">{rowTitle(r) || 'Untitled'}</span>
                    {rowMeta && <span className="block font-mono text-[11px] opacity-60 truncate">{rowMeta(r)}</span>}
                  </span>
                  {publishable && (
                    <span className={`font-mono text-[10px] tracking-[0.1em] ${r.published ? (on ? 'text-black' : 'text-white') : 'text-red'}`}>
                      {r.published ? 'LIVE' : 'DRAFT'}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
          {!rows.length && <li className="px-5 py-6 font-mono text-xs text-fg-5">Nothing here yet.</li>}
        </ul>
      </section>

      <section className={`flex-[999_1_520px] min-w-0 px-4 md:px-8 py-7 ${sel ? '' : 'hidden md:block'}`}>
        {!sel ? (
          <p className="font-mono text-xs text-fg-5">Pick an item on the left, or create a new one.</p>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="sticky top-0 z-10 -mx-4 md:-mx-8 px-4 md:px-8 py-3 bg-black border-b border-line flex flex-wrap justify-between items-center gap-3">
              <div className="min-w-0 font-mono text-xs text-fg-4 tracking-[0.08em]">
                <button type="button" onClick={() => choose(null)} className={`${BTN_GHOST} md:hidden mr-3 font-mono text-xs`}>← All</button>
                {sel.id ? 'EDITING' : 'NEW'} · {rowTitle(sel) || 'Untitled'} {dirty && <span className="text-red">· unsaved</span>}
                {msg && <span className="ml-2 text-white">{msg}</span>}
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                {publishable && (
                  <label className="flex items-center gap-2 mr-2 text-sm">
                    <input
                      type="checkbox"
                      checked={!!sel.published}
                      onChange={(e) => {
                        setSel({ ...sel, published: e.target.checked })
                        setDirty(true)
                      }}
                      className="w-[18px] h-[18px] accent-red"
                    />
                    Published
                  </label>
                )}
                {publicPath && sel.id && sel.published && (
                  <a href={publicPath(sel)} target="_blank" rel="noreferrer" className={`${BTN_GHOST} inline-flex items-center`}>View ↗</a>
                )}
                {sel.id && <button type="button" onClick={remove} className={`${BTN_GHOST} hover:border-red hover:text-red`}>Delete</button>}
                <button type="button" onClick={save} disabled={!dirty} className={BTN_RED}>Save</button>
              </div>
            </div>
            <div className="flex flex-wrap gap-8">
              <div className="flex-[999_1_420px] min-w-0">
                <Form
                  schema={schema}
                  value={sel}
                  onChange={(x) => {
                    setSel(x)
                    setDirty(true)
                  }}
                />
              </div>
              {preview && <div className="flex-[1_1_280px] max-w-[360px]">{preview(sel)}</div>}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

// ---------------- SETTINGS EDITOR (one site_settings key) ----------------
export function SettingsEditor({ settingKey, title, schema, note, prepare = (v) => v }) {
  const [value, setValue] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    supabase
      .from('site_settings')
      .select('value')
      .eq('key', settingKey)
      .maybeSingle()
      .then(({ data, error }) => (error ? setMsg(error.message) : setValue(prepare(data?.value || {}))))
  }, [settingKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    const { error } = await supabase.from('site_settings').upsert({ key: settingKey, value, updated_at: new Date().toISOString() })
    if (error) return setMsg(friendly(error))
    setDirty(false)
    setMsg(`Saved ${new Date().toLocaleTimeString()}`)
  }

  if (!value) return <p className="p-4 md:p-8 font-mono text-xs text-fg-5">{msg || 'Loading…'}</p>
  return (
    <div className="px-4 md:px-8 py-7 flex flex-col gap-6 max-w-[1100px]">
      <div className="sticky top-0 z-10 -mx-4 md:-mx-8 px-4 md:px-8 py-3 bg-black border-b border-line flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="m-0 display text-[22px] tracking-[-0.02em]">{title}</h2>
          {note && <p className="m-0 mt-1 font-mono text-[11px] text-fg-5">{note}</p>}
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-fg-4">{dirty ? <span className="text-red">unsaved</span> : msg}</span>
          <button type="button" onClick={save} disabled={!dirty} className={BTN_RED}>Save</button>
        </div>
      </div>
      <Form
        schema={schema}
        value={value}
        onChange={(x) => {
          setValue(x)
          setDirty(true)
        }}
      />
    </div>
  )
}

// RLS rejections read as gibberish; say what actually happened.
function friendly(error) {
  if (/row-level security|permission denied|42501/i.test(`${error.message} ${error.code}`)) {
    return 'Not saved: this session isn’t allowed to write. Verify your 2FA code (Security) and try again.'
  }
  return error.message
}

// Small segmented control for sub-views inside a section.
export function SubTabs({ tabs, value, onChange }) {
  return (
    <div className="flex gap-1.5 px-4 md:px-8 pt-5 font-mono text-xs" role="tablist">
      {tabs.map(([k, label]) => (
        <button
          key={k}
          type="button"
          role="tab"
          aria-selected={k === value}
          onClick={() => onChange(k)}
          className={`min-h-10 px-4 border border-line-input cursor-pointer ${k === value ? 'bg-white text-black' : 'bg-transparent text-white hover:border-white'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
