import { useState, useEffect, useRef } from 'react';
import { Check, Flame, Shuffle, LoaderCircle, Cpu, Sparkles } from 'lucide-react';
import { Avatar } from './components';
import { PERSONAS, PROMPTS, TONES } from './data';
import { generateRoast, validateTopic } from './engine';
import { aiReady, enhanceRoast } from './ai';
import type { Preferences, Roast, Tone } from './types';

export function Composer({ preferences, initialTopic = '', initialCast, onCreate, onSettings }: { preferences: Preferences; initialTopic?: string; initialCast?: string[]; onCreate: (r: Roast) => void; onSettings: () => void }) {
  const [topic, setTopic] = useState(initialTopic);
  const [cast, setCast] = useState(initialCast ?? ['gordon', 'elon', 'taylor']);
  const [tone, setTone] = useState<Tone>(preferences.tone);
  const [mode, setMode] = useState<'instant' | 'ai'>('instant');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('The cast is cooking…');
  const active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const choose = (id: string) => { setError(''); if (cast.includes(id)) setCast(cast.filter(p => p !== id)); else if (cast.length < 3) setCast([...cast, id]); else setError('Three’s a crowd. Unselect a character to make room for another.'); };
  const submit = async () => {
    const issue = validateTopic(topic); if (issue) { setError(issue); return; }
    if (!cast.length) { setError('Pick at least one character to start the roast.'); return; }
    setBusy(true); setError('');
    try {
      const base = generateRoast(topic, cast, tone, Date.now(), preferences.clean);
      const roast = mode === 'ai' ? await enhanceRoast(base, preferences.clean, (current, total) => { if (active.current) setProgress(`Cooking reply ${current} of ${total}…`); }) : base;
      if (active.current) onCreate(roast);
    } catch (e) { if (active.current) setError(e instanceof Error ? e.message : 'Something went wrong. Try Instant mode.'); }
    finally { if (active.current) setBusy(false); }
  };
  return <div className="composer">
    <label className="field-label" htmlFor="roast-topic">What deserves a roasting?</label>
    <div className="textarea-wrap"><textarea id="roast-topic" value={topic} maxLength={500} onChange={e => setTopic(e.target.value)} placeholder="My boss scheduled a ‘quick sync’ at 4:59 on a Friday…" rows={4} autoFocus onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !busy) { e.preventDefault(); void submit(); } }} disabled={busy}/><span className={topic.length > 470 ? 'char-count near-limit' : 'char-count'}>{topic.length}/500</span></div>
    <button className="text-button surprise" disabled={busy} onClick={() => { setTopic(PROMPTS[Math.floor(Math.random() * PROMPTS.length)]); setError(''); }}><Shuffle size={15}/> Give me something to roast</button>
    <div className="field-label row-between"><span>Assemble your chaos</span><span className="muted">{cast.length}/3 characters</span></div>
    <div className="cast-picker">{PERSONAS.map(p => <button key={p.id} className={`cast-option ${cast.includes(p.id) ? 'selected' : ''}`} onClick={() => choose(p.id)} aria-pressed={cast.includes(p.id)} disabled={busy}><Avatar persona={p} size={36}/><span>{p.name}</span>{cast.includes(p.id) && <Check size={14}/>}</button>)}</div>
    <label className="field-label">How hot are we going?</label><div className="tone-picker">{TONES.map(t => <button key={t.id} className={tone === t.id ? 'selected' : ''} onClick={() => setTone(t.id)} aria-pressed={tone === t.id} disabled={busy}><span>{t.emoji}</span><strong>{t.label}</strong><small>{t.description}</small></button>)}</div>
    <div className="engine-picker"><div><button className={mode === 'instant' ? 'active' : ''} onClick={() => setMode('instant')} disabled={busy}><Sparkles size={14}/> Instant</button><button className={mode === 'ai' ? 'active' : ''} onClick={() => { if (aiReady()) setMode('ai'); else setError('To use free on-device AI, load the model in Settings. Open AI setup below; your draft will stay here. Or use Instant now.'); }} disabled={busy}><Cpu size={14}/> Local AI {aiReady() ? '· Ready' : '· Optional'}</button></div><p>{mode === 'instant' ? 'Remixes original comedy by topic. No AI download needed.' : 'Generated on your device. This can take a moment.'} {!aiReady() && <button className="inline-link" onClick={onSettings} disabled={busy}>AI setup</button>}</p></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="primary generate-button" disabled={busy || !topic.trim()} onClick={() => void submit()}>{busy ? <><LoaderCircle className="spin" size={19}/> {progress}</> : <><Flame size={19}/> Let them cook</>}</button><p className="composer-footnote">Private by default. Fictional parody. No account needed.</p>
  </div>;
}
