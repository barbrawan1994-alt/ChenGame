import React, { useEffect, useRef, useState } from 'react';
import { Focus, Minus, Plus } from 'lucide-react';

// The 2D renderer also covers startup, unsupported GPUs and lost WebGL contexts.
export default function FieldScene({ renderFallback, ...field }) {
  const host = useRef(null);
  const engine = useRef(null);
  const [ready, setReady] = useState(false);
  const [zoom, setZoom] = useState(0);
  const latest = useRef();

  useEffect(() => {
    latest.current = { ...field, zoom };
    engine.current?.update(latest.current);
  });

  useEffect(() => {
    let active = true;
    function stop() {
      engine.current?.dispose();
      engine.current = null;
      if (active) setReady(false);
    }
    import(/* webpackChunkName: "field-3d" */ '../field/scene').then(({ createField }) => {
      if (!active) return;
      engine.current = createField(host.current, stop);
      engine.current.update(latest.current);
      if (engine.current) setReady(true);
    }).catch(stop);
    return () => { active = false; stop(); };
  }, []);

  return <>
    {!ready && renderFallback()}
    <div className="field-landscape" ref={host} role="img" aria-label={`探索地图，当前位置 ${field.player.x}, ${field.player.y}`} />
    {ready && <div className="field-lens" role="group" aria-label="地图镜头">
      <button type="button" title="放大地图" aria-label="放大地图" disabled={zoom >= 3} onClick={() => setZoom(z => z + 1)}><Plus size={16}/></button>
      <button type="button" title="重置镜头" aria-label="重置镜头" onClick={() => setZoom(0)}><Focus size={16}/></button>
      <button type="button" title="缩小地图" aria-label="缩小地图" disabled={zoom <= -3} onClick={() => setZoom(z => z - 1)}><Minus size={16}/></button>
    </div>}
  </>;
}
