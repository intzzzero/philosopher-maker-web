import { useState } from 'react';
import { PHILOSOPHERS_BY_ID } from '../../data/index';
import type { PhilosopherId } from '../../engine/index';

/** One 96×96 HOPPER_40 portrait (shown 1:1) with the Korean name; falls back to a lettered pixel tile. */
function Bust({ id }: { readonly id: PhilosopherId }) {
  const p = PHILOSOPHERS_BY_ID[id];
  const [failed, setFailed] = useState(false);
  return (
    <figure className="pm-phil">
      <div className="pm-phil__frame pm-pixel-frame">
        {p.portraitPath && !failed ? (
          <img src={p.portraitPath} alt="" width={96} height={96} onError={() => setFailed(true)} />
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

/** Small row of real historical figures (philosophers, writers, artists, scientists, musicians) whose path resembles this ending (name only). */
export function PhilosopherRow({ ids }: { readonly ids: readonly PhilosopherId[] }) {
  return (
    <div className="pm-phil-row" aria-label="닮은 길을 걸었던 사람들">
      <p className="pm-phil-row__label">닮은 길을 걸었던 사람들</p>
      <div className="pm-phil-row__list">
        {ids.map((id) => (
          <Bust key={id} id={id} />
        ))}
      </div>
    </div>
  );
}
