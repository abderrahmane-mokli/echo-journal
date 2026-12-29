import { useRef, useState } from 'react'
import { ArrowDownToLine, ArrowRight, BookOpen, Check, ChevronRight, CircleHelp, Feather, LockKeyhole, PenLine, Settings2, Sparkles, Upload, X } from 'lucide-react'
import { InkFigure } from './InkFigure'
import { analyzeResponse, nextPrompt, type UsedPrompt } from './engine/socraticEngine'
import { download, initialStore, loadStore, makeEntry, markdown, newDraft, readBackup, saveStore, turnFor, type SessionMode, type Store } from './storage'

type Page = 'today' | 'archive' | 'settings'
const modes: { id: SessionMode; label: string }[] = [
  { id: 'quick', label: 'Quick check-in' }, { id: 'morning', label: 'Morning' }, { id: 'evening', label: 'Evening' }
]
const remember = (used: UsedPrompt[], id: string, now: number) =>
  [...used.filter(u => now - u.at < 14 * 86400000), { id, at: now }]
function boot(): { store: Store; error: string } {
  try { return { store: loadStore(), error: '' } }
  catch { return { store: initialStore(), error: 'Your saved data could not be read. It has been left untouched.' } }
}
export default function App() {
  const [start] = useState(boot)
  const [store, setStore] = useState(start.store)
  const [blocked, setBlocked] = useState(!!start.error)
  const [notice, setNotice] = useState(start.error)
  const [page, setPage] = useState<Page>('today')
  const [expanded, setExpanded] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  const d = store.draft
  const commit = (next: Store) => {
    try { saveStore(next); setStore(next); setNotice(''); return true }
    catch { setNotice('Could not save locally. Storage may be full. Export a backup and free space before continuing.'); return false }
  }
  const changeAnswer = (answer: string) => {
    const next = { ...store, draft: { ...d, answer } }
    // Keep the current text visible even when storage is unavailable.
    try { saveStore(next); setNotice('') } catch { setNotice('Draft could not be saved locally. Copy your text before leaving.') }
    setStore(next)
  }
  const changeMode = (mode: SessionMode) => {
    if (mode === d.mode) return
    if ((d.answer.trim() || d.turns.length) && !window.confirm('Start a new reflection? Your current draft will be replaced.')) return
    const now = Date.now(), draft = newDraft(mode, store.used, now)
    commit({ ...store, draft, used: remember(store.used, draft.prompt.id, now) })
  }
  const advance = () => {
    if (!d.answer.trim()) return
    const turns = [...d.turns, turnFor(d)], now = Date.now()
    const recentPillars = store.entries.filter(e => now - Date.parse(e.date) < 3 * 86400000).flatMap(e => e.pillars)
    const next = nextPrompt(d.answer, d.turns, store.used, now, recentPillars)
    if (commit({ ...store, used: remember(store.used, next.id, now),
      draft: { ...d, prompt: next, route: next.mode, turns, answer: '' } }))
      requestAnimationFrame(() => editor.current?.focus())
  }
  const finish = () => {
    const turns = d.answer.trim() ? [...d.turns, turnFor(d)] : d.turns
    if (!turns.length) return
    const now = Date.now(), draft = newDraft(d.mode, store.used, now)
    if (commit({ ...store, entries: [makeEntry(turns), ...store.entries], draft,
      used: remember(store.used, draft.prompt.id, now) })) {
      setPage('archive'); setNotice('Reflection saved to your journal.')
    }
  }
  const importFile = async (f: File) => {
    try {
      const incoming = readBackup(await f.text())
      const ids = new Set(store.entries.map(e => e.id))
      const additions = incoming.entries.filter(e => { if (ids.has(e.id)) return false; ids.add(e.id); return true })
      if (commit({ ...store, entries: [...store.entries, ...additions].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)) }))
        setNotice(`Imported ${additions.length} new entries. Your current draft was kept.`)
    } catch { setNotice('Could not read this backup. Choose an Echo JSON or Markdown export.') }
  }
  const date = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())
  if (blocked) return <main className="recovery"><h1>Echo needs your attention</h1><p>{notice}</p>
    <button onClick={() => download('echo-recovery.json', localStorage.getItem('echo-journal-v1') ?? '', 'application/json')}>Download saved data</button>
    <button onClick={() => { if (window.confirm('Replace the unreadable local data with a new journal?')) {
      try { const fresh = initialStore(); saveStore(fresh); setStore(fresh); setBlocked(false); setNotice('') }
      catch { setNotice('Local storage is unavailable.') }
    } }}>Start a new journal</button></main>
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark" aria-hidden="true"><span/><span/><span/></span><span>echo<span className="brand-dot">.</span></span></div>
      <div className="side-label">WORKSPACE</div>
      <nav aria-label="Main navigation">
        {([
          ['today', PenLine, 'Today'], ['archive', BookOpen, 'Journal archive'], ['settings', Settings2, 'Settings']
        ] as const).map(([key, Icon, label]) => <button key={key} className={`nav-item ${page === key ? 'active' : ''}`}
          aria-current={page === key ? 'page' : undefined} onClick={() => { setPage(key); setNotice('') }}>
          <Icon size={20} strokeWidth={1.8} aria-hidden="true"/><span>{label}</span>
          {page === key && <ChevronRight className="nav-chevron" size={16} aria-hidden="true"/>}
        </button>)}
      </nav>
      <div className="side-bottom"><div className="privacy-icon"><LockKeyhole size={19}/></div>
        <div><strong>Private by design</strong><p>Stored on this device</p></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="crumb"><span>Echo journal</span><ChevronRight size={15}/><strong>{page === 'today' ? 'Today' : page === 'archive' ? 'Archive' : 'Settings'}</strong></div>
        <div className="local-badge"><span/> Local only</div></header>
      <div className="content">
        {notice && <div className="notice" role="status"><span>{notice}</span><button aria-label="Dismiss message" onClick={() => setNotice('')}><X size={18}/></button></div>}
        {page === 'today' && <>
          <div className="page-heading"><div className="eyebrow"><span className="tiny-line"/> DAILY JOURNAL</div>
            <h1>Daily reflection<span className="heading-dot">.</span></h1>
            <p>A little space to think things through.</p>
          </div>
          <div className="session-bar"><div className="mode-switch" aria-label="Reflection mode">
            {modes.map(m => <button key={m.id} aria-pressed={d.mode === m.id} className={d.mode === m.id ? 'selected' : ''}
              onClick={() => changeMode(m.id)}>{m.label}</button>)}
          </div><span className="date-label">{date}</span></div>
          <section className="reflection-card" aria-label="Guided reflection">
            <div className="prompt-panel">
              <div className="prompt-copy"><div className="prompt-label"><Sparkles size={15} aria-hidden="true"/>
                {d.route === 'opening' ? 'OPENING SPARK' : d.route === 'vertical' ? 'DIG DEEPER' : 'GO LATERAL'}</div>
                <h2>{d.prompt.text}</h2>
                <p>{d.route === 'opening' ? 'Start wherever you are. A thought, a feeling, a moment.' : 'Follow the thread at your own pace.'}</p>
              </div><InkFigure/>
            </div>
            <div className="writing-panel">
              {d.turns.length > 0 && <details className="previous"><summary>Previous responses ({d.turns.length})</summary>
                {d.turns.map((t, i) => <div key={i}><strong>{t.prompt}</strong><p>{t.answer}</p></div>)}</details>}
              <label htmlFor="answer"><PenLine size={17} aria-hidden="true"/> Your response</label>
              <textarea id="answer" ref={editor} value={d.answer} onChange={e => changeAnswer(e.target.value)}
                placeholder="Write what comes to mind…" maxLength={50000}/>
              <div className="write-footer"><span className="word-count">{analyzeResponse(d.answer).count} words</span>
                <div className="actions">{(d.turns.length > 0 || d.answer.trim()) &&
                  <button className="secondary" onClick={finish}><Check size={17}/> Finish & save</button>}
                  <button className="primary" disabled={!d.answer.trim()} onClick={advance}>Continue <ArrowRight size={18}/></button></div>
              </div>
            </div>
          </section>
          <div className="flow-note"><CircleHelp size={17} aria-hidden="true"/><span>Echo adapts the next question to your words. Finish whenever you’re ready.</span></div>
        </>}
        {page === 'archive' && <>
          <div className="page-heading"><div className="eyebrow"><span className="tiny-line"/> YOUR COLLECTION</div>
            <h1>Journal archive<span className="heading-dot">.</span></h1><p>Return to the thoughts you’ve saved.</p></div>
          {!store.entries.length && <div className="empty"><BookOpen size={30}/><h2>No entries yet</h2><p>Your finished reflections will appear here.</p>
            <button className="primary" onClick={() => setPage('today')}>Go to today <ArrowRight size={18}/></button></div>}
          <div className="entry-list">{store.entries.map(e => <article className="entry" key={e.id}>
            <div className="entry-date">{new Date(e.date).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })}</div>
            <h2>{e.core || 'Reflection'}</h2><div className="tags">{[...e.pillars, ...e.mood].map((tag, i) => <span key={i}>{tag}</span>)}</div>
            <button className="text-button" onClick={() => setExpanded(expanded === e.id ? null : e.id)}>{expanded === e.id ? 'Close entry' : 'Read entry'} <ChevronRight size={16}/></button>
            {expanded === e.id && <div className="entry-body">{e.turns.map((t, i) => <div key={i}><strong>{t.prompt}</strong><p>{t.answer}</p></div>)}
              <button className="secondary" onClick={() => { if (window.confirm('Delete this entry permanently?'))
                commit({ ...store, entries: store.entries.filter(item => item.id !== e.id) }) }}>Delete entry</button></div>}
          </article>)}</div>
        </>}
        {page === 'settings' && <>
          <div className="page-heading"><div className="eyebrow"><span className="tiny-line"/> DEVICE SETTINGS</div>
            <h1>Data & privacy<span className="heading-dot">.</span></h1><p>Your journal stays on this device.</p></div>
          <section className="settings-card"><h2>Export your journal</h2><p>Download a copy of your entries and draft. Keep backups somewhere safe.</p>
            <div className="actions"><button className="secondary" onClick={() => download('echo-journal.json', JSON.stringify(store, null, 2), 'application/json')}><ArrowDownToLine size={18}/> JSON</button>
              <button className="secondary" onClick={() => download('echo-journal.md', markdown(store), 'text/markdown')}><ArrowDownToLine size={18}/> Markdown</button></div></section>
          <section className="settings-card"><h2>Import a backup</h2><p>Merge entries from an Echo JSON or Markdown export. Existing entries and your current draft are kept.</p>
            <input ref={file} type="file" accept=".json,.md,application/json,text/markdown" hidden onChange={e => {
              const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = ''
            }}/><button className="secondary" onClick={() => file.current?.click()}><Upload size={18}/> Choose backup</button></section>
        </>}
      </div>
    </main>
  </div>
}
