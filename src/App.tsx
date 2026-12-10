import { useEffect, useMemo, useRef, useState } from 'react';
import { Home, Search, Users, Bookmark, UserRound, Settings, Plus, X, MessageCircle, WifiOff, MoreHorizontal } from 'lucide-react';
import { Avatar, Brand, EmptyState, FollowButton, Modal, ParodyBadge, RoastCard, Toast } from './components';
import { Composer } from './Composer';
import { SettingsPanel, SharePanel, ThreadPanel } from './Panels';
import { CATEGORIES, dailyPrompt, EDITORIAL, editorialFeed, editorialById, PERSONAS, personaById } from './data';
import { cleanText, generateRoast } from './engine';
import { decodeShare, quotePost } from './share';
import { KEY, parseState, loadState, persistState, toggle, withRoast } from './storage';
import type { AppState, Category, Roast } from './types';

type Page = 'home' | 'explore' | 'cast' | 'saved' | 'history';
type Overlay = { type: 'compose'; topic?: string; cast?: string[] } | { type: 'thread'; id: string } | { type: 'share'; roast: Roast } | { type: 'profile'; id: string } | null;
const NAV: { id: Page; label: string; icon: typeof Home }[] = [{ id: 'home', label: 'Home', icon: Home }, { id: 'explore', label: 'Explore', icon: Search }, { id: 'cast', label: 'Characters', icon: Users }, { id: 'saved', label: 'Bookmarks', icon: Bookmark }, { id: 'history', label: 'Your posts', icon: UserRound }];
const initial = loadState();
export default function App() {
  const [state, setState] = useState<AppState>(initial.state);
  const [page, setPage] = useState<Page>('home');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [tab, setTab] = useState<'you' | 'following'>('you');
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [draftError, setDraftError] = useState('');
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [settings, setSettings] = useState(false);
  const [toast, setToast] = useState(initial.warning ?? '');
  const [shared, setShared] = useState<Roast | null>(null);
  const [shareError, setShareError] = useState('');
  const [visible, setVisible] = useState(10);
  const [online, setOnline] = useState(navigator.onLine);
  const searchRef = useRef<HTMLInputElement>(null);
  const storageWarned = useRef(false);
  const notify = (s: string) => setToast(s);
  useEffect(() => { if (!persistState(state) && !storageWarned.current) { storageWarned.current = true; setToast('Storage is unavailable or full. Export a backup in Settings before leaving.'); } }, [state]);
  useEffect(() => { const sync = (e: StorageEvent) => { if (e.key === KEY && e.newValue) { try { setState(parseState(e.newValue)); } catch { /* Ignore malformed external updates. */ } } }; window.addEventListener('storage', sync); return () => window.removeEventListener('storage', sync); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 5000); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    function navigateHash() {
      const hash = location.hash.slice(1);
      if (hash.startsWith('share=')) { try { const r = decodeShare(hash.slice(6)); setShared(r); setOverlay({ type: 'thread', id: r.id }); setShareError(''); } catch (e) { setShareError((e as Error).message); } }
      else if (NAV.some(n => n.id === hash)) { setPage(hash as Page); setOverlay(null); }
    }
    navigateHash(); window.addEventListener('hashchange', navigateHash); return () => window.removeEventListener('hashchange', navigateHash);
  }, []);
  useEffect(() => { const listener = () => setOnline(navigator.onLine); window.addEventListener('online', listener); window.addEventListener('offline', listener); return () => { window.removeEventListener('online', listener); window.removeEventListener('offline', listener); }; }, []);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName) || (e.target as HTMLElement).isContentEditable || overlay || settings) return; if (e.key === '/') { e.preventDefault(); setPage('explore'); requestAnimationFrame(() => searchRef.current?.focus()); } if (e.key.toLowerCase() === 'n') setOverlay({ type: 'compose' }); };
    document.addEventListener('keydown', handler); return () => document.removeEventListener('keydown', handler);
  }, [overlay, settings]);
  useEffect(() => { setVisible(10); }, [page, category, query, tab]);
  function go(next: Page) { setPage(next); setQuery(''); setCategory('all'); setOverlay(null); setShareError(''); location.hash = next; window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function closeOverlay() { setOverlay(null); if (location.hash.startsWith('#share=')) history.replaceState(null, '', location.pathname + location.search + '#' + page); }
  function createRoast(r: Roast) { setState(s => withRoast(s, r)); setPage('history'); history.replaceState(null, '', location.pathname + location.search + '#history'); setDraft(''); setOverlay({ type: 'thread', id: r.id }); notify('Roast saved to Your posts.'); }
  function updateRoast(r: Roast) { setState(s => withRoast(s, r)); if (shared?.id === r.id) setShared(r); }
  const all = useMemo(() => { const ids = new Set(state.roasts.map(r => r.id)); return [...state.roasts, ...editorialFeed(state.saved).filter(r => !ids.has(r.id))]; }, [state.roasts, state.saved]);
  const matching = (r: Roast) => { const q = query.toLowerCase().trim(); return !q || [r.topic, ...r.posts.map(p => `${p.text} ${personaById(p.personaId).name}`)].some(v => v.toLowerCase().includes(q)); };
  const feed = useMemo(() => all.filter(r => {
    if (page === 'saved') return state.saved.includes(r.id) && matching(r);
    if (page === 'history') return state.roasts.some(x => x.id === r.id) && matching(r);
    if (/^editorial-\d+$/.test(r.id)) return false;
    if (state.hidden.includes(r.id)) return false;
    if (category !== 'all' && r.category !== category) return false;
    if (page === 'home' && tab === 'following' && !r.posts.some(p => state.following.includes(p.personaId))) return false;
    return matching(r);
  }), [all, state.saved, state.hidden, state.following, state.roasts, category, page, tab, query]);
  const selectedRoast = overlay?.type === 'thread' ? (shared?.id === overlay.id ? shared : null) ?? state.roasts.find(r => r.id === overlay.id) ?? editorialById(overlay.id) : null;
  function save(r: Roast) { if (!state.saved.includes(r.id) && state.saved.length >= 100) { notify('Your 100 bookmark slots are full. Unsave a roast or export a backup first.'); return; } setState(s => { const next = r.source !== 'editorial' || shared?.id === r.id ? withRoast(s, r) : s; return { ...next, saved: toggle(s.saved, r.id) }; }); notify(state.saved.includes(r.id) ? 'Bookmark removed.' : 'Added to Bookmarks.'); }
  function follow(id: string) { setState(s => ({ ...s, following: toggle(s.following, id) })); }
  const card = (r: Roast) => <RoastCard key={r.id} roast={r} saved={state.saved.includes(r.id)} liked={state.liked.includes(r.id)} clean={state.preferences.clean} onLike={() => setState(s => ({ ...s, liked: toggle(s.liked, r.id) }))} onSave={() => save(r)} onShare={() => setOverlay({ type: 'share', roast: r })} onOpen={() => setOverlay({ type: 'thread', id: r.id })} onProfile={id => setOverlay({ type: 'profile', id })} onHide={() => { setState(s => ({ ...s, hidden: [...new Set([...s.hidden, r.id])] })); notify('Hidden from the feed. Reset hidden posts at the bottom of the feed.'); }}/>;
  const daily = dailyPrompt();
  const characters = PERSONAS.filter(p => [p.name, p.handle, p.inspiration, p.bio].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
  function quickRoast() {
    try {
      const roast = generateRoast(draft, ['gordon', 'elon', 'taylor'], state.preferences.tone, Date.now(), state.preferences.clean, state.roasts.flatMap(r => r.posts.map(p => p.text)));
      setState(s => withRoast(s, roast));
      setDraft(''); setDraftError(''); setTab('you'); setQuery('');
      setOverlay({ type: 'thread', id: roast.id });
    } catch (e) { setDraftError((e as Error).message); }
  }
  const searchInput = <div className="search-box"><Search size={19}/><input ref={searchRef} type="search" placeholder="Search" aria-label="Search roasts and characters" value={query} onChange={e => setQuery(e.target.value)}/>{query && <button className="icon-button" aria-label="Clear search" onClick={() => setQuery('')}><X size={17}/></button>}</div>;

  return <><a className="skip-link" href="#main-content" onClick={e => { e.preventDefault(); document.getElementById('main-content')?.focus(); }}>Skip to content</a>
    <aside className="sidebar">
      <button className="brand-button" onClick={() => go('home')} aria-label="Heckle home"><Brand/></button>
      <nav aria-label="Main navigation">{NAV.map(({ id, label, icon: Icon }) => <button key={id} className={'nav-item ' + (page === id ? 'active' : '')} aria-current={page === id ? 'page' : undefined} onClick={() => go(id)} title={label}><Icon size={26} strokeWidth={page === id ? 2.4 : 1.8}/><span>{label}</span></button>)}<button className="nav-item" onClick={() => setSettings(true)} title="Settings"><Settings size={26} strokeWidth={1.8}/><span>Settings</span></button></nav>
      <button className="primary sidebar-roast" onClick={() => setOverlay({ type: 'compose' })}><Plus size={24}/><span>Roast</span></button>
      <button className="local-profile" onClick={() => setSettings(true)} aria-label="Your profile and settings"><span className="you-avatar">Y</span><span className="local-profile-text"><strong>You</strong><span>@guest</span></span><MoreHorizontal size={22}/></button>
    </aside>
    <div className="app-content"><div className="content-grid"><main id="main-content" tabIndex={-1}>
      <header className="timeline-header">
        <div className={'header-title ' + (page === 'home' ? 'home-title' : '')}><h1>{page === 'home' ? <Brand small/> : NAV.find(n => n.id === page)?.label}</h1><button className="icon-button mobile-settings" aria-label="Settings" onClick={() => setSettings(true)}><Settings size={21}/></button></div>
        {page === 'home' && <div className="feed-tabs" aria-label="Timeline"><button className={tab === 'you' ? 'active' : ''} aria-pressed={tab === 'you'} onClick={() => setTab('you')}><span>For you</span></button><button className={tab === 'following' ? 'active' : ''} aria-pressed={tab === 'following'} onClick={() => setTab('following')}><span>Following</span></button></div>}
        {page === 'explore' && <div className="explore-search">{searchInput}</div>}
      </header>
      {!online && <div className="offline-note"><WifiOff size={16}/>You’re offline. Instant mode still works in this open tab.</div>}
      {shareError && <div className="error-banner" role="alert"><p>{shareError}</p><button className="text-button" onClick={() => { setShareError(''); go('home'); }}>Back to Home</button></div>}
      {page === 'home' && <section className="inline-composer" aria-label="Create a roast"><span className="you-avatar">Y</span><div className="inline-composer-body"><textarea aria-label="What needs roasting?" placeholder="What needs roasting?" rows={2} maxLength={500} value={draft} onChange={e => { setDraft(e.target.value); setDraftError(''); }} onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && draft.trim()) { e.preventDefault(); quickRoast(); } }}/><div className="inline-compose-footer"><button className="compose-options" onClick={() => setOverlay({ type: 'compose', topic: draft })}><Users size={18}/><span>Choose characters</span></button><span className="draft-count">{draft.length > 400 ? 500 - draft.length : ''}</span><button className="primary" onClick={quickRoast} disabled={!draft.trim()}>Roast</button></div>{draftError && <p className="form-error" role="alert">{draftError}</p>}</div></section>}
      {page === 'explore' && <div className="category-pills" aria-label="Filter by topic">{CATEGORIES.map(c => <button key={c.id} className={category === c.id ? 'active' : ''} onClick={() => setCategory(c.id)} aria-pressed={category === c.id}>{c.name}</button>)}</div>}
      {page === 'cast' ? <><p className="page-note">Fictional parody accounts. Follow your favorites to build your timeline.</p><div className="cast-list">{characters.map(p => <article className="persona-row" key={p.id}><button className="avatar-button" aria-label={'View ' + p.name} onClick={() => setOverlay({ type: 'profile', id: p.id })}><Avatar persona={p} size={48}/></button><div className="persona-row-body"><div className="row-between"><div><button className="persona-name" onClick={() => setOverlay({ type: 'profile', id: p.id })}>{p.name}</button><span className="persona-handle">@{p.handle}</span></div><FollowButton following={state.following.includes(p.id)} onClick={() => follow(p.id)}/></div><p>{p.bio}</p><button className="text-button" onClick={() => setOverlay({ type: 'compose', cast: [p.id] })}>Roast with {p.name}</button></div></article>)}</div>{!characters.length && <EmptyState icon={<Users/>} title="No characters found" body="Try another name or clear your search." action="Clear search" onAction={() => setQuery('')}/>}</> : <>
      {(page === 'saved' || page === 'history') && <p className="page-note">{page === 'saved' ? 'Posts you’ve bookmarked, saved in this browser.' : 'Your roast threads, saved in this browser.'}</p>}
      {query && <div className="search-results-label"><span>{feed.length} results for “{query}”</span><button className="text-button" onClick={() => setQuery('')}>Clear</button></div>}
      <div className="feed">{feed.slice(0, visible).map(card)}</div>
      {!feed.length && <EmptyState icon={page === 'saved' ? <Bookmark/> : <MessageCircle/>} title={query ? 'No results' : page === 'saved' ? 'Save posts for later' : page === 'history' ? 'Your posts will appear here' : 'Your timeline starts here'} body={query ? 'Try another word, character name, or topic.' : page === 'saved' ? 'Tap the bookmark on a post to keep it here.' : page === 'history' ? 'Start a roast to hear what the characters have to say.' : 'Follow a few characters to see their posts.'} action={query ? 'Clear search' : page === 'saved' ? 'Explore posts' : page === 'home' && tab === 'following' ? 'Find characters' : 'Create a roast'} onAction={() => query ? setQuery('') : page === 'saved' ? go('home') : page === 'home' && tab === 'following' ? go('cast') : setOverlay({ type: 'compose' })}/>}
      {feed.length > visible && <button className="load-more" onClick={() => setVisible(v => v + 10)}>Show more posts</button>}
      {feed.length > 0 && feed.length <= visible && <div className="feed-end"><p>You’re all caught up.</p><button className="text-button" onClick={() => setOverlay({ type: 'compose' })}>Create a roast</button></div>}
      {state.hidden.length > 0 && (page === 'home' || page === 'explore') && <button className="text-button reset-hidden" onClick={() => { setState(s => ({ ...s, hidden: [] })); notify('Hidden posts restored.'); }}>Restore {state.hidden.length} hidden posts</button>}
      </>}
    </main><aside className="right-rail">
      {page !== 'explore' && <div className="rail-search">{searchInput}</div>}
      <section className="rail-panel"><h2>Today’s prompt</h2><p className="daily-prompt">{daily}</p><button className="rail-link" onClick={() => setOverlay({ type: 'compose', topic: daily })}>Roast this</button></section>
      <section className="rail-panel"><h2>Who to follow</h2>{[PERSONAS[0], PERSONAS[2], PERSONAS[3]].map(p => <div className="suggested-person" key={p.id}><button className="avatar-button" onClick={() => setOverlay({ type: 'profile', id: p.id })} aria-label={'View ' + p.name}><Avatar persona={p} size={40}/></button><button className="suggested-name" onClick={() => setOverlay({ type: 'profile', id: p.id })}><strong>{p.name}</strong><span>@{p.handle}</span></button><button className={'follow-button compact ' + (state.following.includes(p.id) ? 'following' : '')} aria-label={(state.following.includes(p.id) ? 'Unfollow ' : 'Follow ') + p.name} aria-pressed={state.following.includes(p.id)} onClick={() => follow(p.id)}>{state.following.includes(p.id) ? 'Following' : 'Follow'}</button></div>)}<button className="rail-link" onClick={() => go('cast')}>Show more</button></section>
      <section className="rail-panel topics-section"><h2>Topics</h2>{CATEGORIES.filter(c => c.id !== 'all').slice(0, 4).map(c => <button key={c.id} className="topic-link" onClick={() => { go('explore'); setCategory(c.id); }}><span>Topic</span><strong>{c.name}</strong></button>)}</section>
      <footer className="rail-footer"><p>Fictional parody. Not affiliated with any public figure or social network.</p><div><button onClick={() => setSettings(true)}>About & privacy</button><span>·</span><a href="https://github.com/Jameslovecs/heckle" target="_blank" rel="noreferrer">GitHub</a><span>·</span><span>© {new Date().getFullYear()} Heckle</span></div></footer>
    </aside></div></div>
    <nav className="mobile-nav" aria-label="Mobile navigation">{NAV.map(({ id, label, icon: Icon }) => <button key={id} className={page === id ? 'active' : ''} aria-label={label} aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}><Icon size={24} strokeWidth={page === id ? 2.5 : 1.8}/></button>)}</nav>
    <button className="mobile-create" onClick={() => setOverlay({ type: 'compose' })} aria-label="Create a roast"><Plus size={27}/></button>
    {overlay?.type === 'compose' && <Modal title="New roast" subtitle="Choose up to three characters." onClose={closeOverlay}><Composer recentPosts={state.roasts.flatMap(r => r.posts.map(p => p.text))} preferences={state.preferences} initialTopic={overlay.topic} initialCast={overlay.cast} onCreate={createRoast} onSettings={() => setSettings(true)}/></Modal>}
    {overlay?.type === 'thread' && selectedRoast && <Modal title={shared?.id === selectedRoast.id ? 'Shared thread' : 'Thread'} onClose={closeOverlay}><ThreadPanel key={selectedRoast.id} roast={selectedRoast} saved={state.saved.includes(selectedRoast.id)} clean={state.preferences.clean} onSave={() => save(selectedRoast)} onShare={postId => setOverlay({ type: 'share', roast: postId ? quotePost(selectedRoast, postId) : selectedRoast })} onUpdate={updateRoast} onRemix={() => setOverlay({ type: 'compose', topic: selectedRoast.topic, cast: [...new Set(selectedRoast.posts.filter(p => p.personaId !== 'you').map(p => p.personaId))].slice(0, 3) })} notify={notify}/></Modal>}
    {overlay?.type === 'share' && <Modal title="Share roast" onClose={closeOverlay}><SharePanel roast={state.preferences.clean ? { ...overlay.roast, topic: cleanText(overlay.roast.topic), posts: overlay.roast.posts.map(p => ({ ...p, text: cleanText(p.text) })) } : overlay.roast} notify={notify}/></Modal>}
    {overlay?.type === 'profile' && (() => { const p = personaById(overlay.id); return <Modal title={p.name} subtitle={'@' + p.handle} onClose={closeOverlay}><div className="profile-banner"><Avatar persona={p} size={76}/><FollowButton following={state.following.includes(p.id)} onClick={() => follow(p.id)}/></div><div className="profile-body"><ParodyBadge/><p className="profile-bio">{p.bio}</p><p className="profile-note">A fictional parody inspired by {p.inspiration}. Not affiliated, endorsed, or a real account.</p><button className="primary" onClick={() => setOverlay({ type: 'compose', cast: [p.id] })}>Roast with {p.name}</button><h3>Posts</h3>{EDITORIAL.filter(r => r.posts[0].personaId === p.id).slice(0, 2).map(r => <blockquote key={r.id}>{state.preferences.clean ? cleanText(r.posts[0].text) : r.posts[0].text}</blockquote>)}</div></Modal>; })()}
    {settings && <Modal title="Settings" onClose={() => setSettings(false)}><SettingsPanel state={state} onState={setState} notify={notify}/></Modal>}
    {toast && <Toast message={toast} onClose={() => setToast('')}/>}
  </>;
}
