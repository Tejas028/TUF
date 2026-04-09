'use client';

import React, { useRef } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { clsx } from 'clsx';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  isToday,
  isWithinInterval,
  isBefore,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface CalendarState {
  currentMonth: Date;
  selectedStart: Date | null;
  selectedEnd: Date | null;
  direction: number;
  setMonth: (date: Date) => void;
  selectDate: (date: Date) => void;
  
  notes: Record<string, Note[]>;
  addNote: (dateString: string, note: Note) => void;
  deleteNote: (dateString: string, id: string) => void;
}

export type EventType = 'note';
export interface Note { id: string; date: string; content: string; type: EventType; color: string; createdAt: number; }

export const useCalendarStore = create<CalendarState>()(
  persist(
    (set, get) => ({
      currentMonth: startOfMonth(new Date()),
      selectedStart: null,
      selectedEnd: null,
      direction: 1,
      notes: {},
      
      setMonth: (date: Date) => {
        const { currentMonth } = get();
        const direction = isBefore(currentMonth, date) ? -1 : 1;
        set({ currentMonth: startOfMonth(date), direction });
      },
      selectDate: (date: Date) => {
        const { selectedStart, selectedEnd } = get();
        if (!selectedStart || (selectedStart && selectedEnd)) {
          set({ selectedStart: date, selectedEnd: null });
        } else {
          if (isBefore(date, selectedStart)) {
            set({ selectedStart: date, selectedEnd: selectedStart });
          } else {
            set({ selectedEnd: date });
          }
        }
      },
      addNote: (d, n) => set(s => ({ notes: { ...s.notes, [d]: [...(s.notes[d] || []), n] } })),
      deleteNote: (d, id) => set(s => ({ notes: { ...s.notes, [d]: (s.notes[d] || []).filter(x => x.id !== id) } })),
    }),
    { name: 'calendar-storage', partialize: (state) => ({ notes: state.notes }) }
  )
);

// Magnetic Hover wrapping standard numbers
const MagneticNumber = ({ children }: { children: React.ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = React.useState({ x: 0, y: 0 });

  const handleMouse = (e: React.MouseEvent<HTMLDivElement>) => {
    const { clientX, clientY } = e;
    const { height, width, left, top } = ref.current!.getBoundingClientRect();
    const middleX = clientX - (left + width / 2);
    const middleY = clientY - (top + height / 2);
    setPosition({ x: middleX * 0.2, y: middleY * 0.2 });
  };

  const reset = () => setPosition({ x: 0, y: 0 });

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouse}
      onMouseLeave={reset}
      animate={{ x: position.x, y: position.y }}
      transition={{ type: "spring", stiffness: 300, damping: 30, mass: 0.5 }}
      className="p-4 inline-block z-20 relative"
    >
      {children}
    </motion.div>
  );
};

