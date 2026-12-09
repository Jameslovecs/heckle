import { useEffect, useRef, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import { Flame, X, Heart, MessageCircle, Bookmark, Share2, MoreHorizontal, Check, ArrowUpRight } from 'lucide-react';
import { personaById } from './data';
import { cleanText } from './engine';
import type { Persona, Roast } from './types';

export function Brand({ small = false }: { small?: boolean }) { return <span className={`brand ${small ? 'small' : ''}`}><span className="brand-mark"><Flame fill="currentColor" strokeWidth={1.7}/></span><span>heckle<span className="brand-period">.</span></span></span>; }
export function Avatar({ persona, size = 44 }: { persona: Persona; size?: number }) {
  const id = persona.id;
  const skin = id === 'snoop' ? '#b4794e' : id === 'rock' ? '#bd8963' : '#efbb95';
  return <svg className="avatar" width={size} height={size} viewBox="0 0 80 80" role="img" aria-label={`${persona.name} cartoon avatar`} style={{ background: persona.color }}>
    <path d="M13 80c2-21 16-25 27-25s25 4 27 25" fill={persona.ink}/>
    <path d="m31 55 9 13 9-13" fill="#fff9ee"/>
    <rect x="33" y="48" width="14" height="16" rx="5" fill={skin}/>
    <ellipse cx="23" cy="37" rx="4" ry="6" fill={skin}/><ellipse cx="57" cy="37" rx="4" ry="6" fill={skin}/>
    <path d="M23 31q0-22 17-22t17 22v11q-2 17-17 17T23 42Z" fill={skin}/>
    {id === 'gordon' && <path d="m21 31 1-17 7 2 4-10 6 6 7-7 3 9 9 1 2 18-8-9-8 1-7-4-7 8Z" fill="#c9a85c"/>}
    {id === 'elon' && <path d="M22 31V19Q28 4 46 10q15 4 13 24l-7-13-19-1-8 13Z" fill="#493a31"/>}
    {id === 'taylor' && <><path d="M20 58V26q0-21 20-21t20 21v34l-9-7V29l-10-7-13 10v25Z" fill="#d5aa5d"/><path d="m23 28 9-15 21 5 3 12-14-6-9 6-2-6Z" fill="#e1bb75"/></>}
    {id === 'snoop' && <><path d="M20 48V23q1-17 20-17t20 17v26l-6 7-1-33H27l-1 33Z" fill="#292726"/><path d="M18 23h44l-4-8H23Z" fill="#324e7d"/><path d="M26 15q0-13 14-13t14 13" fill="#3f6196"/><path d="m30 48 10 6 10-6-2 9-8 4-8-4" fill="#483024"/></>}
    {id === 'steve' && <><path d="M22 32V22q4-14 18-14t18 14v12l-5-13-7-4-20 7v9" fill="#645b51"/><path d="m29 47 11 5 11-5-5 10H34Z" fill="#6d6257"/><path d="M13 80q1-19 20-23l7 8 7-8q19 4 20 23" fill="#252525"/></>}
    {id === 'oscar' && <path d="M19 49V27Q17 5 39 6q25-4 24 22v22l-8-5V27l-11-9-16 10-2 20Z" fill="#5d4034"/>}
    {id === 'david' && <><path d="m20 35-1-16 9-7 5 3 8-7 9 5 9 2 3 17-9-9-8 1-7-5-9 8-2 11Z" fill="#e9e4d9"/><path d="m27 31 7-1m12 0 7 1" stroke="#a79c8a" strokeWidth="2"/></>}
    {id === 'rock' && <path d="m28 29 8-3m9 5 8-1" stroke="#50382d" strokeWidth="3" strokeLinecap="round"/>}
    {id === 'snoop' || id === 'steve' ? <><rect x="26" y="32" width="12" height="9" rx="3" fill={id === 'snoop' ? '#252525' : 'none'} stroke="#292929" strokeWidth="2"/><rect x="43" y="32" width="12" height="9" rx="3" fill={id === 'snoop' ? '#252525' : 'none'} stroke="#292929" strokeWidth="2"/><path d="M38 35h5" stroke="#292929" strokeWidth="2"/></> : <><ellipse cx="32" cy="36" rx="1.7" ry="2.5" fill="#30251f"/><ellipse cx="48" cy="36" rx="1.7" ry="2.5" fill="#30251f"/></>}
    <path d="m39 38-2 6h5" fill="none" stroke="#b47f5e" strokeWidth="1.5" strokeLinecap="round"/>
    <path d={id === 'gordon' ? 'm33 50 7-3 7 3' : id === 'taylor' ? 'M33 48q7 9 14 0Z' : 'M34 49q6 4 12-1'} fill={id === 'taylor' ? '#b44b50' : 'none'} stroke={id === 'taylor' ? '#b44b50' : '#744e3b'} strokeWidth="2" strokeLinecap="round"/>
  </svg>;
}
export function ParodyBadge() { return <span className="parody-badge" title="A fictional character, not the real person">PARODY</span>; }
export function Modal({ title, subtitle, children, onClose, wide = false }: { title: string; subtitle?: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => { const d = ref.current; d?.showModal(); const old = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { d?.close(); document.body.style.overflow = old; }; }, []);
  return <dialog ref={ref} className={`modal ${wide ? 'wide' : ''}`} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose(); } }} aria-labelledby={titleId}>
    <div className="modal-heading"><div><h2 id={titleId}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={21}/></button></div>{children}
  </dialog>;
}
export function EmptyState({ icon, title, body, action, onAction }: { icon: ReactNode; title: string; body: string; action?: string; onAction?: () => void }) { return <div className="empty-state"><div className="empty-icon">{icon}</div><h2>{title}</h2><p>{body}</p>{action && <button className="primary" onClick={onAction}>{action}</button>}</div>; }
export function RoastCard({ roast, saved, liked, clean, onLike, onSave, onShare, onOpen, onProfile, onHide }: { roast: Roast; saved: boolean; liked: boolean; clean: boolean; onLike: () => void; onSave: () => void; onShare: () => void; onOpen: () => void; onProfile: (id: string) => void; onHide: () => void }) {
  const first = roast.posts.find(p => p.personaId !== 'you')!;
  const p = personaById(first.personaId);
  return <article className="post-card">
    {roast.source !== 'editorial' && <div className="thread-label"><Flame size={13}/> {roast.source === 'ai' ? 'On-device AI' : roast.source === 'mixed' ? 'AI + Instant' : roast.fallback ? 'Instant fallback' : 'Your roast thread'}<span>· {roast.tone}</span></div>}
    <div className="post-top"><button className="avatar-button" onClick={() => onProfile(p.id)} aria-label={`View ${p.name}`}><Avatar persona={p}/></button><div className="post-author"><button onClick={() => onProfile(p.id)}>{p.name}</button><ParodyBadge/><span>@{p.handle}</span></div><details className="post-menu"><summary aria-label="Post options"><MoreHorizontal size={20}/></summary><div><button onClick={onHide}>Hide from feed</button></div></details></div>
    <button className="post-content" onClick={onOpen}><span className="post-context">{clean ? cleanText(roast.topic) : roast.topic}</span><span className="post-text">{clean ? cleanText(first.text) : first.text}</span></button>
    {roast.posts.length > 1 && <button className="thread-preview" onClick={onOpen}><span className="mini-avatars">{roast.posts.filter(p => p.personaId !== 'you').slice(1, 3).map((r, i) => <Avatar key={r.id + i} persona={personaById(r.personaId)} size={23}/>)}</span><span>There’s more where that came from</span><ArrowUpRight size={15}/></button>}
    <div className="post-actions"><button className={liked ? 'is-liked' : ''} aria-label={liked ? 'Unlike roast' : 'Like roast'} aria-pressed={liked} onClick={onLike}><Heart size={18} fill={liked ? 'currentColor' : 'none'}/><span>{liked ? 'Liked' : 'Like'}</span></button><button onClick={onOpen} aria-label="Open thread and reply"><MessageCircle size={18}/><span>{roast.posts.length > 1 ? `${roast.posts.length - 1} replies` : 'Reply'}</span></button><button onClick={onShare}><Share2 size={17}/><span>Share</span></button><button className={`save-action ${saved ? 'is-saved' : ''}`} aria-label={saved ? 'Unsave roast' : 'Save roast'} aria-pressed={saved} onClick={onSave}><Bookmark size={18} fill={saved ? 'currentColor' : 'none'}/></button></div>
  </article>;
}
export function FollowButton({ following, onClick, small = false }: { following: boolean; onClick: () => void; small?: boolean }) { return <button className={`follow-button ${following ? 'following' : ''} ${small ? 'compact' : ''}`} onClick={onClick} aria-pressed={following}>{following ? <><Check size={14}/>Following</> : 'Follow'}</button>; }

export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => {
    const dialogs = document.querySelectorAll('dialog[open]');
    const target = dialogs.item(dialogs.length - 1) ?? document.body;
    if (target !== host) setHost(target);
  });
  if (!host) return null;
  return createPortal(<div className="toast" role="status"><span><Check size={17}/></span>{message}<button aria-label="Dismiss notification" onClick={onClose}><X size={15}/></button></div>, host);
}
