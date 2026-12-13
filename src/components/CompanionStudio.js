import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Camera, Focus, Heart, Moon, RotateCcw, RotateCw, Sun } from 'lucide-react';
import FieldDialog from './FieldDialog';

const attributes = [
  ['maxHp','体力','#73dfab'],['spd','速度','#ffd36c'],['p_atk','物攻','#fe9172'],
  ['p_def','物防','#6cd1f7'],['s_atk','特攻','#e5a4fa'],['s_def','特防','#7fafff'],
];

export default function CompanionStudio({party, getStats, types, renderAvatar, onClose}) {
  const [index,setIndex] = useState(() => Math.max(0,party.findIndex(p => p.currentHp>0)));
  const [night,setNight] = useState(false);
  const [studio,setStudio] = useState(null);
  const [fallback,setFallback] = useState(false);
  const host = useRef(null);
  const pet = party[index] || party[0], stats = getStats(pet);
  const peak = Math.max(1,...attributes.map(([key]) => stats[key]));

  useEffect(() => {
    if (fallback) return;
    let active = true, viewer;
    const fail = () => { if (active) setFallback(true); };
    import(/* webpackChunkName: "companion-studio" */ '../field/studio').then(({createStudio}) => {
      if (!active) return;
      viewer = createStudio(host.current,fail);
      setStudio(viewer);
    }).catch(fail);
    return () => { active = false; viewer?.dispose(); };
  },[fallback]);
  useLayoutEffect(() => { if (!fallback) studio?.show(pet); },[studio,pet,fallback]);
  useLayoutEffect(() => { if (!fallback) studio?.setNight(night); },[studio,night,fallback]);

  const controls = [
    [RotateCcw,'向左转',() => studio.turn(-Math.PI/4)],
    [Focus,'重置视角',() => studio.reset()],
    [RotateCw,'向右转',() => studio.turn(Math.PI/4)],
    [Heart,'打招呼',() => studio.react()],
    [night ? Sun : Moon,night ? '切换白天' : '切换星夜',() => setNight(v => !v)],
    [Camera,'保存照片',() => studio.photo(pet.name)],
  ];
  return <FieldDialog name="studio" label="伙伴展示" onClose={onClose}>
    <div className="studio-stage">
      {fallback ? <div className="studio-still">{renderAvatar(pet)}</div> : <>
        <div className="studio-view" ref={host} role="img" aria-label={`${pet.name}的三维模型`} title="拖动旋转，点击打招呼" />
        {studio && <div className="studio-tools" role="group" aria-label="展示操作">
          {controls.map(([Icon,title,action]) => <button key={title} type="button" onClick={action} title={title} aria-label={title}><Icon size={19}/></button>)}
        </div>}
      </>}
    </div>
    <div className="studio-details">
      <header aria-live="polite">
        <div>No. {String(pet.id).padStart(3,'0')} <b>Lv. {pet.level}</b></div>
        <h2>{pet.name}</h2>
        <div className="studio-types">
          {[pet.type,pet.secondaryType || pet.type2].filter(Boolean).map(type =>
            <span key={type}><i style={{background:types[type]?.color}}/>{types[type]?.name || type}</span>)}
          {(pet.isFusedShiny || pet.isShiny) && <b>{pet.isFusedShiny ? '融合闪光' : '闪光'}</b>}
        </div>
      </header>
      <div className="studio-stats">
        {attributes.map(([key,label,color]) => <div key={key}>
          <span>{label}</span><strong>{key==='maxHp' && `${Math.floor(pet.currentHp)}/`}{stats[key]}</strong>
          <div><i style={{background:color,width:`${stats[key]*100/peak}%`}}/></div>
        </div>)}
      </div>
      <nav aria-label="随行队伍">
        {party.map((p,i) => <button type="button" key={p.uid || i} title={p.name} aria-label={p.name}
          aria-pressed={pet===p} onClick={() => setIndex(i)}>{renderAvatar(p)}</button>)}
      </nav>
    </div>
  </FieldDialog>;
}
