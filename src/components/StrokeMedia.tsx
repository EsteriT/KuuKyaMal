import { useState } from 'react';
import { Play } from 'lucide-react';
import type { Media } from '../types/swim';

const ANGLE_LABEL: Record<Media['angle'], string> = { side: 'Side', above: 'From above', front: 'Front' };
const base = import.meta.env.BASE_URL;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Looping stroke animation with camera-angle tabs and a licence credit. */
export function StrokeMedia({ media, name }: { media: Media[]; name: string }) {
  const [i, setI] = useState(0);
  // Respect "reduce motion": show a play button instead of auto-looping.
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const m = media[i];
  if (!m) return null;

  return (
    <figure className="media">
      {media.length > 1 && (
        <div className="media-tabs" role="tablist" aria-label={`${name} camera angle`}>
          {media.map((x, n) => (
            <button key={x.src} role="tab" aria-selected={n === i} className="pill small" onClick={() => setI(n)}>
              {ANGLE_LABEL[x.angle]}
            </button>
          ))}
        </div>
      )}
      <div className="media-frame">
        {playing ? (
          <img src={base + m.src} alt={m.alt} loading="lazy" decoding="async" />
        ) : (
          <button className="media-play" onClick={() => setPlaying(true)}>
            <Play size={20} /> Play animation
            <span className="sr-only">: {m.alt}</span>
          </button>
        )}
      </div>
      <figcaption className="media-credit">
        Animation:{' '}
        <a href={m.credit.url} target="_blank" rel="noreferrer">{m.credit.author}</a>, Wikimedia Commons ·{' '}
        <a href={m.credit.licenseUrl} target="_blank" rel="noreferrer">{m.credit.license}</a>
      </figcaption>
    </figure>
  );
}
