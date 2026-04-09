'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { clsx } from 'clsx';
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isSameDay,
  isToday, isWithinInterval, addMonths, subMonths,
  differenceInCalendarDays,
} from 'date-fns';
import {
  ChevronLeft, ChevronRight, Plus, Star, Lightbulb, Award,
  X, Trash2, Calendar, Check, Clock, Bell, Repeat, AlertTriangle,
} from 'lucide-react';
import Image from 'next/image';

import { useCalendarStore, getNoteKey } from '@/lib/store';
import { DESIGN_TOKENS, SEASONS, SUGGESTED_INTENTIONS } from '@/lib/tokens';
import { isHoliday } from '@/lib/holidays';

// ─────────────────────────────────────────────
// CSS for today pulse + focus rings
// ─────────────────────────────────────────────
const GLOBAL_STYLES = `
  @keyframes todayPulse {
    0%, 100% { box-shadow: 0 0 0 2px rgba(var(--accent-rgb), 0.2); }
    50% { box-shadow: 0 0 0 6px rgba(var(--accent-rgb), 0.08); }
  }
  .today-pulse { animation: todayPulse 2s ease-in-out infinite; }
  .focus-ring:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px white, 0 0 0 4px rgb(var(--accent-rgb));
    border-radius: 12px;
  }
  .custom-scrollbar::-webkit-scrollbar { width: 4px; }
  .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 4px; }
`;

// ─────────────────────────────────────────────
// HOOKS
// ─────────────────────────────────────────────
function useIsMobile() {
  const [m, setM] = useState(false);
  useEffect(() => { const c = () => setM(window.innerWidth < 768); c(); window.addEventListener('resize', c); return () => window.removeEventListener('resize', c); }, []);
  return m;
}

function useDayProgress() {
  const [p, setP] = useState(0);
  useEffect(() => { const u = () => { const n = new Date(); setP((n.getHours() * 60 + n.getMinutes()) / 1440); }; u(); const id = setInterval(u, 60000); return () => clearInterval(id); }, []);
  return p;
}

// ── Auto-color from hero image ──
function useImagePalette(imgUrl: string, fallbackAccent: string, fallbackRgb: string) {
  const [palette, setPalette] = useState({ accent: fallbackAccent, accentRgb: fallbackRgb });
  useEffect(() => {
    const img = document.createElement('img');
    img.crossOrigin = 'anonymous';
    img.src = imgUrl;
    img.onload = () => {
      try {
        const c = document.createElement('canvas'), ctx = c.getContext('2d');
        if (!ctx) return;
        c.width = 64; c.height = 64;
        ctx.drawImage(img, 0, 0, 64, 64);
        const d = ctx.getImageData(0, 0, 64, 64).data;
        const bk: { r: number; g: number; b: number; n: number }[] = [];
        for (let i = 0; i < d.length; i += 16) {
          const r = d[i], g = d[i + 1], b = d[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum < 30 || lum > 225) continue;
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          if (mx - mn < 30) continue; // skip grays
          let placed = false;
          for (const s of bk) { if (Math.abs(s.r / s.n - r) + Math.abs(s.g / s.n - g) + Math.abs(s.b / s.n - b) < 80) { s.r += r; s.g += g; s.b += b; s.n++; placed = true; break; } }
          if (!placed) bk.push({ r, g, b, n: 1 });
        }
        bk.sort((a, b) => b.n - a.n);
        const cands = bk.slice(0, 5).map(s => {
          const rr = Math.round(s.r / s.n), gg = Math.round(s.g / s.n), bb = Math.round(s.b / s.n);
          const mx = Math.max(rr, gg, bb), mn = Math.min(rr, gg, bb);
          return { r: rr, g: gg, b: bb, sat: mx === 0 ? 0 : (mx - mn) / mx };
        }).filter(c => c.sat > 0.25); // only vibrant colors
        const best = cands.sort((a, b) => b.sat - a.sat)[0];
        if (best) {
          setPalette({ accent: `#${best.r.toString(16).padStart(2, '0')}${best.g.toString(16).padStart(2, '0')}${best.b.toString(16).padStart(2, '0')}`, accentRgb: `${best.r},${best.g},${best.b}` });
        } else {
          setPalette({ accent: fallbackAccent, accentRgb: fallbackRgb });
        }
      } catch { /* CORS fallback */ }
    };
    img.onerror = () => setPalette({ accent: fallbackAccent, accentRgb: fallbackRgb });
  }, [imgUrl, fallbackAccent, fallbackRgb]);
  return palette;
}

// ─────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────

function TimeProgressRing({ progress, accent }: { progress: number; accent: string }) {
  const r = 18, c = 2 * Math.PI * r;
  return (
    <svg className="absolute inset-0 w-full h-full z-[5] pointer-events-none" viewBox="0 0 44 44">
      <circle cx="22" cy="22" r={r} fill="none" stroke="rgba(0,0,0,0.06)" strokeWidth="2" />
      <motion.circle cx="22" cy="22" r={r} fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round"
        strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - progress) }}
        transition={{ duration: 1.5, ease: 'easeOut' }} transform="rotate(-90 22 22)"
      />
    </svg>
  );
}

