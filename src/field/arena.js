import * as THREE from 'three';
import { modelKit, removeBatch } from './models';

// Sky, horizon haze, distant mountains, trees, meadow, sunlit clearing, crystal.
const palettes = {
  'bg-grass': ['#409feb','#fff2c0','#5da5ac','#278566','#86bf4e','#ffe293','#72f3d5'],
  'bg-water': ['#46c9ea','#fff7d3','#448bc8','#15867c','#47bfc6','#ffdf9c','#85faff'],
  'bg-ice': ['#528cd6','#d4fafe','#72afd7','#539bbb','#b1dcf1','#fff6ec','#9effff'],
  'bg-fire': ['#8e3558','#ffa257','#884044','#743449','#833e3a','#e9914d','#ff501b'],
  'bg-city': ['#437ed2','#ffdb9a','#646698','#276674','#638381','#e7ba89','#ffe37b'],
  'bg-cave': ['#383864','#b790cc','#615583','#454469','#665a76','#bc96a1','#87f3fa'],
  'bg-dark': ['#251d52','#a481b9','#664682','#4c306b','#493461','#99638c','#ff97c7'],
};
const cache = new Map();
const mix = (a,b,t) => new THREE.Color(a).lerp(new THREE.Color(b),t);

function clearing(meadow, sand, rand) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = meadow;
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.translate(512, 512);
  ctx.scale(1.38, .83);
  const path = ctx.createRadialGradient(0,0,0,0,0,283);
  path.addColorStop(0, sand);
  path.addColorStop(.65, sand+'be');
  path.addColorStop(.85, sand+'70');
  path.addColorStop(1, sand+'00');
  ctx.fillStyle = path;
  ctx.fillRect(-400,-400,800,800);
  for (let i=0; i<8600; i++) {
    const x = rand()*760-380, y = rand()*1250-625;
    ctx.fillStyle = rand() > .5 ? '#fffec92e' : '#39264518';
    ctx.beginPath();
    ctx.ellipse(x,y,rand()*6+.51,rand()*3+.38,rand()*.6-.3,0,2*Math.PI);
    ctx.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(24,24),new THREE.MeshLambertMaterial({map}));
  ground.rotation.x = -Math.PI/2;
  ground.position.z = -1.3;
  ground.receiveShadow = true;
  return ground;
}

