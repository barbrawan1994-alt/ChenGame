import * as THREE from 'three';
import { buildLandscape } from './landscape';
import { explorer, modelKit, removeBatch } from './models';
import { companion } from './companion';
import { fieldName } from '../utils/expedition';

const elevation = 53 * Math.PI / 180;
const pitch = Math.sin(elevation), rise = Math.cos(elevation);
const clamp = THREE.MathUtils.clamp;
const directions = { up: Math.PI, down: 0, left: -Math.PI/2, right: Math.PI/2 };
const heights = {4:.56, 8:1.4, 9:1.6, 14:1.28, 15:.86, 18:.9, 30:.56, 99:.95};

export function createField(host, onFailure) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  const canvas = renderer.domElement;
  const kit = modelKit();
  const world = new THREE.Scene(), actors = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100);
  camera.rotation.x = -elevation;
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  host.appendChild(canvas);
  canvas.addEventListener('webglcontextlost', onFailure);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sun = new THREE.DirectionalLight('#fff1cd', 2.17);
  const sky = new THREE.HemisphereLight('#f0f7ff', '#b0a4c7', 1.94);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left:-23, right:23, top:21, bottom:-21, near:.1, far:85 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -.00033;
  sun.shadow.normalBias = .029;
  sun.position.set(1, 25, 20);
  sun.target.position.set(15, 0, 11);
  world.add(sky, sun, sun.target);
  const key = new THREE.DirectionalLight('#fff2dc', 2.27);
  key.position.set(-3, 7, 4);
  actors.add(new THREE.HemisphereLight('#fffaff', '#ffe5cf', 2.16), key);
  const hero = kit.batch(add => explorer(add, 0, 0, '#0b90af', true));
  const cursor = kit.batch(add => {
    add('ring', '#0a6662', 0, .005, 0, 1.115, 1, 1.115);
    add('ring', '#fff590', 0, .024, 0, 1.019, 1, 1.019);
    add('ring', '#fff', 0, .042, 0, .93, 1, .93);
  }, false, true);
  actors.add(hero, cursor);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.428, 28), new THREE.MeshBasicMaterial({color:'#0c3231',transparent:true,opacity:.32}));
  shadow.rotation.x = -Math.PI/2;
  world.add(shadow);

  let land, pet, trail, data, markerKey, trailKey, petKey;
  let width = 0, height = 0, scale = 0, cx, cz, raf = 0, previous = 0, time = 0;
  let disposed = false, dirty = true;
  const marks = [];
  const reticle = document.createElement('div');
  reticle.className = 'field-reticle';
  reticle.hidden = true;
  host.appendChild(reticle);
  let pointer = null, lastProjection = '';

  function clearLandscape() {
    if (!land) return;
    for (const group of [land.structures, land.flora, land.ripples]) removeBatch(group);
    land.floor.removeFromParent();
    land.floor.geometry.dispose();
    land.floor.material.map.dispose();
    land.floor.material.dispose();
  }

  function setMarkers() {
    if (pointer?.target !== canvas) {
      pointer = null;
      reticle.hidden = true;
    }
    marks.splice(0).forEach(({el}) => el.remove());
    const mark = (x,z,y,kind,label,title) => {
      const el = document.createElement('span');
      el.className = `scene-pin ${kind}`;
      el.textContent = label;
      el.title = title;
      el.dataset.x = x;
      el.dataset.y = z;
      host.appendChild(el);
      marks.push({x,z,y,el});
    };
    const goal = data.objective;
    if (goal) mark(goal.x, goal.y, goal.kind === 'gym' ? 2.27 : 1.75, 'story', '!', goal.name);
    land.markers.forEach(({x,z,tile}) => {
      if (goal?.x === x && goal.y === z) return;
      const trade = tile === 16 || tile === 24;
      mark(x,z,1.61,trade ? 'gold' : tile === 23 ? 'duel' : 'event', trade ? '¤' : '!', fieldName(data.grid,{x,y:z}));
    });
  }

  function update(next) {
    if (disposed) return;
    try {
      const rebuild = data?.grid !== next.grid || data?.mapId !== next.mapId;
      const snap = !data || data.mapId !== next.mapId || Math.hypot(next.player.x - hero.position.x, next.player.y - hero.position.z) > 2;
      const goal = next.objective;
      const markerId = `${goal?.kind}:${goal?.name}:${goal?.x},${goal?.y}`;
      const routeId = next.route?.map(cell => cell.x+','+cell.y).join(';');
      const leader = next.leader;
      const companionId = `${leader?.id}:${leader?.type}:${leader?.name}:${leader?.isShiny}:${leader?.isFusedShiny}`;
      dirty ||= rebuild || next.paused !== data.paused || next.blocked !== data.blocked || next.zoom !== data.zoom || next.phase !== data.phase || next.weather !== data.weather ||
        data.player !== next.player || data.facing !== next.facing || markerKey !== markerId || routeId !== trailKey || petKey !== companionId;
      data = next;
      if (rebuild) {
        clearLandscape();
        land = buildLandscape(kit, data);
        world.add(land.floor, land.flora, land.structures, land.ripples);
        renderer.shadowMap.needsUpdate = true;
      }
      if (rebuild || markerKey !== markerId) {
        markerKey = markerId;
        setMarkers();
      }
      if (routeId !== trailKey) {
        trailKey = routeId;
        removeBatch(trail);
        trail = kit.batch(add => next.route?.forEach(({x,y}, i) => {
          const prev = next.route[i-1] || next.player;
          add('cylinder', '#115965', x,.053,y,.33,.06);
          add('cylinder', '#fff6a1', x,.089,y,.227,.04);
          add('ball', '#fff6a1', (prev.x+x)/2,.06,(prev.y+y)/2,.115);
          if (i === next.route.length - 1) add('ring','#ffea64',x,.08,y,1.28,1,1.28);
        }), false, true);
        actors.add(trail);
      }
      if (petKey !== companionId) {
        petKey = companionId;
        removeBatch(pet);
        pet = leader ? kit.batch(add => companion(add, leader)) : null;
        if (pet) {
          pet.scale.setScalar(.228);
          pet.position.set(data.player.x + .552, .1, data.player.y + .278);
          actors.add(pet);
        }
      }
      if (snap) {
        hero.position.set(next.player.x, 0, next.player.y);
        hero.rotation.y = directions[data.facing] || 0;
        pet?.position.set(next.player.x + .552, .1, next.player.y + .278);
      }
      const night = next.phase === 'NIGHT';
      sun.color.set(night ? '#b3cdff' : next.phase === 'DUSK' ? '#ffbd7c' : '#fff1cd');
      sun.intensity = night ? 1.24 : next.weather === 'CLEAR' ? 2.17 : 1.62;
      sky.color.set(night ? '#bec5ff' : '#f0f7ff');
      if (dirty && !raf) draw(performance.now());
    } catch (error) { fail(error); }
  }

  function draw(now) {
    raf = 0;
    if (disposed || !data) return;
    try {
      if (!width || !height || data.paused) return;
      const still = motion.matches;
      const dt = Math.min(.07, (now-previous)/1000);
      if (dt < 1/42 && !dirty && !still) { raf = requestAnimationFrame(draw); return; }
      previous = now;
      time += still ? 0 : dt;
      const { player, grid, zoom } = data;
      const speed = still ? 1 : 1 - Math.exp(-dt * 19);
      const targetScale = Math.max(width/(grid[0].length+2), height/(grid.length+2)/pitch,
        Math.min(115, Math.max(48, Math.min(width/12.4, height/7.84))) * Math.pow(1.21, zoom));
      scale = scale ? THREE.MathUtils.lerp(scale, targetScale, speed) : targetScale;
      const dx = player.x - hero.position.x, dz = player.y - hero.position.z;
      const step = Math.min(1, Math.hypot(dx,dz)*2);
      hero.position.x += dx*speed;
      hero.position.z += dz*speed;
      hero.position.y = still ? 0 : .014 + .016*Math.sin(time*3) + .147*Math.sin(step*Math.PI);
      const turn = (directions[data.facing] || 0) - hero.rotation.y;
      hero.rotation.y += Math.atan2(Math.sin(turn),Math.cos(turn)) * speed;
      hero.rotation.z = still ? 0 : .11*Math.sin(time*22)*step;
      shadow.position.set(hero.position.x,.025,hero.position.z);
      cursor.position.copy(shadow.position);
      if (pet) {
        const side = data.facing === 'right' ? -.573 : .573;
        const follow = still ? 1 : 1-Math.exp(-dt*9);
        pet.position.x += (hero.position.x + side - pet.position.x) * follow;
        pet.position.z += (hero.position.z + .256 - pet.position.z) * follow;
        pet.position.y = .095 + Math.sin(time*4)*.062;
        pet.rotation.set(-.32, -side*.72, .068*Math.sin(time*3));
      }
      land.ripples.position.x = .096*Math.sin(time*1.87);
      const halfW = width/scale/2, halfH = height/scale/2;
      const center = (pos, span, total, pad) => span*2 > total-1+pad*2 ? (total-1)/2 : clamp(pos, span-pad, total-1-span+pad);
      cx = center(hero.position.x, halfW, grid[0].length, 1.42);
      cz = center(hero.position.z-.31, halfH/pitch, grid.length, 1.5);
      camera.position.set(cx, 36*pitch, cz + 36*rise);
      Object.assign(camera,{left:-halfW,right:halfW,top:halfH,bottom:-halfH});
      camera.updateProjectionMatrix();
      marks.forEach(({x,z,y,el}) => {
        const left = (x-cx)*scale + width/2;
        const top = ((z-cz)*pitch - y*rise)*scale + height/2;
        el.style.transform = `translate3d(${Math.round(left)}px,${Math.round(top)}px,0) translate(-50%, -100%)`;
      });
      if (pointer) {
        const projection = `${cx.toFixed(3)},${cz.toFixed(3)},${scale.toFixed(2)}`;
        if (dirty || lastProjection !== projection) highlight();
        lastProjection = projection;
      }
      renderer.clear();
      renderer.render(world, camera);
      // A separate depth pass keeps the player and the route readable under tree canopies.
      renderer.clearDepth();
      renderer.render(actors, camera);
      dirty = false;
      if (!still) raf = requestAnimationFrame(draw);
    } catch (error) { fail(error); }
  }

  function fail(error) {
    console.warn('3D map unavailable, switching to tiles.', error);
    onFailure();
  }
  function resize() {
    width = host.clientWidth;
    height = host.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    dirty = true;
    scale = 0;
    if (!raf) draw(performance.now());
  }
  function pick(event) {
    if (!scale || !data || data.blocked) return null;
    if (event.target.dataset.x) return {x:+event.target.dataset.x, y:+event.target.dataset.y};
    const rect = canvas.getBoundingClientRect();
    const column = cx + (event.clientX - rect.left - width/2)/scale;
    const row = cz + (event.clientY - rect.top - height/2)/scale/pitch;
    const x = Math.round(column), y = Math.round(row);
    // Tall buildings and characters project over the cell behind their feet.
    const tile = data.grid[y+1]?.[x];
    const h = heights[tile] || ([11,12,13,16,20,21,22,23,24].includes(tile) ? 1.34 : 0);
    if (h && Math.abs(column-x) < (tile === 8 || tile === 9 ? .54 : .38) && row >= y+1-h*rise/pitch-.1) return {x,y:y+1};
    return data.grid[y]?.[x] == null ? null : {x,y};
  }
  function highlight() {
    const cell = pointer && pick(pointer);
    reticle.hidden = !cell;
    if (!cell) return;
    const {x,y} = cell;
    const label = fieldName(data.grid, cell, data.objective);
    const left = (x-cx)*scale + width/2, top = (y-cz)*scale*pitch + height/2;
    reticle.classList.toggle('blocked', data.grid[y][x] === 1);
    reticle.dataset.label = label;
    reticle.style.cssText = `width:${scale*.91}px;height:${scale*pitch*.91}px;left:${left}px;top:${top}px`;
  }
  function hover(event) {
    pointer = event.type === 'pointerleave' || event.pointerType === 'touch' ? null : {
      clientX:event.clientX, clientY:event.clientY, target:event.target,
    };
    highlight();
  }
  function select(event) {
    const cell = pick(event);
    if (!cell) return;
    pointer = null;
    reticle.hidden = true;
    data.onWalk(cell);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  host.addEventListener('pointermove', hover);
  host.addEventListener('pointerleave', hover);
  host.addEventListener('click', select);
  motion.addEventListener('change', resize);
  resize();

  function dispose() {
    disposed = true;
    cancelAnimationFrame(raf);
    observer.disconnect();
    motion.removeEventListener('change', resize);
    host.removeEventListener('pointermove', hover);
    host.removeEventListener('pointerleave', hover);
    host.removeEventListener('click', select);
    reticle.remove();
    canvas.removeEventListener('webglcontextlost', onFailure);
    marks.forEach(({el}) => el.remove());
    clearLandscape();
    [hero, cursor, pet, trail].forEach(removeBatch);
    kit.dispose();
    shadow.material.dispose();
    shadow.geometry.dispose();
    sun.shadow.dispose();
    renderer.dispose();
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    canvas.remove();
  }
  return { update, dispose };
}
