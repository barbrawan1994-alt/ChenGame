import * as THREE from 'three';
import { modelKit, removeBatch } from './models';
import { rigCompanion } from './companion';

const tau = Math.PI * 2;
const noise = i => (Math.sin(i * 795.34 + 19.7) * 6153.74 % 1 + 1) % 1;

// Paint the distant ridges once. Only the nearby islands, flowers and crystals
// need real depth and shadows when the player tilts the camera.
function sky(night,aspect) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 1024;
  const c = canvas.getContext('2d');
  const grad = c.createLinearGradient(0,0,0,1024);
  const colors = night ? ['#091f51','#235189','#cb93aa','#736391'] : ['#58bde3','#a0e9fc','#fff6c9','#ffc59d'];
  colors.forEach((color,i) => grad.addColorStop(i/3,color));
  c.fillStyle = grad;
  c.fillRect(0,0,1536,1024);
  if (night) {
    for (let i=0;i<240;i++) {
      const x = 1536*noise(i), y = 585*noise(i+401), r = 1+noise(i+701)*2;
      c.fillStyle = i%6 ? '#d5fffeaf' : '#fff5cc';
      c.fillRect(x,y,r,r);
      if (i%6 === 0) { c.fillRect(x-4,y,9,1); c.fillRect(x,y-5,1,11); }
    }
  }
  c.fillStyle = night ? '#fff6ba' : '#fffbdc';
  c.shadowColor = night ? '#fffbea' : '#fff5a0';
  c.shadowBlur = 65;
  c.beginPath();
  c.ellipse(1240,191,102/aspect,68,0,0,tau);
  c.fill();
  c.shadowBlur = 0;
  for (let i=0;i<16;i++) {
    const x = noise(i+111)*1600, y = 140 + noise(i+221)*400;
    c.fillStyle = night ? '#939acf40' : '#fffffa98';
    c.beginPath();
    for (let j=0;j<6;j++) {
      const h = 9 + 44*noise(j+i*6);
      c.moveTo(x+j*41+100,y);
      c.ellipse(x+j*41,y,52+h,y<240 ? h*.38 : h,0,0,tau);
    }
    c.fill();
  }
  const ridges = night ? ['#716d9e','#374d80','#233c65'] : ['#a8d6de','#79bcc6','#55999e'];
  ridges.forEach((color,k) => {
    c.fillStyle = color;
    c.beginPath(); c.moveTo(0,1024);
    for (let x=0;x<1640;x+=61) {
      const y = 570 + k*142 + 86*Math.sin(x*.007+k*3) - noise(x+k)*116;
      c.lineTo(x,y);
    }
    c.lineTo(1640,1024); c.fill();
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function garden(add) {
  add('cylinder','#674654',0,-.38,0,4.05,.39,4.05);
  add('cylinder','#fcbb50',0,-.225,0,4.19,.072,4.19);
  add('cylinder','#2f9472',0,-.142,0,4.24,.136,4.24);
  add('cylinder','#91cc58',0,-.065,0,4.19,.115,4.19);
  add('ring','#f6ed93',0,-.005,0,3.28,.31,3.28);
  for (let i=0;i<82;i++) {
    const a = tau*i/82, r = 1.75 + .29*noise(i);
    const x = r*Math.cos(a), z = r*Math.sin(a);
    if (z>1.2 && Math.abs(x)<1.08) continue;
    const h = .1 + noise(i+387)*.22;
    add('tuft',i%2 ? '#4fac60' : '#98d44f',x,.017,z,.38,h,.32);
    for (let j=-1;j<2;j++) add('blade',j ? '#82cc40' : '#c2e956',x+j*.063,h*.59,z,.087,h,.108,-j*.42);
    if (i%5) continue;
    for (let p=0;p<5;p++) {
      const b = p*tau/5;
      add('ball',i%3 ? '#fff9dd' : '#ff8594',x+.083*Math.cos(b),h+.076*Math.sin(b),z,.109,.111,.084);
    }
    add('ball','#ffae29',x,h,z+.04,.103);
  }
  for (const s of [-1,1]) {
    for (let j=-1;j<2;j++) {
      add('leaf',j ? '#49dcc2' : '#8bfaff',s*(1.72+j*.195),.23,-.5,.36,j ? .88 : 1.47,.4,-.39*s*(.5+j));
    }
  }
}

function islands(add) {
  for (const [x,y,z,r] of [[-2.24,1.35,-4,.7],[2.55,.49,-3,.97],[-1.83,.22,-5,.27]]) {
    add('rock','#706588',x,y-r*.5,z,2*r,1.36*r,1.42*r);
    add('cone','#524c76',x,y-r,z,1.5*r,1.6*r,1.25*r,Math.PI);
    add('tuft','#76c16a',x,y,z,2.12*r,.58*r,1.55*r);
    for (let i=-1;i<=1;i++) {
      const h = i ? .67*r : r;
      add('cylinder','#875347',x+i*r*.48,y+.41*h,z,.1*r,h,.1*r);
      for (let j=0;j<3;j++) {
        const w = (.83-j*.17)*h;
        add('cone',['#227974','#39a78a','#8bcf80'][j],x+i*r*.48,y+(.88+j*.286)*h,z,w,.883*h,w);
      }
    }
  }
}

export function createStudio(host, onFailure) {
  const renderer = new THREE.WebGLRenderer({antialias:true});
  const canvas = renderer.domElement;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(canvas);
  const scene = new THREE.Scene(), kit = modelKit(true);
  const camera = new THREE.OrthographicCamera(-3,3,2,-2,.1,35);
  const fill = new THREE.HemisphereLight('#fffafd','#efc6cd',1.8);
  const rim = new THREE.DirectionalLight('#bfedff',2.4);
  const sun = new THREE.DirectionalLight('#fff5dd',2.21);
  sun.position.set(-4,6,4);
  rim.position.set(4,3,-4);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left:-3,right:3,top:3,bottom:-3,near:.1,far:16});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.normalBias = .013;
  sun.shadow.bias = -.00025;
  const backdrop = kit.batch(islands);
  scene.add(sun,fill,rim,backdrop,kit.batch(garden,true));
  scene.fog = new THREE.Fog('#bcf5fa',10,19);
  let dark = false, aspect = 0;
  function setNight(night) {
    dark = night;
    aspect = 0;
    scene.fog.color.set(night ? '#615a94' : '#bcf5fa');
    fill.color.set(night ? '#aecbff' : '#fffafd');
    fill.groundColor.set(night ? '#cc83b2' : '#efc6cd');
    sun.color.set(night ? '#d0e0ff' : '#fff5dd');
    rim.color.set(night ? '#72faff' : '#bfedff');
    rim.intensity = night ? 4.1 : 2.4;
    resize();
  }

  // Four-point glints expand away from the face in a single draw call.
  const glints = kit.batch(add => {
    for (let i=0;i<16;i++) {
      const a = i*2.4, r = 1.32 + noise(i)*.48;
      for (const angle of [0,Math.PI/2]) {
        add('leaf',i%3 ? '#fff799' : '#ffffff',Math.cos(a)*r,Math.sin(a)*r*.81,1.35,.084,.32,.09,angle);
      }
    }
  },false,true);
  scene.add(glints);
  let rig, frame = 0, t = 0, last = 0, bounce = 1, drag = null;
  let yaw = -.38, pitch = .175;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function invalidate() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (!rig || document.hidden) return;
    const dt = Math.min(.05,(now-last)/1000);
    last = now;
    if (!reduced.matches) t += dt;
    bounce = Math.min(1,bounce + dt*1.18);
    const joy = reduced.matches ? 0 : Math.sin(Math.PI*bounce)**2;
    rig.pose(t,joy);
    rig.root.position.y = joy*.375;
    rig.root.rotation.set(0,yaw,joy*.125,'YXZ');
    rig.root.scale.y = 1 + .014*Math.sin(2.9*t) + .052*joy*Math.sin(bounce*tau);
    backdrop.position.y = Math.sin(t)*.055;
    glints.visible = bounce<1;
    glints.position.y = 1.56+joy*.35;
    glints.scale.setScalar(reduced.matches ? 1 : .81 + bounce*.55);
    glints.children[0].material.opacity = Math.min(1,4*(1-bounce));
    camera.position.set(0,1.36+9*Math.sin(pitch),9*Math.cos(pitch));
    camera.lookAt(0,1.36,0);
    renderer.render(scene,camera);
    if (!reduced.matches || glints.visible) invalidate();
  }
  glints.children[0].material.transparent = true;
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    if (aspect !== w/h) {
      aspect = w/h;
      scene.background?.dispose();
      scene.background = sky(dark,aspect);
    }
    const y = Math.max(2.32,2.38*h/w), x = y*w/h;
    Object.assign(camera,{left:-x,right:x,top:y,bottom:-y});
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    invalidate();
  }
  function react() { bounce = 0; invalidate(); }
  function reset() { yaw = -.38; pitch = .175; invalidate(); }
  function turn(angle) { yaw += angle; invalidate(); }
  function show(pet) {
    removeBatch(rig?.root);
    rig = rigCompanion(kit,pet);
    scene.add(rig.root);
    bounce = 1;
    reset();
  }
  function photo(name) {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const scale = 1920/Math.max(w,h)/renderer.getPixelRatio();
    try {
      renderer.setSize(w*scale,h*scale,false);
      renderer.render(scene,camera);
      canvas.toBlob(blob => {
        if (!blob) return;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${name}.png`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href),10000);
      });
    } finally {
      resize();
    }
  }
  canvas.onpointerdown = e => {
    if (e.button || drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, yaw, pitch};
  };
  canvas.onpointermove = e => {
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (!drag.moved && Math.hypot(dx,dy)<5) return;
    drag.moved = true;
    yaw = drag.yaw + dx*tau/host.clientWidth;
    pitch = THREE.MathUtils.clamp(drag.pitch + dy*.004,.04,.43);
    invalidate();
  };
  canvas.onpointerup = e => { if (drag?.id === e.pointerId && !drag.moved) react(); };
  canvas.onlostpointercapture = () => { drag = null; };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  document.addEventListener('visibilitychange',invalidate);
  reduced.addEventListener('change',invalidate);
  canvas.addEventListener('webglcontextlost',onFailure);
  function dispose() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener('visibilitychange',invalidate);
    reduced.removeEventListener('change',invalidate);
    canvas.removeEventListener('webglcontextlost',onFailure);
    removeBatch(scene);
    scene.background?.dispose();
    sun.shadow.dispose();
    kit.dispose();
    renderer.dispose();
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    canvas.remove();
  }
  return { show, setNight, reset, turn, react, photo, dispose };
}
