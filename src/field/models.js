import * as THREE from 'three';

// Unit diameters, Y up, +Z faces the camera. All instances in a batch share geometry.
export function modelKit(closeUp = false) {
  const palm = new THREE.ConeGeometry(.5, 1, 8);
  const shapes = {
    box: new THREE.BoxGeometry(), leaf: new THREE.OctahedronGeometry(.5),
    rock: new THREE.DodecahedronGeometry(.5), tuft: new THREE.IcosahedronGeometry(.5, 1),
    ball: new THREE.SphereGeometry(.5, closeUp ? 32 : 16, closeUp ? 24 : 12),
    cylinder: new THREE.CylinderGeometry(.5, .5, 1, closeUp ? 48 : 16),
    cone: palm, blade: new THREE.ConeGeometry(.5, 1, 4),
    roof: new THREE.CylinderGeometry(.21, .5, 1, 4).rotateY(Math.PI / 4).scale(Math.SQRT2, 1, Math.SQRT2),
    ring: new THREE.TorusGeometry(.48, .022, 6, 36).rotateX(Math.PI / 2),
  };
  const paint = new THREE.MeshLambertMaterial();
  const luminous = new THREE.MeshBasicMaterial();
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  function batch(build, shadows = false, glow = false) {
    const buffers = new Map();
    function add(kind, tone, x, y, z, w, h = w, d = w, rz = 0, ry = 0, rx = 0) {
      if (!buffers.has(kind)) buffers.set(kind, []);
      transform.position.set(x, y, z);
      transform.scale.set(w, h, d);
      transform.rotation.set(rx, ry, rz, 'YXZ');
      transform.updateMatrix();
      buffers.get(kind).push([transform.matrix.clone(), tone]);
    }
    build(add);
    const root = new THREE.Group();
    buffers.forEach((entries, kind) => {
      const mesh = new THREE.InstancedMesh(shapes[kind], glow ? luminous : paint, entries.length);
      entries.forEach(([matrix, tone], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color.set(tone));
      });
      mesh.castShadow = shadows;
      mesh.receiveShadow = shadows;
      root.add(mesh);
    });
    return root;
  }
  function dispose() {
    Object.values(shapes).forEach(shape => shape.dispose());
    paint.dispose();
    luminous.dispose();
  }
  return { batch, dispose };
}

export function removeBatch(root) {
  if (!root) return;
  root.removeFromParent();
  root.traverse(child => { if (child.isInstancedMesh) child.dispose(); });
}

const ink = '#25213a', cream = '#fff2c9', gold = '#ffbd38';

export function explorer(add, x, z, coat, player = false, professor = false) {
  const hair = professor ? '#cfdfec' : '#49293a';
  const hat = player ? '#f34332' : coat;
  const skin = '#ffbc85';
  add('ball', ink, x, .23, z, .4, .36, .3);
  add('ball', coat, x, .4, z, .49, .46, .38);
  add('box', '#8c492b', x, .4, z - .2, .41, .43, .21);
  add('box', '#eda348', x, .45, z - .31, .37, .14, .06);
  for (const side of [-1, 1]) {
    add('ball', ink, x + side * .14, .1, z + .045, .22, .2, .32);
    add('ball', coat, x + side * .245, .42, z, .17, .32, .21, side * .35);
    add('ball', skin, x + side * .29, .3, z + .04, .14);
  }
  add('ball', player ? gold : cream, x, .55, z + .03, .54, .17, .44);
  add('ball', hair, x, .83, z - .04, .78, .72, .72);
  add('ball', skin, x, .79, z + .11, .7, .6, .62);
  for (const s of [-1, 1]) {
    add('ball', hair, x + s * .31, .92, z + .16, .14, .33, .21, -.22 * s);
    add('ball', ink, x + s * .145, .8, z + .394, .079, .132, .047);
    add('ball', '#fff', x + s * .145 - .012, .83, z + .417, .026);
    add('ball', '#fd8269', x + s * .221, .73, z + .337, .079, .048, .05);
    if (professor) add('ring', ink, x + s * .145, .8, z + .411, .237, .237, .23, 0, 0, Math.PI / 2);
  }
  if (professor) {
    for (let i = -2; i <= 2; i++) add('tuft', hair, x + i * .14, 1.135 - i*i*.022, z + .09, .32, .34, .43, -i*.24);
    return;
  }
  add('ball', hat, x, 1.114, z - .041, .855, .46, .815);
  add('ball', player ? '#c62c27' : ink, x, 1.074, z + .156, .855, .09, .556, 0, 0, -.16);
  add('ball', cream, x, 1.182, z + .338, .205, .206, .07, 0, 0, -.42);
  add('leaf', hat, x, 1.19, z + .374, .119, .151, .045);
  add('ball', gold, x, 1.33, z - .02, .105, .065, .105);
}

