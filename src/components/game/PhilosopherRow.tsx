import { useState } from 'react';
import { PHILOSOPHERS_BY_ID } from '../../data/index';
import type { PhilosopherId } from '../../engine/index';

/** One 48×48 HOPPER_40 bust (shown at ×2) with the Korean name; falls back to a lettered pixel tile. */
function Bust({ id }: { readonly id: PhilosopherId }) {
  const p = PHILOSOPHERS_BY_ID[id];
  const [failed, setFailed] = useState(false);
  return (
    <figure className="pm-phil">
      <div className="pm-phil__frame pm-pixel-frame">
        {p.portraitPath && !failed ? (
          <img src={p.portraitPath} alt="" width={48} height={48} onError={() => setFailed(true)} />
        ) : (
          <span className="pm-phil__initial" aria-hidden="true">
            {p.nameKo.slice(0, 1)}
          </span>
        )}
      </div>
      <figcaption className="pm-phil__name">{p.nameKo}</figcaption>
    </figure>
  );
}

/** Small row of the real philosophers whose tradition the ending resembles (name only). */
export function PhilosopherRow({ ids }: { readonly ids: readonly PhilosopherId[] }) {
  return (
    <div className="pm-phil-row" aria-label="닮은 길을 걸었던 철학자들">
      <p className="pm-phil-row__label">닮은 길을 걸었던 철학자들</p>
      <div className="pm-phil-row__list">
        {ids.map((id) => (
          <Bust key={id} id={id} />
        ))}
      </div>
    </div>
  );
}