export function CalendarGrid({ currentMonth }: { currentMonth: Date }) {
  const { direction, selectedStart, selectedEnd, selectDate, setMonth, notes } = useCalendarStore();

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 0 }); 
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });

  const days = eachDayOfInterval({ start: startDate, end: endDate });
  const weekDays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  const prevMonth = () => setMonth(startOfMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1)));
  const nextMonth = () => setMonth(startOfMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1)));

  // 3D Flip Variants
  const pageFlipVariants: Variants = {
    initial: (dir: number) => ({
      rotateX: dir > 0 ? 90 : -90,
      opacity: 0,
      transformPerspective: 1200,
      transformOrigin: "top"
    }),
    animate: {
      rotateX: 0,
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 100,
        damping: 20,
        staggerChildren: 0.05,
        delayChildren: 0.1
      }
    },
    exit: (dir: number) => ({
      rotateX: dir > 0 ? -90 : 90,
      opacity: 0,
      transition: { duration: 0.3 }
    })
  };

  const itemDropVariants: Variants = {
    initial: { y: -20, opacity: 0 },
    animate: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 300, damping: 30 } }
  };

  return (
    <div className="flex flex-col h-full bg-white/5 backdrop-blur-3xl text-white">
      
      {/* Grid Controller Header */}
      <div className="flex items-center justify-between px-8 py-6 border-b border-white/10 shrink-0">
        <h2 className="text-xl font-bold tracking-widest">{format(currentMonth, 'MMMM yyyy')}</h2>
        <div className="flex gap-4">
          <button onClick={prevMonth} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors backdrop-blur-md border border-white/10 shadow-lg"><ChevronLeft className="w-5 h-5" /></button>
          <button onClick={nextMonth} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors backdrop-blur-md border border-white/10 shadow-lg"><ChevronRight className="w-5 h-5" /></button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-white/10 shrink-0">
        {weekDays.map((day) => (
          <div key={day} className="py-4 text-center text-[11px] font-bold tracking-[0.2em] opacity-50 border-r border-white/5 last:border-r-0">
            {day}
          </div>
        ))}
      </div>

      <div className="flex-1 relative overflow-hidden" style={{ perspective: 1200 }}>
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={currentMonth.toISOString()}
            custom={direction}
            variants={pageFlipVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="absolute inset-0 grid grid-cols-7 auto-rows-fr h-full"
          >
            {days.map((day) => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const isCurrentMonth = isSameMonth(day, monthStart);
              const isDayToday = isToday(day);
              const isStart = selectedStart ? isSameDay(day, selectedStart) : false;
              const isEnd = selectedEnd ? isSameDay(day, selectedEnd) : false;
              const isSelected = isStart || isEnd;
              const inRange = selectedStart && selectedEnd && isWithinInterval(day, { start: selectedStart, end: selectedEnd }) && !isSelected;
              
              const dayNotes = notes[dateStr] || [];

              return (
                <motion.div
                  key={day.toISOString()}
                  variants={itemDropVariants}
                  onClick={() => selectDate(day)}
                  className="relative flex flex-col items-center justify-center border-r border-b border-white/5 cursor-pointer"
                >
                  {/* Liquid Pill Background Logic connecting borders based on range position */}
                  {(inRange || isSelected) && (
                    <motion.div 
                      layout
                      initial={false}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      className={clsx(
                        "absolute inset-y-2 bg-[var(--theme-accent)]/80 shadow-[0_0_20px_var(--theme-accent)] backdrop-blur-md", 
                        {
                           // If start, curve left side, bleed right
                          "left-2 right-0 rounded-l-full": isStart && selectedEnd,
                          // If end, curve right side, bleed left
                          "left-0 right-2 rounded-r-full": isEnd && selectedStart,
                          // If single select, standalone pill
                          "inset-x-2 rounded-full": isStart && !selectedEnd,
                          // Within range, block perfectly squared across columns to link pills seamlessly!
                          "inset-x-0": inRange,
                        }
                      )}
                    />
                  )}

                  {/* Active Pulse for Today */}
                  {isDayToday && !isSelected && (
                    <motion.div 
                      animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.2, 0.5] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute w-12 h-12 bg-white/20 rounded-full"
                    />
                  )}

                  <MagneticNumber>
                    <span className={clsx("text-xl tracking-tighter transition-colors select-none", {
                      "font-black text-white": isSelected || isDayToday,
                      "font-medium opacity-100": isCurrentMonth && !isSelected && !isDayToday,
                      "font-normal opacity-20": !isCurrentMonth && !isSelected && !isDayToday,
                      "text-white": isSelected || inRange,
                    })}>
                      {format(day, 'd')}
                    </span>
                  </MagneticNumber>

                  {/* Contextual Note Tags mapped dynamically to dates */}
                  {dayNotes.length > 0 && (
                    <div className="absolute bottom-3 flex gap-1 z-20">
                      {dayNotes.map(n => (
                        <div key={n.id} className="px-2 py-[2px] bg-white/20 backdrop-blur-xl rounded border border-white/30 truncate max-w-[50px] shadow-sm">
                          <span className="text-[8px] font-bold text-white uppercase">{n.content}</span>
                        </div>
                      ))}
                    </div>
                  )}

                </motion.div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
