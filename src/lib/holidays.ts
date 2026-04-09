import { isSameDay, startOfMonth, endOfMonth } from 'date-fns';

export interface Holiday {
  date: string;
  name: string;
}

export const HOLIDAYS: Holiday[] = [
  { date: '2026-01-26', name: 'Republic Day' },
  { date: '2026-03-03', name: 'Holi' },
  { date: '2026-03-20', name: 'Eid al-Fitr' },
  { date: '2026-03-29', name: 'Rama Navami' },
  { date: '2026-04-14', name: 'Dr. Ambedkar Jayanti' },
  { date: '2026-04-18', name: 'Good Friday' },
  { date: '2026-05-01', name: 'Labour Day' },
  { date: '2026-05-27', name: 'Eid al-Adha' },
  { date: '2026-08-15', name: 'Independence Day' },
  { date: '2026-08-25', name: 'Ganesh Chaturthi' },
  { date: '2026-10-02', name: 'Gandhi Jayanti' },
  { date: '2026-10-20', name: 'Dussehra' },
  { date: '2026-10-21', name: 'Dussehra' },
  { date: '2026-11-08', name: 'Diwali' },
  { date: '2026-11-09', name: 'Diwali' },
  { date: '2026-12-25', name: 'Christmas' },
];

export function getHolidaysForMonth(monthDate: Date): Holiday[] {
  const start = startOfMonth(monthDate);
  const end = endOfMonth(monthDate);
  
  return HOLIDAYS.filter(h => {
    const hDate = new Date(h.date);
    return hDate >= start && hDate <= end;
  });
}

export function isHoliday(date: Date): Holiday | undefined {
  return HOLIDAYS.find(h => isSameDay(new Date(h.date), date));
}
