import { createElement as h, useEffect, useId, useState, useSyncExternalStore } from 'react';
import type { ComponentType, ReactNode } from 'react';
import type { fields } from '@keystatic/core';
import previewData from './previews.json';

type Field = ReturnType<typeof fields.object>['fields'][string];
type Preview = { image: string; box: number[]; precise: boolean };
type Location = { page: string; anchor: string; fallback: Preview; fields: Record<string, Preview> };
const locations: Record<string, Location> = previewData;
const website = 'https://entrepreneurs-at-play.vercel.app';
const STORAGE_KEY = 'ep-editor-visual-guide';

// Global preview mode: ON by default so Dr. Che immediately sees where every field
// appears on the website without hunting for a tiny link.
let showAll = true;
if (typeof window !== 'undefined') {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'off') showAll = false;
  } catch { /* ignore storage errors */ }
}
let singleOpen: string | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const getShowAll = () => showAll;
const getSingleOpen = () => singleOpen;
const serverShowAll = () => true;
const serverSingleOpen = () => null;

export function setVisualGuideVisible(next: boolean) {
  showAll = next;
  if (next) singleOpen = null;
  if (typeof window !== 'undefined') {
    try { window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off'); } catch { /* ignore */ }
  }
  notify();
}

export function useVisualGuideVisible() {
  return useSyncExternalStore(subscribe, getShowAll, serverShowAll);
}

function toggleSingle(id: string) {
  singleOpen = singleOpen === id ? null : id;
  notify();
}

export function VisualGuideToggle() {
  const on = useVisualGuideVisible();
  return h('button', {
    type: 'button',
    onClick: () => setVisualGuideVisible(!on),
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      padding: '6px 12px',
      borderRadius: 999,
      border: '1px solid ' + (on ? '#6041cb' : 'currentColor'),
      background: on ? '#6041cb' : 'transparent',
      color: on ? '#fff' : 'inherit',
      cursor: 'pointer',
      font: 'inherit',
      fontSize: 13,
      fontWeight: 600,
    },
  }, on ? 'Website previews: ON (click to hide)' : 'Website previews: OFF (click to show)');
}

function locate(path: string) {
  const keys = path.split('.');
  const field = keys.at(-1)!;
  while (keys.length > 0) {
    const found = locations[keys.join('.')];
    if (found) {
      const match = found.fields[field];
      return { ...found, preview: match || { ...found.fallback, precise: false } };
    }
    keys.pop();
  }
}

function Marker({ preview, large = false }: { preview: Preview; large?: boolean }) {
  const [x, y, width, height] = preview.box;
  const fullWidth = width > 0.72;
  const fromTop = fullWidth && y > 0.16;
  const fromBottom = fullWidth && !fromTop && y + height < 0.84;
  const fromRight = !fullWidth && x < 0.18;

  let tipX = Math.max(0.12, x);
  let tipY = Math.max(0.08, Math.min(0.91, y + height / 2));
  let transform = 'translate(-100%, -50%)';

  if (fromTop) {
    tipX = Math.max(0.15, Math.min(0.85, x + width / 2));
    tipY = Math.max(0.1, y);
    transform = 'translate(-50%, -100%) rotate(90deg)';
  } else if (fromBottom) {
    tipX = Math.max(0.15, Math.min(0.85, x + width / 2));
    tipY = Math.min(0.9, y + height);
    transform = 'translate(-50%, 0%) rotate(-90deg)';
  } else if (fromRight) {
    tipX = Math.min(0.88, x + width);
    transform = 'translateY(-50%) scaleX(-1)';
  }

  const arrowW = large ? 48 : 34;
  const arrowH = large ? 36 : 26;

  return h('div', { 'aria-hidden': true, style: { position: 'absolute', inset: 0, pointerEvents: 'none' } },
    preview.precise && h('span', { style: {
      position: 'absolute', left: x * 100 + '%', top: y * 100 + '%',
      width: width * 100 + '%', height: height * 100 + '%',
      outline: (large ? '3px' : '2px') + ' solid #6041cb',
      boxShadow: '0 0 0 3px rgba(255,255,255,0.95)',
      borderRadius: 4,
    } }),
    h('svg', {
      width: arrowW, height: arrowH, viewBox: '0 0 40 30',
      style: {
        position: 'absolute', left: tipX * 100 + '%', top: tipY * 100 + '%',
        transform,
        filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.45))',
        overflow: 'visible',
      },
    }, h('path', { d: 'M4 10h18V4l15 11-15 11v-6H4z', fill: '#6041cb', stroke: '#fff', strokeWidth: 2.2, strokeLinejoin: 'round' })),
  );
}

