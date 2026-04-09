# 🗓 Kinetic — Wall Calendar

**[🌟 Live Demo](https://calendar-two-silk.vercel.app/)**

Welcome to the Kinetic Wall Calendar — a hyper-realistic, highly animated, and deeply interactive interpretation of the physical daily planner built for the modern web.

## 🛠 Tech Stack
- **Framework**: Next.js 14
- **UI Library**: React
- **Animation**: Framer Motion
- **Date Management**: `date-fns`
- **State Management**: Zustand
- **Styling**: Tailwind CSS

## ✨ Key Features
- **Month-Specific Hero Images**: Dynamic contextual headers mapped beautifully to each month.
- **Range Selection**: Highly tactile interval marking tools drawing elegant visual lines to sustained events.
- **Deep Day Drawer**: Click any specific day to open a right-aligned springing drawer packing localized Notes, measurable time-based Routines, and prioritized Reminders tabs.
- **Indian Holiday Markers**: Saffron-colored regional specific date tracking dots (e.g. Dr. Ambedkar Jayanti) placed directly into the main grid format.
- **Month Progress Bar**: A sleek timeline gauge running the bottom width of the module summarizing the elapsed days across the active month.
- **Spiral Binding**: Grounding the digital tool inside physical skeuomorphic mounting shadows.

## 📐 Design Decisions
- **Left-Paneled Notes**: We structured the persistent reflection space directly to the left edge to explicitly mirror a physical wall calendar's natural structural layout, leaning fully into natural, tactile expectations.
- **Season-Specific Imagery**: Evolving ambient headers and accent color extraction enforces the physical passage of time passively, changing visual themes as the months turn.
- **Cream Background Palette**: Eliminating hard digital white hex values (`#FFF`) for deep analog paper shades (`#FAF9F6`), preventing harsh structural eye strain and pushing a premium cardstock identity.

## 🎬 Animations
We treat motion as critical UI context feedback rather than just decorative afterthoughts:
1. **Month Slide Transition**: A solid, horizontal ease translation sliding seamlessly backward/forward adjacent timeframe navigations.
2. **Hero Crossfade**: Soft focal transitions fading dynamic image swap injections natively on month changes without jarring DOM flashes.
3. **Stagger Entrance**: A mathematical delay cascading the raw cell arrays, dropping date modules down systematically.
4. **Progress Bar Animate-In**: Springing horizontal tracking matching underlying completion logic sweeping dynamically across the active month container.
5. **Drawer Spring Slide**: A friction-bounded physical reveal pulling the complex toolset outward smoothly upon date inspection.

## 🚀 How to Run Locally

To spin up this project on your local machine, run the following two commands:

```bash
npm install 
npm run dev
```