export function lodge(add, x, z, gym) {
  const wall = gym ? '#e8dec3' : '#fff0c6';
  const roof = gym ? '#257497' : '#dc4534';
  const ridge = gym ? '#48c7c6' : '#ff7750';
  add('box', '#897262', x, .08, z, 1.19, .16, .96);
  add('box', wall, x, .5, z, 1.11, .8, .87);
  add('box', '#713d32', x, .88, z, 1.36, .12, 1.12);
  for (let i = 0; i < 3; i++) {
    const w = 1.42 - i * .23;
    add('roof', i === 2 ? ridge : roof, x, .99 + i * .144, z, w, .23, w * .84);
  }
  add('box', ridge, x, 1.408, z, .52, .12, .37);
  add('box', '#593733', x, .385, z + .45, .34, .59, .08);
  add('box', '#238795', x, .34, z + .5, .24, .47, .05);
  add('box', '#e4d8b4', x, .05, z + .565, .62, .11, .22);
  for (const s of [-1, 1]) {
    add('box', '#976343', x + s * .398, .47, z + .45, .21, .33, .045);
    add('box', '#ffc85a', x + s * .398, .47, z + .48, .15, .25, .04);
    add('box', '#ac673a', x + s * .51, .47, z + .44, .065, .72, .07);
    if (gym) {
      add('cylinder', cream, x + s * .61, .69, z - .15, .35, 1.37);
      add('cone', roof, x + s * .61, 1.67, z - .15, .57, .77);
      add('ball', gold, x + s * .61, 2.06, z - .15, .15);
    }
  }
  add('cylinder', '#663733', x, 1.17, z + .48, .56, .11, .56, 0, 0, .92);
  add('cylinder', cream, x, 1.205, z + .53, .491, .1, .491, 0, 0, .92);
  if (gym) add('leaf', gold, x, 1.26, z + .595, .33, .46, .13, 0, 0, -.65);
  else {
    add('box', '#f03938', x, 1.252, z + .59, .35, .115, .052, 0, 0, -.65);
    add('box', '#f03938', x, 1.252, z + .59, .115, .35, .052, 0, 0, -.65);
  }
}

export function treasure(add, x, z, furniture) {
  const trim = furniture ? '#d9b68a' : gold;
  const wood = furniture ? '#88472c' : '#b53424';
  add('box', wood, x, .23, z, .74, .4, .54);
  add('box', ink, x, .39, z, .76, .08, .56);
  add('cylinder', wood, x, .43, z, .44, .75, .53, Math.PI / 2);
  add('box', trim, x, .42, z, .77, .055, .58);
  for (const s of [-1, 1]) {
    add('box', trim, x + .27 * s, .23, z, .084, .4, .576);
    add('cylinder', trim, x + .27 * s, .43, z, .485, .084, .579, Math.PI / 2);
  }
  add('box', trim, x, .655, z, .265, .065, .111);
  add('box', trim, x, .354, z + .3, .163, .196, .075);
  add('ball', ink, x, .365, z + .344, .067, .09, .032);
}
