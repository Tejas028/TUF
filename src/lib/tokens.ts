export const THEMES = {
  spring: {
    gradientStart: '#00F2FE',
    gradientEnd: '#4FACFE',
    accent: '#00B4DB',
  },
  summer: {
    gradientStart: '#FAD961',
    gradientEnd: '#F76B1C',
    accent: '#F76B1C',
  },
  autumn: {
    gradientStart: '#E2D1C3',
    gradientEnd: '#9B2323',
    accent: '#B03A2E',
  },
  winter: {
    gradientStart: '#E6E9F0',
    gradientEnd: '#EEF1F5',
    accent: '#7FB3D5',
  },
};

export const SEASONS = [
  // Jan–Feb: Winter
  { accent: '#7FB3D5', accentRgb: '127,179,213', highlighter: 'rgba(127,179,213,0.25)', img: 'https://images.unsplash.com/photo-1478719059408-592965723cbc?w=1800&q=85&fit=crop' },
  { accent: '#7FB3D5', accentRgb: '127,179,213', highlighter: 'rgba(127,179,213,0.25)', img: 'https://images.unsplash.com/photo-1504701954957-2010ec3bcec1?w=1800&q=85&fit=crop' },
  // Mar–May: Spring
  { accent: '#4FACFE', accentRgb: '79,172,254', highlighter: 'rgba(79,172,254,0.25)', img: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=1800&q=85&fit=crop' },
  { accent: '#00B4DB', accentRgb: '0,180,219', highlighter: 'rgba(0,180,219,0.22)', img: 'https://images.unsplash.com/photo-1462275646964-a0e3386b89fa?w=1800&q=85&fit=crop' },
  { accent: '#22c55e', accentRgb: '34,197,94', highlighter: 'rgba(34,197,94,0.22)', img: 'https://images.unsplash.com/photo-1587595431973-160d0d94add1?w=1800&q=85&fit=crop' },
  // Jun–Aug: Summer
  { accent: '#F76B1C', accentRgb: '247,107,28', highlighter: 'rgba(247,107,28,0.2)', img: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1800&q=85&fit=crop' },
  { accent: '#FAD961', accentRgb: '250,217,97', highlighter: 'rgba(250,217,97,0.3)', img: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1800&q=85&fit=crop' },
  { accent: '#f59e0b', accentRgb: '245,158,11', highlighter: 'rgba(245,158,11,0.25)', img: 'https://images.unsplash.com/photo-1473773508845-188df298d2d1?w=1800&q=85&fit=crop' },
  // Sep–Nov: Autumn
  { accent: '#B03A2E', accentRgb: '176,58,46', highlighter: 'rgba(176,58,46,0.2)', img: 'https://images.unsplash.com/photo-1444459094717-a39f1e3e0903?w=1800&q=85&fit=crop' },
  { accent: '#e67e22', accentRgb: '230,126,34', highlighter: 'rgba(230,126,34,0.25)', img: 'https://images.unsplash.com/photo-1511497584788-876760111969?w=1800&q=85&fit=crop' },
  { accent: '#9B2323', accentRgb: '155,35,35', highlighter: 'rgba(155,35,35,0.2)', img: 'https://images.unsplash.com/photo-1428592953211-077101b2021b?w=1800&q=85&fit=crop' },
  // Dec: Winter
  { accent: '#7FB3D5', accentRgb: '127,179,213', highlighter: 'rgba(127,179,213,0.25)', img: 'https://images.unsplash.com/photo-1445543949571-ffc3e0e2f55e?w=1800&q=85&fit=crop' },
];

export const SUGGESTED_INTENTIONS: Record<number, string[]> = {
  0: ['Embrace fresh starts', 'Set clear goals for the year', 'Practice gratitude daily'],
  1: ['Show love to those who matter', 'Learn something new', 'Declutter your space'],
  2: ['Plant seeds of change', 'Welcome new beginnings', 'Spring clean your mind'],
  3: ['Appreciate growth', 'Spring cleaning', 'Connect with nature'],
  4: ['Celebrate small victories', 'Nurture your garden', 'Write letters to friends'],
  5: ['Soak in the sunshine', 'Start a summer project', 'Practice mindfulness outdoors'],
  6: ['Travel and explore', 'Read under the stars', 'Stay hydrated and active'],
  7: ['Reflect on the year so far', 'Plan autumn goals', 'Enjoy long evenings'],
  8: ['Harvest your efforts', 'Prepare for the new season', 'Revisit your resolutions'],
  9: ['Let go of what doesn\'t serve you', 'Embrace change', 'Cozy up with a book'],
  10: ['Practice generosity', 'Count your blessings', 'Prepare for winter'],
  11: ['Reflect on the year', 'Celebrate achievements', 'Rest and recharge'],
};

export const getSeason = (monthIndex: number): keyof typeof THEMES => {
  if (monthIndex >= 2 && monthIndex <= 4) return 'spring';
  if (monthIndex >= 5 && monthIndex <= 7) return 'summer';
  if (monthIndex >= 8 && monthIndex <= 10) return 'autumn';
  return 'winter';
};

export const DESIGN_TOKENS = {
  colors: {
    googleBlue: '#1A73E8',
    googleTeal: '#00897B',
    surface: '#FFFFFF',
    background: '#F8F9FA',
    border: '#E8EAED',
    hover: '#F1F3F4',
    textPrimary: '#1a1a1a',
    textSecondary: '#5F6368',
    activeBg: '#E8F0FE',
    searchHighlight: '#FBC02D',
  },
  shadows: {
    m3_level1: '0 1px 2px rgba(0,0,0,0.3), 0 1px 3px 1px rgba(0,0,0,0.15)',
    m3_level2: '0 1px 2px rgba(0,0,0,0.3), 0 2px 6px 2px rgba(0,0,0,0.15)',
    m3_level3: '0 4px 8px 3px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.3)',
    // Physical depth tokens
    selectedDate: '0 4px 14px rgba(26,115,232,0.35), 0 1px 3px rgba(26,115,232,0.2), inset 0 1px 0 rgba(255,255,255,0.2)',
    floatingCard: '0 8px 32px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)',
    binderShadow: 'inset 0 6px 20px rgba(0,0,0,0.12), inset 0 2px 6px rgba(0,0,0,0.08)',
    glassmorphInset: 'inset 0 2px 10px rgba(0,0,0,0.05), inset 0 0 0 1px rgba(0,0,0,0.02)',
  },
  spacing: (unit: number) => `${unit * 4}px`,
};
