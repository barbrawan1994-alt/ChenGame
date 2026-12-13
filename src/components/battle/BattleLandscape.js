import React, { useEffect, useState } from 'react';

// Background plates are rendered once per arena. Combat effects stay on their own layer.
export default function BattleLandscape({ biome }) {
  const [source, setSource] = useState(null);
  useEffect(() => {
    let active = true;
    import(/* webpackChunkName: "battle-landscape" */ '../../field/arena').then(({ renderArena }) => {
      if (active) setSource(renderArena(biome));
    }).catch(() => { if (active) setSource(null); });
    return () => { active = false; };
  }, [biome]);
  return <img className={`battle-backdrop${source ? ' arena-plate' : ''}`}
    src={source || 'assets/spirit-ui-sky-bg.webp'} alt="" />;
}