function buildSet(add, biome, palette, rand) {
  const [,mist,rock,pine,grass,,gem] = palette;
  const cold = biome === 'bg-ice', city = biome === 'bg-city';
  const crystal = ['bg-cave','bg-fire','bg-dark'].includes(biome);
  // Keep the middle band quiet. Large landmarks frame the two combatants from the sides.
  for (let i=-9; i<=9; i++) {
    const x=i*5, y=rand()*6+3, z=-31+rand()*5;
    add('rock',rock,x,y-10,z,13+rand()*6,22,14,rand()-.5,rand());
    add('cone',mix(rock,mist,.36),x,y-1,z,10,9,9,rand()*.44-.22);
    add('tuft','#fff8eb',x,6+rand()*5,-46,14,2+rand()*2,6);
  }
  for (const s of [-1,1]) {
    for (let i=0;i<10;i++) {
      const x = (4+rand()*17)*s, z = -13-rand()*8;
      add('rock', rock,x,-.6,z,7,6+rand()*6,8,rand()-.5,rand());
      add('tuft', mix(grass,pine,rand()),x,1.25,z,8,3,7);
    }
  }
  if (!crystal) {
    const towers = city ? 7 : 3;
    for (let i=0;i<towers;i++) {
      const offset = i-(towers-1)/2;
      const x = offset*2.07, h = offset === 0 ? 6.2 : 3.35+rand()*1.32, z=-23+Math.abs(offset)*.33;
      add('cylinder','#fff2cb',x,h/2,z,1.723,h);
      add('cylinder','#956059',x,h-.13,z,1.94,.23);
      add('cone',city ? '#be4537' : '#287599',x,h+1.24,z,2.31,2.63);
      add('cylinder','#f3cc66',x,h+2.92,z,.064,1.4);
      add('box','#e3503b',x+.62,h+3.32,z,1.28,.588,.059,-.07);
      for (const s of [-1,1]) add('box','#455677',x+s*.298,h-.926,z+.798,.26,.747,.083);
    }
    add('tuft',pine,0,-2,-20,21,8,10);
  }
  for (let i=0;i<64;i++) {
    const x=rand()*35-17.5, z=-8-rand()*7;
    if (Math.abs(x)<3.3) continue;
    const h = (.8+rand()*1.25) * Math.min(3,.88+Math.abs(x)*.17);
    const tone = mix(pine,grass,rand()*.47);
    if (crystal) {
      add('rock',rock,x,.77,z,h,h*1.6,h,.33,rand());
      add('leaf',gem,x+.5,h*.685,z+1,h*.32,h,h*.272,(rand()-.5)*.9);
    } else {
      add('cylinder','#673836',x,.42,z,.2*h,1.53);
      for (let j=0;j<3;j++) add('cone',cold && j===2 ? '#fff' : mix(tone,grass,j*.187),x,(.49+j*.254)*h,z,(.873-j*.155)*h,h*.787,(.873-j*.155)*h,0,j*.25);
    }
  }
  for (const s of [-1,1]) {
    for (let i=0;i<19;i++) {
      const x = (5.5+rand()*5)*s, z=rand()*8-7;
      add('rock',mix(rock,pine,rand()),x,.05,z,1.2+rand(),.75+rand(),1.78,rand()-.53,rand());
      if (i%3===0) add('leaf',gem,x,.8,z,.87,2.4,.84,-s*.31,rand());
    }
    if (biome !== 'bg-water') {
      const x=8*s, z=-1.5;
      add('cylinder','#714237',x,2,z,.92,5.77,.754,-s*.1);
      for (let i=0;i<11;i++) add('tuft',mix(pine,grass,rand()*.8),x+rand()*4-2,4+rand()*2,z+rand()*3-1,3.98,3,3.87,rand(),rand());
    }
  }
  for (let i=0;i<1050;i++) {
    const x=rand()*20-10, z=rand()*13-8;
    if (Math.hypot(x,(z+.844)*1.6) < 5.34+rand()) continue;
    const h = .151 + rand()*.367;
    const tone = mix(grass,pine,rand());
    add('blade',tone,x,h*.39,z,.22,h,.174,rand()-.5,rand());
    add('blade',tone,x+.114,h*.35,z,.219,h*.91,.147,-.695,rand());
    if (i%4===0) {
      const flower = ['#ffce46','#fff5da','#ff8053',gem][i%7%4];
      add('tuft',flower,x,h*.94,z,.232,.184,.217);
      add('ball','#ffd45b',x,h*.984,z+.08,.098);
    }
  }
}

export function renderArena(biome) {
  if (cache.has(biome)) return cache.get(biome);
  const palette = palettes[biome] || palettes['bg-grass'];
  const [sky, horizon,,, grass, sand] = palette;
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
  const kit = modelKit();
  let seed = 48137;
  const rand = () => (seed = Math.imul(seed,16807) >>> 0) / 4294967296;
  const floor = clearing(grass,sand,rand);
  const objects = kit.batch(add => buildSet(add,biome,palette,rand),true);
  const sun = new THREE.DirectionalLight('#fff2cf',2.2);
  try {
    renderer.setSize(1920,912,false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(43,1920/912,.1,100);
    camera.position.set(0,3.42,9.3);
    camera.rotation.x = -.125;
    scene.fog = new THREE.Fog(horizon,9,47);
    sun.position.set(-9,14,7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024,1024);
    sun.shadow.normalBias=.028;
    Object.assign(sun.shadow.camera,{left:-14,right:14,bottom:-12,top:12});
    sun.shadow.camera.updateProjectionMatrix();
    scene.add(new THREE.HemisphereLight('#fffafa','#e7c2ff',1.67),sun,floor,objects);
    renderer.render(scene,camera);
    const image = document.createElement('canvas');
    image.width = 1920;
    image.height = 912;
    const ctx = image.getContext('2d');
    const gradient = ctx.createLinearGradient(0,0,0,416);
    gradient.addColorStop(0,sky);
    gradient.addColorStop(1,horizon);
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,image.width,image.height);
    ctx.drawImage(renderer.domElement,0,0);
    const source = image.toDataURL('image/webp',.92);
    cache.set(biome,source);
    return source;
  } finally {
    floor.material.map.dispose();
    floor.geometry.dispose();
    floor.material.dispose();
    removeBatch(objects);
    kit.dispose();
    sun.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
}
