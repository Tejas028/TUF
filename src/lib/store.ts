'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { startOfMonth, isBefore, format, isSameDay } from 'date-fns';

export interface Note { 
  id: string; 
  date: string; // can be "yyyy-MM-dd" or "yyyy-MM-dd:yyyy-MM-dd" for ranges
  content: string; 
  createdAt: number; 
  starred?: boolean; 
}

export interface Routine {
  id: string;
  title: string;
  time: string;       // e.g. "08:00"
  repeat: 'daily' | 'weekly';
  completed: boolean;
}

export interface Reminder {
  id: string;
  title: string;
  time: string;       // e.g. "14:00"
  urgency: 'low' | 'medium' | 'high';
}

export function getNoteKey(start: Date, end: Date | null): string {
  const s = format(start, 'yyyy-MM-dd');
  if (!end || isSameDay(start, end)) return s;
  return `${s}:${format(end, 'yyyy-MM-dd')}`;
}

export interface CalendarState {
  currentMonth: Date;
  selectedStart: Date | null;
  selectedEnd: Date | null;
  direction: number;
  notes: Record<string, Note[]>;
  routines: Record<string, Routine[]>;
  reminders: Record<string, Reminder[]>;

  setMonth: (date: Date) => void;
  selectDate: (date: Date) => void;
  saveNote: (key: string, content: string) => void;
  deleteNote: (key: string, id: string) => void;
  toggleStar: (key: string, id: string) => void;
  addRoutine: (key: string, title: string, time: string, repeat: 'daily' | 'weekly') => void;
  toggleRoutine: (key: string, id: string) => void;
  deleteRoutine: (key: string, id: string) => void;
  addReminder: (key: string, title: string, time: string, urgency: 'low' | 'medium' | 'high') => void;
  deleteReminder: (key: string, id: string) => void;
}

export const useCalendarStore = create<CalendarState>()(
  persist(
    (set, get) => ({
      currentMonth: startOfMonth(new Date()),
      selectedStart: null,
      selectedEnd: null,
      direction: 1,
      notes: {},
      routines: {},
      reminders: {},

      setMonth: (date) => {
        const dir = isBefore(get().currentMonth, date) ? 1 : -1;
        set({ currentMonth: startOfMonth(date), direction: dir });
      },
      selectDate: (date) => {
        const { selectedStart, selectedEnd } = get();
        if (!selectedStart || (selectedStart && selectedEnd)) {
          set({ selectedStart: date, selectedEnd: null });
        } else {
          set(isBefore(date, selectedStart)
            ? { selectedStart: date, selectedEnd: selectedStart }
            : { selectedEnd: date });
        }
      },

      // Notes
      saveNote: (key, content) => set(s => {
        const existing = s.notes[key] || [];
        const note: Note = { id: Date.now().toString(), date: key, content, createdAt: Date.now(), starred: false };
        return { notes: { ...s.notes, [key]: [...existing, note] } };
      }),
      deleteNote: (key, id) => set(s => ({
        notes: { ...s.notes, [key]: (s.notes[key] || []).filter(n => n.id !== id) }
      })),
      toggleStar: (key, id) => set(s => ({
        notes: { ...s.notes, [key]: (s.notes[key] || []).map(n => n.id === id ? { ...n, starred: !n.starred } : n) }
      })),

      // Routines
      addRoutine: (key, title, time, repeat) => set(s => {
        const existing = s.routines[key] || [];
        const routine: Routine = { id: Date.now().toString(), title, time, repeat, completed: false };
        return { routines: { ...s.routines, [key]: [...existing, routine] } };
      }),
      toggleRoutine: (key, id) => set(s => ({
        routines: { ...s.routines, [key]: (s.routines[key] || []).map(r => r.id === id ? { ...r, completed: !r.completed } : r) }
      })),
      deleteRoutine: (key, id) => set(s => ({
        routines: { ...s.routines, [key]: (s.routines[key] || []).filter(r => r.id !== id) }
      })),

      // Reminders
      addReminder: (key, title, time, urgency) => set(s => {
        const existing = s.reminders[key] || [];
        const reminder: Reminder = { id: Date.now().toString(), title, time, urgency };
        return { reminders: { ...s.reminders, [key]: [...existing, reminder] } };
      }),
      deleteReminder: (key, id) => set(s => ({
        reminders: { ...s.reminders, [key]: (s.reminders[key] || []).filter(r => r.id !== id) }
      })),
    }),
    { 
      name: 'aura-calendar-v3', 
      partialize: (state) => ({ 
        notes: state.notes,
        routines: state.routines,
        reminders: state.reminders,
      }) 
    }
  )
);
