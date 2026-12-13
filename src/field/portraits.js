import * as THREE from 'three';
import { modelKit, explorer, removeBatch } from './models';
import { companion } from './companion';

// One offscreen studio, not one WebGL context per card. Only visible portraits queue up.
let studio, frame, release;
let unavailable = false;
const jobs = new Map();
const cache = new Map();

// An instanced mesh's box includes the space between parts. Fitting that box after
// rotation leaves very different margins on a pair of wings and on an upright pet.
function portraitBounds(model) {
  const bounds = new THREE.Box3(), point = new THREE.Vector3(), matrix = new THREE.Matrix4();
  model.updateMatrixWorld();
  for (const mesh of model.children) {
    const vertices = mesh.geometry.attributes.position;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      matrix.premultiply(mesh.matrixWorld);
      for (let j = 0; j < vertices.count; j++) {
        bounds.expandByPoint(point.fromBufferAttribute(vertices, j).applyMatrix4(matrix));
      }
    }
  }
  return bounds;
}

function setup() {
  const renderer = new THREE.WebGLRenderer({ alpha:true, antialias:true });
  const kit = modelKit();
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,40);
  const lamp = (x,y,z, color, strength) => {
    const light = new THREE.DirectionalLight(color, strength);
    light.position.set(x,y,z);
    scene.add(light);
  };
  scene.add(new THREE.HemisphereLight('#fffaff','#e8c3d9',1.77));
  lamp(-4,6,4,'#fff5e5',2.04);
  lamp(4,2,-4,'#b0eaff',2.83);
  lamp(1,1,5,'#ffe6ca',.45);
  function render(pet, role, size) {
    const trainer = role === 'trainer';
    const model = kit.batch(add => pet ? companion(add, pet) : explorer(add,0,0,trainer ? '#139caf' : '#f6efff',trainer,!trainer));
    try {
      model.rotation.y = pet ? -.435 : -.22;
      model.rotation.x = pet ? .088 : .045;
      const bounds = portraitBounds(model);
      const extents = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      camera.position.set(center.x, center.y, 10);
      camera.zoom = 1.86/Math.max(extents.x,extents.y);
      camera.updateProjectionMatrix();
      scene.add(model);
      renderer.setSize(size,size,false);
      renderer.render(scene,camera);
      return renderer.domElement.toDataURL('image/webp',.94);
    } finally {
      removeBatch(model);
    }
  }
  function dispose() {
    kit.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { render, dispose };
}

function processNext() {
  frame = 0;
  const first = jobs.entries().next().value;
  if (!first) return;
  const [key, { pet, role, size, callbacks }] = first;
  jobs.delete(key);
  try {
    if (!studio) studio = setup();
    const url = studio.render(pet, role, size);
    cache.set(key, url);
    if (cache.size > 128) cache.delete(cache.keys().next().value);
    callbacks.forEach(callback => callback(url));
  } catch {
    if (!studio) unavailable = true;
    callbacks.forEach(callback => callback(null));
    jobs.forEach(job => job.callbacks.forEach(callback => callback(null)));
    jobs.clear();
  }
  clearTimeout(release);
  release = setTimeout(() => { studio?.dispose(); studio = null; }, 20000);
  if (jobs.size) frame = requestAnimationFrame(processNext);
}

export function requestPortrait(pet, role, size, callback) {
  const key = [pet?.id,pet?.name,pet?.type,pet?.isShiny,pet?.isFusedShiny,role,size].join(':');
  if (cache.has(key)) { callback(cache.get(key)); return; }
  if (unavailable) { callback(null); return; }
  if (!jobs.has(key)) jobs.set(key, { pet, role, size, callbacks:new Set() });
  const job = jobs.get(key);
  job.callbacks.add(callback);
  if (!frame) frame = requestAnimationFrame(processNext);
  return () => {
    job.callbacks.delete(callback);
    if (!job.callbacks.size && jobs.get(key) === job) jobs.delete(key);
  };
}
