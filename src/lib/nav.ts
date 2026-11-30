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
      { path: '/guides', label: 'Guides' },
    ],
  },
  {
    title: 'Train',
    items: [
      { path: '/planner', label: 'Plan builder' },
      { path: '/tools', label: 'Calculators' },
    ],
  },
  {
    title: 'Explore',
    items: [
      { path: '/compare', label: 'Compare strokes' },
      { path: '/sources', label: 'Sources' },
    ],
  },
];
