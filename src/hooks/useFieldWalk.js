import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { findFieldRoute, fieldDirection } from '../utils/expedition';

// Queue just one input. The next one requires a settled position from the normal
// movement handler, including all pickups, encounters and building pushbacks.
export function useFieldWalk({ grid, mapId, player, blocked, perform, unavailable }) {
  const [target, setTarget] = useState(null);
  const action = useRef();
  useLayoutEffect(() => { action.current = perform; });
  const { x, y, intent } = player;
  const path = useMemo(() => target && target.mapId === mapId
    ? findFieldRoute(grid, { x, y }, target) : null, [grid, mapId, x, y, target]);

  useLayoutEffect(() => {
    if (!target) return;
    if (blocked || !path?.length) { setTarget(null); return; }
    if (intent) return;
    const direction = fieldDirection({x, y}, path[0]);
    const timer = window.setTimeout(() => {
      // Clear before the last input: the center and gyms bounce the player back.
      if (path.length === 1 || !direction || document.hidden) setTarget(null);
      if (direction && !document.hidden) action.current(direction);
    }, 195);
    return () => window.clearTimeout(timer);
  }, [target, path, blocked, intent, x, y]);

  useEffect(() => {
    if (!target) return;
    const stop = () => setTarget(null);
    document.addEventListener('visibilitychange', stop);
    return () => document.removeEventListener('visibilitychange', stop);
  }, [target]);

  function start(cell) {
    const route = findFieldRoute(grid, player, cell);
    if (!route) unavailable();
    setTarget(route?.length ? { x:cell.x, y:cell.y, mapId } : null);
  }
  return { target, path, start, stop: () => setTarget(null) };
}
