import React, { useEffect, useRef, useState } from 'react';
import { PawPrint, UserRound } from 'lucide-react';
import { generateSprite } from '../SpriteGenerator';
import { POKEDEX } from '../data/pets';

export default function ModelPortrait({ pet, role, art, size, alt }) {
  const element = useRef(null);
  const [source, setSource] = useState(art);
  const [failed, setFailed] = useState(false);
  const { id, name, type, isShiny, isFusedShiny } = pet || {};
  useEffect(() => {
    if (art && !failed) return;
    const target = element.current;
    let active = true, cancel;
    const fallback = () => {
      if (active) setSource(id ? generateSprite({ id, name, type, isShiny }, POKEDEX) || false : false);
    };
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      if (!window.WebGL2RenderingContext) { fallback(); return; }
      const resolution = target.clientWidth <= 96 ? 160 : 448;
      import(/* webpackChunkName: "portrait-studio" */ '../field/portraits').then(({ requestPortrait }) => {
        if (!active) return;
        cancel = requestPortrait(id ? {id,name,type,isShiny,isFusedShiny} : null,role,resolution,url => {
          if (url) setSource(url);
          else fallback();
        });
      }).catch(fallback);
    }, {rootMargin:'80px'});
    observer.observe(target);
    return () => { active = false; observer.disconnect(); cancel?.(); };
  }, [art, failed, role, id, name, type, isShiny, isFusedShiny]);

  if (source === false) {
    const Icon = id ? PawPrint : UserRound;
    return <Icon ref={element} className="model-portrait" role="img" aria-label={alt || name} size={size || '100%'} />;
  }
  return <img ref={element} src={source || undefined} className="model-portrait" alt={alt || name || ''}
    style={{ width:size || '100%', height:size || '100%', visibility:source ? 'visible' : 'hidden' }}
    onError={() => { setSource(null); setFailed(true); }} />;
}
