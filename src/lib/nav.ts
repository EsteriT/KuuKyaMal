export interface NavItem {
  path: string;
  label: string;
  /** Set for pages not built yet. */
  soon?: string;
}

export const NAV: { title: string; items: NavItem[] }[] = [
  {
    title: 'Learn',
    items: [
      { path: '/', label: 'Library' },
      { path: '/guides', label: 'Guides', soon: 'Learn-to-swim pathway, water safety, injury prevention, gear and pool etiquette. Coming in a later phase.' },
    ],
  },
  {
    title: 'Train',
    items: [
      { path: '/planner', label: 'Plan builder' },
      { path: '/tools', label: 'Calculators', soon: 'Calories, Critical Swim Speed, SWOLF and pace conversion. Coming in a later phase.' },
    ],
  },
  {
    title: 'Explore',
    items: [
      { path: '/compare', label: 'Compare strokes', soon: 'Effort, muscles and difficulty side by side. Coming in Phase 4.' },
      { path: '/sources', label: 'Sources' },
    ],
  },
];