function ZoomModal({ label, preview, href, onClose }: {
  label: string; preview: Preview; href: string; onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return h('div', {
    role: 'dialog',
    'aria-modal': true,
    'aria-label': 'Larger website preview for ' + label,
    onClick: onClose,
    style: {
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(15, 18, 14, 0.78)',
      display: 'grid', placeItems: 'center', padding: 20,
    },
  },
    h('div', {
      onClick: (e: MouseEvent) => e.stopPropagation(),
      style: {
        maxWidth: 880, width: '100%', maxHeight: '92vh', overflow: 'auto',
        background: '#faf8fc', color: '#23261f',
        borderRadius: 14, padding: 16,
        boxShadow: '0 20px 50px rgba(0,0,0,0.4)',
      },
    },
      h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 10 } },
        h('strong', { style: { fontSize: 15 } }, label),
        h('button', {
          type: 'button', onClick: onClose,
          style: {
            padding: '5px 12px', borderRadius: 8, border: '1px solid #c9c4d4',
            background: '#fff', color: '#23261f', cursor: 'pointer', font: 'inherit', fontSize: 13, fontWeight: 600,
          },
        }, 'Close'),
      ),
      h('div', { style: { position: 'relative', overflow: 'hidden', borderRadius: 8, background: '#fff', border: '1px solid #e2deeb' } },
        h('img', { src: '/visual-guide/' + preview.image, alt: '', style: { display: 'block', width: '100%', height: 'auto' } }),
        h(Marker, { preview, large: true }),
      ),
      h('p', { style: { fontSize: 13, margin: '10px 0 0', lineHeight: 1.5, color: '#454050' } },
        preview.image.includes('-seo-')
          ? 'Example of how this appears in Google search or when sharing a link. '
          : preview.precise
            ? 'The purple arrow points to where this edit appears on the website. '
            : 'This shows the section on the website where this setting applies. ',
        h('a', { href, target: '_blank', rel: 'noopener noreferrer', style: { color: '#4c2db3', fontWeight: 600, textDecoration: 'underline' } }, 'Open live page ↗'),
      ),
    ),
  );
}

function FieldLocation({ label, location, children }: {
  label: string; location: NonNullable<ReturnType<typeof locate>>; children: ReactNode;
}) {
  const id = useId();
  const allVisible = useVisualGuideVisible();
  const single = useSyncExternalStore(subscribe, getSingleOpen, serverSingleOpen) === id;
  const [zoomed, setZoomed] = useState(false);
  const shown = allVisible || single;
  const { preview, page, anchor } = location;
  const liveHref = website + page + anchor;

  return h('div', {
    style: {
      display: 'grid',
      alignItems: 'start',
      columnGap: 18,
      rowGap: 10,
      gridTemplateColumns: shown ? 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))' : 'minmax(0, 1fr)',
    },
  },
    h('div', { style: { minWidth: 0 } },
      children,
      !allVisible && h('button', {
        type: 'button',
        onClick: () => toggleSingle(id),
        'aria-expanded': shown,
        'aria-controls': shown ? id : undefined,
        'aria-label': (shown ? 'Hide website preview for ' : 'Show where this appears on website: ') + label,
        style: {
          appearance: 'none', color: 'inherit', background: 'transparent', border: 'none',
          cursor: 'pointer', font: 'inherit', fontSize: 12, marginTop: 6, padding: '4px 2px',
          textDecoration: 'underline', textUnderlineOffset: 3, opacity: 0.85,
        },
      }, shown ? 'Hide website preview' : 'Show where this appears on website'),
    ),
    shown && h('figure', {
      id,
      'aria-label': 'Website preview for ' + label,
      style: {
        margin: 0,
        padding: 8,
        borderRadius: 10,
        border: '1px solid #d5cfe3',
        color: '#292334',
        background: '#faf8fc',
      },
    },
      h('button', {
        type: 'button',
        onClick: () => setZoomed(true),
        title: 'Click to see a larger preview',
        'aria-label': 'Enlarge website preview for ' + label,
        style: {
          display: 'block', width: '100%', padding: 0, border: 'none', background: '#fff',
          borderRadius: 6, overflow: 'hidden', position: 'relative', cursor: 'zoom-in',
          textAlign: 'left',
        },
      },
        h('img', {
          src: '/visual-guide/' + preview.image,
          alt: '',
          loading: 'lazy',
          style: { display: 'block', width: '100%', height: 'auto' },
        }),
        h(Marker, { preview }),
      ),
      h('figcaption', {
        style: {
          fontSize: 11.5, marginTop: 6, lineHeight: 1.45,
          display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6,
        },
      },
        h('span', { style: { color: '#454050' } },
          preview.image.includes('-seo-') ? 'Search / share preview'
            : preview.precise ? 'Where this appears' : 'Section on website',
        ),
        h('span', { style: { display: 'inline-flex', gap: 8, alignItems: 'center' } },
          h('button', {
            type: 'button',
            onClick: () => setZoomed(true),
            style: {
              appearance: 'none', border: 'none', background: 'transparent', padding: 0,
              color: '#4c2db3', cursor: 'pointer', font: 'inherit', fontWeight: 600, textDecoration: 'underline',
            },
          }, 'Zoom'),
          h('a', {
            href: liveHref,
            target: '_blank',
            rel: 'noopener noreferrer',
            style: { color: '#4c2db3', fontWeight: 600, textDecoration: 'underline' },
          }, 'Open page ↗'),
        ),
      ),
    ),
    zoomed && h(ZoomModal, { label, preview, href: liveHref, onClose: () => setZoomed(false) }),
  );
}

export function visualGuide(schema: Record<string, Field>, page: string): Record<string, Field> {
  return Object.fromEntries(Object.entries(schema).map(([key, field]) =>
    [key, key === 'editorGuide' ? field : withLocation(field, page + '.' + key)],
  ));
}

function withLocation(field: Field, path: string): Field {
  switch (field.kind) {
    case 'object':
      return { ...field, fields: visualGuide(field.fields, path) };
    case 'array':
      return { ...field, element: withLocation(field.element, path) };
    case 'conditional':
      return { ...field, discriminant: withLocation(field.discriminant, path) as typeof field.discriminant };
    case 'form': {
      const location = locate(path);
      if (!location || !('label' in field) || !field.label) return field;
      const label = field.label;
      const Input: ComponentType<any> = field.Input;
      return {
        ...field,
        Input: (props: any) => h(FieldLocation, { label, location, children: h(Input, props) }),
      } as Field;
    }
    default:
      return field;
  }
}