function MorningLightShine() {
  return (
    <motion.div className="absolute inset-0 pointer-events-none z-[15]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 2 }}>
      <motion.div className="absolute top-0 w-[40%] h-full"
        style={{ background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.12) 0%, transparent 70%)' }}
        animate={{ left: ['-40%', '140%'] }} transition={{ duration: 30, ease: 'linear', repeat: Infinity, repeatDelay: 5 }}
      />
    </motion.div>
  );
}

/** Save confirmation checkmark */
function SaveConfirmation({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none"
          initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        >
          <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center shadow-lg">
            <Check className="w-6 h-6 text-white" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── DAY DETAIL DRAWER with 3 TABS ──
function DayDetailDrawer({
  isOpen, onClose, date, accent, accentRgb,
}: {
  isOpen: boolean; onClose: () => void; date: Date | null; accent: string; accentRgb: string;
}) {
  const { notes, saveNote, deleteNote, toggleStar, routines, addRoutine, toggleRoutine, deleteRoutine, reminders, addReminder, deleteReminder, selectedEnd } = useCalendarStore();
  const [tab, setTab] = useState<'notes' | 'routines' | 'reminders'>('notes');
  const [text, setText] = useState('');
  const [routineTitle, setRoutineTitle] = useState('');
  const [routineTime, setRoutineTime] = useState('08:00');
  const [routineRepeat, setRoutineRepeat] = useState<'daily' | 'weekly'>('daily');
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderTime, setReminderTime] = useState('14:00');
  const [reminderUrgency, setReminderUrgency] = useState<'low' | 'medium' | 'high'>('medium');
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const dateStr = date ? format(date, 'yyyy-MM-dd') : '';
  const rangeKey = date ? getNoteKey(date, selectedEnd) : '';
  const dayNotes = rangeKey ? (notes[rangeKey] || []) : [];
  const dayRoutines = dateStr ? (routines[dateStr] || []) : [];
  const dayReminders = dateStr ? (reminders[dateStr] || []) : [];
  const holiday = date ? isHoliday(date) : null;
  const mi = date ? date.getMonth() : 0;
  const suggestions = SUGGESTED_INTENTIONS[mi] || [];

  useEffect(() => { if (isOpen) { setTimeout(() => inputRef.current?.focus(), 300); } setText(''); setTab('notes'); }, [isOpen, dateStr]);
  useEffect(() => { if (!isOpen) return; const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [isOpen, onClose]);

  if (!date) return null;

  const doSaveNote = () => {
    if (!text.trim()) return;
    saveNote(rangeKey, text);
    setText('');
    setShowSaveConfirm(true);
    setTimeout(() => setShowSaveConfirm(false), 1200);
  };

  const doAddRoutine = () => {
    if (!routineTitle.trim()) return;
    addRoutine(dateStr, routineTitle, routineTime, routineRepeat);
    setRoutineTitle('');
  };

  const doAddReminder = () => {
    if (!reminderTitle.trim()) return;
    addReminder(dateStr, reminderTitle, reminderTime, reminderUrgency);
    setReminderTitle('');
  };

  const urgencyColors = { low: '#22c55e', medium: '#f59e0b', high: '#ef4444' };
  const urgencyBg = { low: 'rgba(34,197,94,0.1)', medium: 'rgba(245,158,11,0.1)', high: 'rgba(239,68,68,0.1)' };

  const tabs = [
    { id: 'notes' as const, label: 'Notes', icon: <Calendar className="w-3.5 h-3.5" />, count: dayNotes.length },
    { id: 'routines' as const, label: 'Routines', icon: <Repeat className="w-3.5 h-3.5" />, count: dayRoutines.length },
    { id: 'reminders' as const, label: 'Reminders', icon: <Bell className="w-3.5 h-3.5" />, count: dayReminders.length },
  ];

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div className="fixed inset-0 z-[60]"
            initial={{ backdropFilter: 'blur(0px)', backgroundColor: 'rgba(0,0,0,0)' }}
            animate={{ backdropFilter: 'blur(8px)', backgroundColor: 'rgba(0,0,0,0.15)' }}
            exit={{ backdropFilter: 'blur(0px)', backgroundColor: 'rgba(0,0,0,0)' }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isOpen && (
          <motion.div className="fixed right-0 top-0 bottom-0 w-full max-w-[420px] bg-white z-[70] flex flex-col overflow-hidden"
            style={{ boxShadow: '-8px 0 40px rgba(0,0,0,0.12)' }}
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
          >
            {/* Header */}
            <div className="relative px-6 pt-5 pb-4" style={{ background: `rgba(${accentRgb}, 0.05)` }}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-3xl font-black text-[#1a1a1a]">{format(date, 'd')}</p>
                  <p className="text-base font-bold text-[#1a1a1a]">{format(date, 'EEEE')}</p>
                  <p className="text-xs text-[#5F6368]">{format(date, 'MMMM yyyy')}{selectedEnd && !isSameDay(date, selectedEnd) ? ` → ${format(selectedEnd, 'MMM d')}` : ''}</p>
                </div>
                <button onClick={onClose} className="p-2 rounded-full hover:bg-black/5 transition-colors" aria-label="Close"><X className="w-5 h-5 text-[#5F6368]" /></button>
              </div>
              {holiday && (
                <motion.div className="mt-3 flex items-center gap-2.5 px-3 py-2 rounded-lg border"
                  style={{ background: `rgba(${accentRgb}, 0.08)`, borderColor: `rgba(${accentRgb}, 0.15)` }}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                >
                  <Award className="w-4 h-4 shrink-0" style={{ color: accent }} />
                  <span className="text-sm font-semibold" style={{ color: accent }}>{holiday.name}</span>
                </motion.div>
              )}
              <div className="absolute bottom-0 left-6 right-6 h-px" style={{ background: `rgba(${accentRgb}, 0.15)` }} />
            </div>

            {/* Tabs */}
            <div className="flex border-b border-[#E8EAED] px-6">
              {tabs.map(t => (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={clsx("flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold transition-all relative",
                    tab === t.id ? 'text-[#1a1a1a]' : 'text-[#5F6368] hover:text-[#1a1a1a]'
                  )}
                >
                  {t.icon} {t.label}
                  {t.count > 0 && <span className="ml-1 text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: tab === t.id ? `rgba(${accentRgb},0.1)` : '#F1F3F4', color: tab === t.id ? accent : '#5F6368' }}>{t.count}</span>}
                  {tab === t.id && <motion.div layoutId="drawer-tab" className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full" style={{ background: accent }} />}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 pt-4 pb-4 custom-scrollbar relative">
              <SaveConfirmation show={showSaveConfirm} />

              {/* NOTES TAB */}
              {tab === 'notes' && (
                <>
                  {dayNotes.length === 0 && (
                    <motion.div className="text-center py-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      <p className="text-sm text-[#5F6368] mb-4">No notes yet.</p>
                      <div className="flex flex-wrap gap-2 justify-center">
                        {suggestions.map((s, i) => (
                          <button key={i} onClick={() => setText(s)}
                            className="px-3 py-1.5 rounded-full text-[11px] font-medium border border-[#E8EAED] text-[#5F6368] hover:text-white transition-all"
                            onMouseEnter={e => { (e.target as HTMLElement).style.background = accent; (e.target as HTMLElement).style.borderColor = accent; }}
                            onMouseLeave={e => { (e.target as HTMLElement).style.background = ''; (e.target as HTMLElement).style.borderColor = '#E8EAED'; (e.target as HTMLElement).style.color = '#5F6368'; }}
                          >{s}</button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                  {dayNotes.map((n, i) => (
                    <motion.div key={n.id} className="group relative p-3.5 rounded-xl border border-[#E8EAED] mb-3 hover:border-[#D2E3FC] transition-colors"
                      initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                    >
                      <p className="text-sm text-[#1a1a1a] leading-relaxed pr-14">{n.content}</p>
                      <p className="text-[10px] text-[#5F6368] mt-1.5">{format(n.createdAt, 'h:mm a')}</p>
                      <div className="absolute right-3 top-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => toggleStar(rangeKey, n.id)} className={clsx("p-1 rounded-full transition-colors", n.starred ? "text-[#FBC02D]" : "text-[#5F6368] hover:bg-[#F1F3F4]")}><Star className={clsx("w-3.5 h-3.5", n.starred && "fill-current")} /></button>
                        <button onClick={() => deleteNote(rangeKey, n.id)} className="p-1 rounded-full text-[#5F6368] hover:text-red-500 hover:bg-red-50 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </motion.div>
                  ))}
                </>
              )}

              {/* ROUTINES TAB */}
              {tab === 'routines' && (
                <>
                  {dayRoutines.length === 0 && <p className="text-center text-sm text-[#5F6368] py-6">No routines scheduled.</p>}
                  {dayRoutines.map((r, i) => (
                    <motion.div key={r.id} className="flex items-center gap-3 p-3 rounded-xl border border-[#E8EAED] mb-3 group"
                      initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                      layout
                    >
                      <button onClick={() => toggleRoutine(dateStr, r.id)}
                        className={clsx("w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all",
                          r.completed ? "border-green-500 bg-green-500" : "border-[#D2D2D2] hover:border-[#999]"
                        )}
                      >{r.completed && <Check className="w-3 h-3 text-white" />}</button>
                      <div className="flex-1 min-w-0">
                        <p className={clsx("text-sm font-medium transition-all", r.completed && "line-through text-[#999]")}>{r.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-[#5F6368] flex items-center gap-1"><Clock className="w-2.5 h-2.5" />{r.time}</span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#F1F3F4] text-[#5F6368] font-medium">{r.repeat}</span>
                        </div>
                      </div>
                      <button onClick={() => deleteRoutine(dateStr, r.id)} className="p-1 rounded-full text-[#ccc] hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                    </motion.div>
                  ))}
                </>
              )}

              {/* REMINDERS TAB */}
              {tab === 'reminders' && (
                <>
                  {dayReminders.length === 0 && <p className="text-center text-sm text-[#5F6368] py-6">No reminders set.</p>}
                  {dayReminders.map((r, i) => (
                    <motion.div key={r.id} className="flex items-center gap-3 p-3 rounded-xl border border-[#E8EAED] mb-3 group"
                      initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                    >
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: urgencyBg[r.urgency] }}>
                        {r.urgency === 'high' ? <AlertTriangle className="w-4 h-4" style={{ color: urgencyColors[r.urgency] }} /> : <Bell className="w-4 h-4" style={{ color: urgencyColors[r.urgency] }} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#1a1a1a]">{r.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-[#5F6368] flex items-center gap-1"><Clock className="w-2.5 h-2.5" />{r.time}</span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: urgencyBg[r.urgency], color: urgencyColors[r.urgency] }}>{r.urgency}</span>
                        </div>
                      </div>
                      <button onClick={() => deleteReminder(dateStr, r.id)} className="p-1 rounded-full text-[#ccc] hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                    </motion.div>
                  ))}
                </>
              )}
            </div>

            {/* Input area — adapts per tab */}
            <div className="px-6 py-3.5 border-t border-[#E8EAED] bg-white">
              {tab === 'notes' && (
                <div className="flex gap-2.5">
                  <textarea ref={inputRef} value={text} onChange={e => setText(e.target.value)} placeholder="Add a note..."
                    className="flex-1 bg-[#F8F9FA] rounded-xl p-3 text-sm outline-none placeholder-[#9AA0A6] resize-none min-h-[48px] max-h-[100px] border border-transparent focus:border-[var(--accent)] focus:bg-white transition-all"
                    style={{ ['--accent' as string]: accent }}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSaveNote(); } }}
                  />
                  <button onClick={doSaveNote} disabled={!text.trim()}
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 disabled:opacity-30 active:scale-95 transition-all self-end"
                    style={{ background: accent }}
                  ><Plus className="w-5 h-5" /></button>
                </div>
              )}
              {tab === 'routines' && (
                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <input value={routineTitle} onChange={e => setRoutineTitle(e.target.value)} placeholder="Routine name..."
                      className="flex-1 bg-[#F8F9FA] rounded-lg px-3 py-2 text-sm outline-none placeholder-[#9AA0A6] border border-transparent focus:border-[var(--accent)] focus:bg-white transition-all"
                      style={{ ['--accent' as string]: accent }}
                      onKeyDown={e => { if (e.key === 'Enter') doAddRoutine(); }}
                    />
                    <button onClick={doAddRoutine} disabled={!routineTitle.trim()}
                      className="px-3 py-2 rounded-lg text-white text-sm font-medium disabled:opacity-30 transition-all"
                      style={{ background: accent }}
                    >Add</button>
                  </div>
                  <div className="flex gap-2">
                    <input type="time" value={routineTime} onChange={e => setRoutineTime(e.target.value)} className="bg-[#F8F9FA] rounded-lg px-2 py-1 text-xs outline-none border border-[#E8EAED]" />
                    <select value={routineRepeat} onChange={e => setRoutineRepeat(e.target.value as 'daily' | 'weekly')} className="bg-[#F8F9FA] rounded-lg px-2 py-1 text-xs outline-none border border-[#E8EAED]">
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </div>
                </div>
              )}
              {tab === 'reminders' && (
                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <input value={reminderTitle} onChange={e => setReminderTitle(e.target.value)} placeholder="Reminder..."
                      className="flex-1 bg-[#F8F9FA] rounded-lg px-3 py-2 text-sm outline-none placeholder-[#9AA0A6] border border-transparent focus:border-[var(--accent)] focus:bg-white transition-all"
                      style={{ ['--accent' as string]: accent }}
                      onKeyDown={e => { if (e.key === 'Enter') doAddReminder(); }}
                    />
                    <button onClick={doAddReminder} disabled={!reminderTitle.trim()}
                      className="px-3 py-2 rounded-lg text-white text-sm font-medium disabled:opacity-30 transition-all"
                      style={{ background: accent }}
                    >Add</button>
                  </div>
                  <div className="flex gap-2">
                    <input type="time" value={reminderTime} onChange={e => setReminderTime(e.target.value)} className="bg-[#F8F9FA] rounded-lg px-2 py-1 text-xs outline-none border border-[#E8EAED]" />
                    <select value={reminderUrgency} onChange={e => setReminderUrgency(e.target.value as 'low' | 'medium' | 'high')} className="bg-[#F8F9FA] rounded-lg px-2 py-1 text-xs outline-none border border-[#E8EAED]">
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// ─────────────────────────────────────────────
// ANIMATION VARIANTS
// ─────────────────────────────────────────────

/** SLIDE + FADE: 400ms easeInOut */
const slideVariants: Variants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? 60 : -60,
  }),
  center: {
    opacity: 1, x: 0,
    transition: {
      x: { type: 'tween', duration: 0.4, ease: 'easeInOut' },
      opacity: { duration: 0.4, ease: 'easeInOut' },
    },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? -60 : 60,
    transition: {
      x: { type: 'tween', duration: 0.4, ease: 'easeInOut' },
      opacity: { duration: 0.4, ease: 'easeInOut' },
    },
  }),
};

/** STAGGERED entrance: row-based 40ms */
const cellVariants: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: Math.floor(i / 7) * 0.04, y: { type: 'spring', stiffness: 300, damping: 28 }, opacity: { duration: 0.2 } },
  }),
};

// ─────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────
export function WallCalendar() {
  const {
    currentMonth, selectedStart, selectedEnd, direction, setMonth,
    selectDate, notes, routines, reminders,
  } = useCalendarStore();

  const [transitioning, setTransitioning] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [heroMouse, setHeroMouse] = useState({ x: 0, y: 0 });
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const isMobile = useIsMobile();
  const dayProgress = useDayProgress();
  const gridRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);

  const mi = currentMonth.getMonth();
  const season = SEASONS[mi];
  const pal = useImagePalette(season.img, season.accent, season.accentRgb);

  const rangeKey = selectedStart ? getNoteKey(selectedStart, selectedEnd) : format(new Date(), 'yyyy-MM-dd');
  const rangeNotes = notes[rangeKey] || [];
  const suggestions = SUGGESTED_INTENTIONS[mi] || [];

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 0 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: startDate, end: endDate });
  const ROWS = Math.ceil(days.length / 7);
  const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  const navigate = useCallback((dir: 'prev' | 'next') => {
    if (transitioning) return;
    setTransitioning(true);
    setTimeout(() => {
      setMonth(dir === 'next' ? addMonths(currentMonth, 1) : subMonths(currentMonth, 1));
      setTransitioning(false);
      setFocusedIndex(null);
    }, 500);
  }, [transitioning, currentMonth, setMonth]);

  const handleDateClick = (day: Date) => {
    selectDate(day);
    setIsDrawerOpen(true);
  };

  const handleHeroMouseMove = useCallback((e: React.MouseEvent) => {
    if (heroRef.current) {
      const r = heroRef.current.getBoundingClientRect();
      setHeroMouse({ x: ((e.clientX - r.left) / r.width - 0.5) * -12, y: ((e.clientY - r.top) / r.height - 0.5) * -8 });
    }
  }, []);

  const doSaveNote = () => {
    if (!noteText.trim()) return;
    useCalendarStore.getState().saveNote(rangeKey, noteText);
    setNoteText('');
    setShowSaveConfirm(true);
    setTimeout(() => setShowSaveConfirm(false), 1200);
  };

  // ── KEYBOARD NAVIGATION ──
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (isDrawerOpen && e.key !== 'Escape') return;

      let idx = focusedIndex;
      switch (e.key) {
        case 'ArrowRight': e.preventDefault(); idx = idx === null ? 0 : Math.min(idx + 1, days.length - 1); setFocusedIndex(idx); cellRefs.current[idx]?.focus(); break;
        case 'ArrowLeft': e.preventDefault(); idx = idx === null ? 0 : Math.max(idx - 1, 0); setFocusedIndex(idx); cellRefs.current[idx]?.focus(); break;
        case 'ArrowDown': e.preventDefault(); idx = idx === null ? 0 : Math.min(idx + 7, days.length - 1); setFocusedIndex(idx); cellRefs.current[idx]?.focus(); break;
        case 'ArrowUp': e.preventDefault(); idx = idx === null ? 0 : Math.max(idx - 7, 0); setFocusedIndex(idx); cellRefs.current[idx]?.focus(); break;
        case 'Enter': case ' ': e.preventDefault(); if (idx !== null && days[idx]) { selectDate(days[idx]); setIsDrawerOpen(true); } break;
        case 'Escape': e.preventDefault(); if (isDrawerOpen) setIsDrawerOpen(false); else setFocusedIndex(null); break;
        case 'PageDown': e.preventDefault(); navigate('next'); break;
        case 'PageUp': e.preventDefault(); navigate('prev'); break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [focusedIndex, days, isDrawerOpen, navigate, selectDate]);

  // helper: does a day have any data?
  const dayHasData = (day: Date) => {
    const k = format(day, 'yyyy-MM-dd');
    return (notes[k]?.length || 0) + (routines[k]?.length || 0) + (reminders[k]?.length || 0) > 0;
  };

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden" style={{ background: '#FFFCF5' }}>
      <style>{GLOBAL_STYLES.replace(/var\(--accent-rgb\)/g, pal.accentRgb)}</style>
      <style>{`:root { --accent-rgb: ${pal.accentRgb}; --accent: ${pal.accent}; }`}</style>

      {/* ═══ SPIRAL BINDING STRIP ═══ */}
      <div className="pointer-events-none relative z-40 shrink-0">
        <div className="h-3 w-full" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.07), rgba(0,0,0,0.02), transparent)' }} />
        <div className="absolute top-1 left-0 right-0 flex justify-center gap-[7%]">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="w-2.5 h-2.5 rounded-full" style={{ background: 'radial-gradient(circle, rgba(0,0,0,0.1) 30%, rgba(0,0,0,0.03) 70%, transparent)', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.12)' }} />
          ))}
        </div>
        <div className="h-6 w-full" style={{ boxShadow: DESIGN_TOKENS.shadows.binderShadow }} />
      </div>

      {/* ═══ HERO IMAGE with parallax + month title ═══ */}
      <div ref={heroRef} className="relative w-full overflow-hidden shrink-0"
        style={{ height: isMobile ? '28vh' : '38vh' }}
        onMouseMove={!isMobile ? handleHeroMouseMove : undefined}
        onMouseLeave={() => setHeroMouse({ x: 0, y: 0 })}
      >
        {/* Hero crossfade + scale */}
        <AnimatePresence mode="sync">
          <motion.div key={season.img} className="absolute inset-[-16px]"
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1.0, x: heroMouse.x, y: heroMouse.y,
              transition: { opacity: { duration: 0.6 }, scale: { duration: 25, ease: 'linear' },
                x: { type: 'spring', stiffness: 50, damping: 30 }, y: { type: 'spring', stiffness: 50, damping: 30 } } }}
            exit={{ opacity: 0, transition: { duration: 0.5 } }}
          >
            <Image src={season.img} alt="" fill className="object-cover" priority />
          </motion.div>
        </AnimatePresence>

        <MorningLightShine />

        {/* Bottom gradient */}
        <div className="absolute inset-x-0 bottom-0 h-32 pointer-events-none z-10"
          style={{ background: 'linear-gradient(to bottom, transparent, #FFFCF5)' }}
        />

        {/* Grain overlay */}
        <div className="pointer-events-none absolute inset-0 z-[16]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
          opacity: 0.025, mixBlendMode: 'overlay',
        }} />

        {/* Month navigation */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between z-20 px-6 md:px-12 pt-5 md:pt-7">
          <button onClick={() => navigate('prev')} aria-label="Previous month"
            className="focus-ring p-2.5 rounded-full bg-white/50 backdrop-blur-md hover:bg-white/80 transition-all active:scale-90"
          ><ChevronLeft className="w-5 h-5 text-[#1a1a1a]" /></button>

          <motion.div className="px-8 md:px-14 py-2.5 md:py-3 rounded-2xl bg-white/70 backdrop-blur-xl border border-white/40 flex flex-col items-center"
            style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}
            key={format(currentMonth, 'yyyy-MM')}
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          >
            <span className="text-3xl md:text-5xl font-black tracking-tight" style={{ color: pal.accent }}>
              {format(currentMonth, 'MMMM')}
            </span>
            <span className="text-[10px] md:text-xs font-bold tracking-[0.4em] uppercase text-[#5F6368]">
              {format(currentMonth, 'yyyy')}
            </span>
            <span className="mt-0.5 whitespace-nowrap text-[#5F6368]" style={{fontSize: 9, opacity: 0.5}}>← → keys to navigate</span>
          </motion.div>

          <button onClick={() => navigate('next')} aria-label="Next month"
            className="focus-ring p-2.5 rounded-full bg-white/50 backdrop-blur-md hover:bg-white/80 transition-all active:scale-90"
          ><ChevronRight className="w-5 h-5 text-[#1a1a1a]" /></button>
        </div>
      </div>

      {/* ═══ CONTENT: Notes LEFT + Grid RIGHT ═══ */}
      <div className="flex flex-col md:flex-row flex-1 min-h-0 md:overflow-hidden overflow-y-auto w-full custom-scrollbar">

        {/* ── NOTES PANEL (LEFT, 280px Desktop / Full width Mobile) ── */}
        <div className="w-full md:w-[280px] shrink-0 flex flex-col px-6 pt-5 md:overflow-hidden relative" style={{ minHeight: isMobile ? '320px' : undefined }}>
            {/* Frosted glass divider on right edge */}
            <div className="absolute right-0 top-0 bottom-0 w-px" style={{ background: 'linear-gradient(to bottom, transparent, rgba(0,0,0,0.06), transparent)' }} />

            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#1a1a1a]">
                {selectedStart ? format(selectedStart, 'MMM d') : 'Notes'}
                {selectedEnd && !isSameDay(selectedStart!, selectedEnd) ? ` → ${format(selectedEnd, 'MMM d')}` : ''}
              </h2>
            </div>

            <div className="flex-1 flex flex-col gap-3 overflow-y-auto custom-scrollbar pb-4 relative">
              <SaveConfirmation show={showSaveConfirm} />

              {rangeNotes.length === 0 && (
                <div className="mb-3">
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <Lightbulb className="w-3 h-3 text-[#FBC02D]" />
                    <span className="text-[9px] font-bold text-[#5F6368] uppercase tracking-widest">Suggestions</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestions.map((s, i) => (
                      <button key={i} onClick={() => setNoteText(s)}
                        className="px-2.5 py-1 rounded-full text-[10px] font-medium border border-[#E8EAED] text-[#5F6368] hover:text-white transition-all"
                        onMouseEnter={e => { (e.target as HTMLElement).style.background = pal.accent; (e.target as HTMLElement).style.borderColor = pal.accent; }}
                        onMouseLeave={e => { (e.target as HTMLElement).style.background = ''; (e.target as HTMLElement).style.borderColor = '#E8EAED'; (e.target as HTMLElement).style.color = '#5F6368'; }}
                      >{s}</button>
                    ))}
                  </div>
                </div>
              )}

              {rangeNotes.map(n => (
                <motion.div key={n.id} className="p-3 rounded-lg border border-[#E8EAED] bg-white/80 group"
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                >
                  <p className="text-xs text-[#1a1a1a] leading-relaxed">{n.content}</p>
                  <div className="flex items-center justify-between mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-[9px] text-[#5F6368]">{format(n.createdAt, 'h:mm a')}</span>
                    <div className="flex gap-1">
                      <button onClick={() => useCalendarStore.getState().toggleStar(rangeKey, n.id)}
                        className={clsx("p-1 rounded-full", n.starred ? "text-[#FBC02D]" : "text-[#ccc]")}
                      ><Star className={clsx("w-3 h-3", n.starred && "fill-current")} /></button>
                    </div>
                  </div>
                </motion.div>
              ))}

              <div className="relative">
                <textarea value={noteText} onChange={e => setNoteText(e.target.value)}
                  placeholder="Capture your thoughts..."
                  className="w-full min-h-[100px] p-3 rounded-lg border border-[#E8EAED] bg-white/60 outline-none focus:bg-white transition-all text-xs resize-none"
                  style={{ boxShadow: DESIGN_TOKENS.shadows.glassmorphInset }}
                  onFocus={e => e.target.style.borderColor = pal.accent}
                  onBlur={e => e.target.style.borderColor = '#E8EAED'}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSaveNote(); } }}
                />
                <AnimatePresence>
                  {noteText.trim().length > 0 && (
                    <motion.button
                      initial={{ opacity: 0, height: 0, marginTop: 0 }} 
                      animate={{ opacity: 1, height: 32, marginTop: 8 }} 
                      exit={{ opacity: 0, height: 0, marginTop: 0 }}
                      onClick={doSaveNote}
                      className="w-full rounded-lg text-white text-xs font-medium transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 overflow-hidden"
                      style={{ background: pal.accent }}
                    >
                      Save Note
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

        {/* ── CALENDAR GRID (RIGHT, flex-1) ── */}
        <div className="flex-1 flex flex-col pt-4 px-4 md:px-8 pb-4 min-w-0">
          {/* Weekday headers */}
          <div className="grid grid-cols-7 mb-1.5">
            {WEEKDAYS.map(d => (
              <div key={d} className="text-center text-[9px] font-bold tracking-[0.15em] text-[#9AA0A6]">{d}</div>
            ))}
          </div>

          {/* Grid with page-curl transition */}
          <div ref={gridRef} className="relative flex-1 min-h-0 overflow-hidden"
            style={{ perspective: '1200px', perspectiveOrigin: '50% 50%' }}
          >
            {/* Paper lines behind curling page */}
            <div className="absolute inset-0 z-0 pointer-events-none" style={{
              background: `repeating-linear-gradient(0deg, transparent, transparent 39px, rgba(${pal.accentRgb},0.025) 39px, rgba(${pal.accentRgb},0.025) 40px)`,
            }} />

            <AnimatePresence mode="popLayout" custom={direction}>
              <motion.div
                key={format(currentMonth, 'yyyy-MM')}
                custom={direction}
                variants={slideVariants}
                initial="enter" animate="center" exit="exit"
                drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.5}
                onDragEnd={(_, info) => { if (info.offset.x > 100) navigate('prev'); if (info.offset.x < -100) navigate('next'); }}
                className="absolute inset-0 grid grid-cols-7 gap-px z-[1]"
                style={{
                  gridTemplateRows: `repeat(${ROWS}, 1fr)`,
                  transformStyle: 'preserve-3d',
                  transformOrigin: direction > 0 ? 'left center' : 'right center',
                  backfaceVisibility: 'hidden',
                  background: '#FFFCF5',
                }}
              >
                {days.map((day, index) => {
                  const isCurrentMonth = isSameMonth(day, monthStart);
                  const isDayToday = isToday(day);
                  const isStart = selectedStart ? isSameDay(day, selectedStart) : false;
                  const isEnd = selectedEnd ? isSameDay(day, selectedEnd) : false;
                  const isSelected = isStart || isEnd;
                  const inRange = selectedStart && selectedEnd && isWithinInterval(day, { start: selectedStart, end: selectedEnd }) && !isSelected;
                  const hasData = dayHasData(day);
                  const holiday = isHoliday(day);
                  const isFocused = focusedIndex === index;

                  // Range paint delay
                  let rangePaintDelay = 0;
                  if (inRange && selectedStart) { rangePaintDelay = Math.abs(differenceInCalendarDays(day, selectedStart)) * 0.02; }

                  return (
                    <motion.div
                      key={day.toISOString()}
                      ref={el => { cellRefs.current[index] = el; }}
                      custom={index}
                      variants={cellVariants}
                      initial="hidden" animate="visible"
                      onClick={() => handleDateClick(day)}
                      tabIndex={isCurrentMonth ? 0 : -1}
                      role="gridcell"
                      aria-label={`${format(day, 'MMMM d, yyyy')}${holiday ? `, ${holiday.name}` : ''}`}
                      className={clsx(
                        "group focus-ring relative flex flex-col items-center justify-center cursor-pointer transition-all rounded-lg",
                        !isCurrentMonth && "opacity-20 pointer-events-none",
                        isDayToday && !isSelected && "today-pulse",
                        isFocused && "ring-2 ring-offset-1 rounded-xl",
                      )}
                      whileHover={isCurrentMonth ? { scale: 1.08, transition: { duration: 0.12 } } : undefined}
                      whileTap={isCurrentMonth ? { scale: 0.94 } : undefined}
                    >
                      {/* Range states */}
                      {/* rangeStart: filled dark pill */}
                      {isStart && (
                        <motion.div className="absolute inset-y-[12%]"
                          style={{
                            left: '12%', right: selectedEnd && !isSameDay(selectedStart!, selectedEnd) ? '0' : '12%',
                            borderRadius: selectedEnd && !isSameDay(selectedStart!, selectedEnd) ? '9999px 0 0 9999px' : '9999px',
                            background: pal.accent,
                            boxShadow: `0 4px 14px rgba(${pal.accentRgb}, 0.3)`,
                          }}
                          initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                        />
                      )}
                      {/* rangeEnd: filled pill, rounded right */}
                      {isEnd && !isStart && (
                        <motion.div className="absolute inset-y-[12%]"
                          style={{
                            left: '0', right: '12%',
                            borderRadius: '0 9999px 9999px 0',
                            background: pal.accent,
                            boxShadow: `0 4px 14px rgba(${pal.accentRgb}, 0.3)`,
                          }}
                          initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                        />
                      )}
                      {/* inRange: accent bg strip, no radius — PAINT effect */}
                      {inRange && (
                        <motion.div className="absolute inset-y-[12%] left-0 right-0 border-t border-b"
                          style={{
                            background: `rgba(${pal.accentRgb}, 0.18)`,
                            borderColor: `rgba(${pal.accentRgb}, 0.25)`,
                            transformOrigin: 'left center'
                          }}
                          initial={{ scaleX: 0, opacity: 0 }}
                          animate={{ scaleX: 1, opacity: 1 }}
                          transition={{ delay: rangePaintDelay, duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                        />
                      )}

                      {/* Holiday dot */}
                      {holiday && isCurrentMonth && (
                        <div className="absolute bottom-1.5 flex justify-center w-full z-10 pointer-events-none">
                          <div className="w-1.5 h-1.5 rounded-full shadow-sm" style={{ background: '#F97316' }} />
                          <div className="absolute bottom-full mb-1 bg-white/95 backdrop-blur-sm border border-[#E8EAED] px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap text-[9px] font-bold text-[#1a1a1a]"
                            style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                          >{holiday.name}</div>
                        </div>
                      )}

                      {/* Today progress ring */}
                      {isDayToday && !isSelected && <TimeProgressRing progress={dayProgress} accent={pal.accent} />}

                      {/* Date number */}
                      <span className={clsx(
                        "relative z-10 text-sm md:text-base tabular-nums transition-colors",
                        isSelected ? "text-white font-bold" : "text-[#1a1a1a] font-medium",
                        isDayToday && !isSelected && "font-extrabold",
                        hasData && !isSelected && "font-bold",
                      )} style={{ color: isDayToday && !isSelected ? pal.accent : undefined }}>
                        {format(day, 'd')}
                      </span>

                      {/* Data indicator dot */}
                      {hasData && !isSelected && (
                        <div className="absolute bottom-[12%] w-1 h-1 rounded-full z-10" style={{ background: pal.accent }} />
                      )}
                    </motion.div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Month progress bar */}
          {isSameMonth(currentMonth, new Date()) && (
            <div className="mt-4 h-1 w-full bg-[#E8EAED] rounded-full overflow-hidden shrink-0">
              <motion.div className="h-full rounded-full"
                style={{ background: pal.accent }}
                initial={{ width: 0 }}
                animate={{ width: `${(new Date().getDate() / endOfMonth(new Date()).getDate()) * 100}%` }}
                transition={{ duration: 0.9, delay: 0.4, ease: 'easeOut' }}
              />
            </div>
          )}
        </div>
      </div>

      {/* ═══ DAY DETAIL DRAWER ═══ */}
      <DayDetailDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        date={selectedStart}
        accent={pal.accent}
        accentRgb={pal.accentRgb}
      />
    </div>
  );
}
