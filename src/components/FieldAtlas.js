import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Castle, Compass, Crosshair, Flag, Gift, HeartPulse, MapPinned, Navigation } from 'lucide-react';
import { drawAtlas } from '../field/atlas';
import { fieldName, findFieldRoute } from '../utils/expedition';
import FieldDialog from './FieldDialog';

const categories = [
  ['主线', Flag, []], ['补给', HeartPulse, [8]], ['宝箱', Gift, [4,30]], ['道馆', Castle, [9]],
];
const same = (a,b) => a && b && a.x === b.x && a.y === b.y;

function Survey({ grid, pattern, player, objective, route, target, onSelect }) {
  const canvas = useRef(null);
  const compact = !onSelect, w = grid[0].length, h = grid.length;
  useLayoutEffect(() => drawAtlas(canvas.current,grid,pattern,compact),[grid,pattern,compact]);
  const point = ({x,y}) => ({ left:`${(x+.5)*100/w}%`, top:`${(y+.5)*100/h}%` });
  function pick(e) {
    const bounds = canvas.current.getBoundingClientRect();
    const x = Math.floor((e.clientX-bounds.left)*w/bounds.width);
    const y = Math.floor((e.clientY-bounds.top)*h/bounds.height);
    if (grid[y]?.[x] == null) return;
    if (e.type === 'click') onSelect({x,y});
    else canvas.current.title = `${fieldName(grid,{x,y},objective)} (${x}, ${y})`;
  }
  function key(e) {
    const delta = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if (!delta) return;
    e.preventDefault();
    const x = target.x+delta[0], y = target.y+delta[1];
    if (grid[y]?.[x] != null) onSelect({x,y});
  }
  return <span className="survey" style={{aspectRatio:`${w}/${h}`}}>
    <canvas ref={canvas} tabIndex={compact ? undefined : 0} aria-label={compact ? undefined : '选择地图坐标'}
      onClick={compact ? undefined : pick} onPointerMove={compact ? undefined : pick} onKeyDown={compact ? undefined : key} />
    {!!route?.length && <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline points={[player,...route].map(c=>`${c.x+.5},${c.y+.5}`).join(' ')} fill="none" stroke="#204a45" strokeWidth=".52" strokeLinejoin="round"/>
      <polyline points={[player,...route].map(c=>`${c.x+.5},${c.y+.5}`).join(' ')} fill="none" stroke="#ffed82" strokeWidth=".22" strokeDasharray=".39 .16" strokeLinejoin="round"/>
    </svg>}
    {objective && <i className="survey-objective" style={point(objective)}>!</i>}
    <i className="survey-player" style={point(player)}/>
    {target && <i className={`survey-cross${route ? '' : ' unreachable'}`} style={point(target)} />}
  </span>;
}

export function FieldNavigator({ onOpen, ...map }) {
  return <button className="field-navigator" type="button" title="区域全景" aria-label="区域全景" onClick={onOpen}>
    <Survey {...map}/><span><Compass size={15}/>全景</span>
  </button>;
}

export default function FieldAtlas({ grid, player, pattern, name, objective, initial, onWalk, onClose }) {
  const [target, setTarget] = useState(initial || objective || player);
  const path = useMemo(() => findFieldRoute(grid,player,target), [grid,player,target]);
  const landmarks = useMemo(() => categories.map(([, ,tiles],i) => {
    if (!i) return objective ? [objective] : [];
    const cells = [];
    grid.forEach((row,y) => row.forEach((tile,x) => {
      if (!tiles.includes(tile)) return;
      const route = findFieldRoute(grid,player,{x,y});
      if (route) cells.push({x,y,steps:route.length});
    }));
    return cells.sort((a,b) => a.steps-b.steps);
  }), [grid,player,objective]);
  const label = fieldName(grid,target,objective);
  return <FieldDialog name="field-atlas" label="区域全景" onClose={onClose}>
    <header><Compass size={25}/><h2>{name}</h2><span>区域全景</span></header>
    <Survey grid={grid} pattern={pattern} player={player} objective={objective} route={path} target={target} onSelect={setTarget}/>
    <nav aria-label="区域地标">
      <button type="button" title="我的位置" onClick={()=>setTarget(player)}><Crosshair size={18}/></button>
      {categories.map(([title,Icon],i) => {
        const choices = landmarks[i], at = choices.findIndex(c => same(c,target));
        return <button type="button" key={title} disabled={!choices.length} aria-pressed={at>=0}
          onClick={()=>setTarget(choices[(at+1)%choices.length])}>
          <Icon size={16}/>{title}{choices.length>1 && <small>{at>=0 ? `${at+1}/` : ''}{choices.length}</small>}
        </button>;
      })}
    </nav>
    <footer>
      <MapPinned size={23}/><div aria-live="polite"><strong>{same(player,target) ? '我的位置' : label}</strong>
        <span>{target.x}, {target.y} · {path ? `${path.length} 步` : '暂无直达路线'}</span></div>
      <button type="button" className="atlas-go" disabled={!path?.length} onClick={()=>onWalk(target)}><Navigation size={17}/>前往</button>
    </footer>
  </FieldDialog>;
}
