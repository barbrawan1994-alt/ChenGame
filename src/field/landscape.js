import * as THREE from 'three';
import { explorer, lodge, treasure } from './models';

function randomStream(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

const margin = 4;
const tint = (color, target, amount) => `#${new THREE.Color(color).lerp(new THREE.Color(target), amount).getHexString()}`;

// Paint the whole meadow in world space. Adjacent tiles share soil, banks and shade.
function meadow(grid, palette, seed) {
  const width = grid[0].length + margin * 2, height = grid.length + margin * 2;
  const sheet = document.createElement('canvas');
  const density = 48;
  sheet.width = width * density;
  sheet.height = height * density;
  const ctx = sheet.getContext('2d');
  ctx.scale(density, density);
  ctx.fillStyle = palette.soil;
  ctx.fillRect(0, 0, width, height);
  ctx.translate(margin + .5, margin + .5);
  const rand = randomStream(seed);
  function dab(x, z, w, h, fill, angle = 0) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, z, w, h, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < width * height; i++) {
    const x = rand() * width - margin, z = rand() * height - margin;
    const radius = 1.2 + rand() * 2.8;
    const brush = ctx.createRadialGradient(x, z, 0, x, z, radius);
    const color = rand() < .58 ? palette.light : palette.deep;
    brush.addColorStop(0, color + 'a3');
    brush.addColorStop(1, color + '00');
    dab(x, z, radius, radius, brush);
  }
  for (let i = 0; i < width * height * 23; i++) {
    const x = rand() * width - margin, z = rand() * height - margin;
    dab(x, z, .02 + rand() * .07, .012 + rand() * .019, rand() < .5 ? '#ffffb32c' : '#12533e22', rand() - .5);
  }
  const ponds = [];
  grid.forEach((row, z) => row.forEach((tile, x) => {
    if (tile === 5 || tile === 8 || tile === 9) {
      for (let i = 0; i < 21; i++) {
        dab(x + (rand() - .5) * .68, z + (rand() - .5) * .62, .18 + rand() * .12, .17 + rand() * .13, palette.sand + '94');
      }
      for (let i = 0; i < 13; i++) dab(x + rand() * .8 - .4, z + rand() * .75 - .37, .015 + rand() * .05, .019, '#fff6c891');
    }
    if (tile === 7) dab(x, z, .56, .53, palette.deep + 'cc');
    if (tile === 3 || tile === 19) {
      const water = (dx, dz) => [3, 19].includes(grid[z + dz]?.[x + dx]);
      ponds.push({x, z, e:water(1, 0), w:water(-1, 0), s:water(0, 1), n:water(0, -1)});
    }
    if (tile === 17) {
      dab(x, z, .18, .025, '#573b335c', .5);
      dab(x, z, .18, .025, '#573b335c', -.5);
    }
    if ([1,4,6,8,9,11,12,13,14,15,16,18,20,21,22,23,24,30,99].includes(tile)) {
      const r = [1,14,8,9].includes(tile) ? .84 : .54;
      const shade = ctx.createRadialGradient(x, z, 0, x, z, r);
      shade.addColorStop(0, '#13222bd4');
      shade.addColorStop(.42, '#19393375');
      shade.addColorStop(1, '#13332800');
      dab(x, z, r, r, shade);
    }
  }));
  // Paint each bank across the entire pond before insetting the next layer.
  for (const [r, fill] of [[.553,'#365f42'], [.518,'#ddbf7c'], [.47,palette.foam], [.426,palette.water]]) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (const {x,z,e,w,s,n} of ponds) {
      const left = w ? .56 : r, top = n ? .56 : r;
      ctx.roundRect(x-left, z-top, left+(e ? .56 : r), top+(s ? .56 : r),
        [n||w ? 0 : .31, n||e ? 0 : .31, s||e ? 0 : .31, s||w ? 0 : .31]);
    }
    ctx.fill();
  }
  for (const {x,z} of ponds) {
    dab(x, z, .34, .31, '#16578d50');
    for (let i = 0; i < 8; i++) dab(x + rand()*.7-.35, z + rand()*.65-.325, .035+rand()*.07, .015, '#ffffff68');
  }
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshLambertMaterial({ map }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set((grid[0].length - 1)/2, 0, (grid.length - 1)/2);
  floor.receiveShadow = true;
  return floor;
}

function tree(add, x, z, p, rand, fruit, fringe) {
  const h = (.84 + rand() * .26) * (fringe ? 1.19 : 1);
  if (!fruit && p.pattern === 'sand') {
    add('cylinder', '#3b9b77', x, .62*h, z, .41, 1.26*h);
    add('tuft', '#64bd76', x, 1.23*h, z, .41, .45, .41);
    for (const s of [-1, 1]) {
      const y = (.6 + s*.14)*h;
      add('cylinder', '#2d8662', x+s*.19, y, z, .226, .49, .226, Math.PI/2);
      add('cylinder', '#53a85e', x+s*.391, y+.15, z, .226, .516);
      add('tuft', '#a4d863', x+s*.391, y+.395, z, .236, .2, .236);
    }
    if (rand() < .5) add('tuft', '#ff6376', x, 1.25*h+.22, z, .243);
    return;
  }
  if (!fruit && p.pattern === 'ember') {
    for (const s of [-1, 0, 1]) {
      const height = h*(s ? .48 + rand()*.56 : 1.49);
      add('rock', '#553840', x+s*.26, height*.34, z, .705, height*1.56, .855, -s*.29, rand());
      add('leaf', s ? '#ef5e26' : '#ffb040', x+s*.37, height*.643, z+.294, .22, height*.98, .325, -s*.263);
    }
    return;
  }
  if (!fruit && p.pattern === 'mist') {
    const cap = rand() < .72 ? '#9954c9' : '#5172c2';
    add('cylinder', '#c5a6ed', x, .46*h, z, .324, .96*h);
    add('tuft', '#6ee5d5', x, .876*h, z, 1.14*h, .246*h, 1.14*h);
    add('tuft', cap, x, 1.095*h, z, 1.29*h, .744*h, 1.29*h);
    for (let i = 0; i < 5; i++) {
      const a = i*Math.PI*.4;
      add('tuft', '#ffd7ff', x+Math.cos(a)*.39*h, 1.348*h, z+Math.sin(a)*.39*h, .206*h, .127*h, .206*h);
    }
    return;
  }
  const snow = p.pattern === 'snow';
  const evergreen = !fruit && (snow || rand() < (fringe ? .62 : .31));
  const sun = rand();
  const crown = sun < .13 ? p.tip : sun < .67 ? p.crown : p.pine;
  const base = tint(crown, '#073942', .42);
  const bright = tint(crown, p.tip, .38);
  add('cylinder', '#764123', x, .34, z, .24*h, .76*h);
  if (evergreen) {
    for (let i = 0; i < 3; i++) {
      const w = (1.12 - .21*i) * h;
      add('cone', [base, crown, bright][i], x, (.76+i*.36)*h, z, w, (.89-i*.04)*h, w, 0, i*.32);
      if (snow) add('cone', '#f5fcff', x, (.89+i*.36)*h, z, w*.91, .76*h, w*.91, 0, i*.32);
    }
  } else {
    add('tuft', base, x, .78*h, z, 1.16*h, .99*h, 1.07*h, .25, rand());
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .4;
      add('tuft', i % 2 ? crown : bright, x + Math.cos(a)*.32*h, (.94+rand()*.18)*h, z + Math.sin(a)*.31*h, .69*h, .71*h, .69*h, a, a);
      if (fruit) add('ball', '#ff4b26', x + .52*Math.cos(a), 1.05*h, z + .52*Math.sin(a), .24);
    }
    add('tuft', bright, x-.07, 1.31*h, z, .89*h, .75*h, .85*h, rand());
    if (fruit) add('ball', '#ff632c', x+.19, 1.5*h, z+.24, .23);
  }
}

function grass(add, x, z, p, rand, high) {
  const count = high ? 18 : 3;
  for (let i = 0; i < count; i++) {
    const dx = (rand()-.5) * (high ? .87 : .16), dz = (rand()-.5) * (high ? .81 : .12);
    const h = high ? .36+rand()*.32 : .09+rand()*.13;
    add('blade', i%3 ? p.blade : p.crown, x+dx, h*.38, z+dz, h*.43, h, h*.36, (rand()-.5)*1.17, rand());
    if (high && i % 3 === 0) add('leaf', '#ffe681', x+dx, h*.84, z+dz, .089, .19, .079, -.22);
  }
}

function rocks(add, x, z, p, rand, spring) {
  if (!spring) {
    add('rock', p.rock, x - .1, .25, z - .05, .92, .87, .81, -.12, rand());
    add('rock', '#76768a', x + .26, .21, z + .18, .59, .53, .5, .25);
  }
  for (let i = -1; i <= 1; i++) {
    const w = i ? .21 : .32;
    add('leaf', spring ? '#54fff8' : i ? '#4076b1' : '#67c8fa', x + i*.21, i ? .38 : .52, z + .08, w, i ? .71 : 1.07, w, -i*.43, .31);
  }
}

function shrine(add, x, z, tile) {
  const tone = tile === 18 ? '#bd74ff' : '#ffbe33';
  add('cylinder', '#555170', x, .1, z, .92, .2);
  add('cylinder', tone, x, .21, z, .78, .055);
  add('cylinder', '#443961', x, .26, z, .64, .05);
  if (tile === 18) {
    add('ball', '#5427a5', x, .83, z, .83, 1.38, .28);
    add('ring', tone, x, .83, z, .89, 1, 1.45, 0, 0, Math.PI / 2);
    add('leaf', '#f2ddff', x, .85, z+.15, .4, .64, .12);
  } else {
    add('leaf', tone, x, .84, z, .52, .98, .52, 0, .22);
    for (const s of [-1,1]) add('leaf', '#fff79e', x+s*.34, .72, z, .14, .49, .16, -.4*s);
  }
}

export function buildLandscape(kit, { grid, mapId, theme }) {
  const v = theme.vars;
  const meadowColors = ['grass', 'meadow'].includes(theme.biome);
  const snowy = theme.pattern === 'snow';
  const p = {
    pattern: theme.pattern,
    soil: meadowColors ? '#a3cb60' : v['--px-green-2'], light: meadowColors ? '#dfed78' : v['--px-green-1'],
    deep: meadowColors ? '#44925e' : v['--px-green-3'], sand: tint(v['--px-road-1'], '#ffd47b', .6),
    rock: tint(v['--px-rock-1'], '#777692', .6), water: meadowColors ? '#30b6d5' : v['--px-water-2'],
  };
  if (snowy) Object.assign(p, { soil:'#c6e4ef', light:'#f7ffff', deep:'#71abc9', sand:'#bbd2dc' });
  if (p.pattern === 'sand') Object.assign(p, { soil:'#e5b268', light:'#ffdc90', deep:'#ba714b' });
  if (p.pattern === 'ember') Object.assign(p, { soil:'#875454', light:'#b67149', deep:'#543747', water:'#ff5823' });
  p.foam = tint(p.water, '#eeffff', .6);
  p.tip = snowy ? '#fffaff' : meadowColors ? '#a5d934' : p.light;
  p.crown = meadowColors ? '#55b836' : tint(p.deep, p.light, .21);
  p.pine = meadowColors ? '#19a466' : tint(p.deep, '#114555', .28);
  p.blade = meadowColors ? '#398937' : tint(p.deep, '#215947', .27);
  const seed = (Number(mapId) || 1) * 130057;
  const ponds = [], markers = [];
  const structures = kit.batch(add => {
    for (let z = -margin; z < grid.length + margin; z++) {
      for (let x = -margin; x < grid[0].length + margin; x++) {
        const tile = grid[z]?.[x];
        const rand = randomStream(seed + (x + margin) * 91771 + (z + margin) * 30763);
        if (tile == null || tile === 1 || tile === 14) {
          const fringe = tile == null || x*z === 0 || x === grid[0].length-1 || z === grid.length-1;
          const spread = fringe ? .39 : .14;
          tree(add, x + (rand()-.5)*spread, z + (rand()-.5)*spread, p, rand, tile === 14, fringe);
        } else if (tile === 3 || tile === 19) {
          ponds.push({x,z});
          for (let i = 0; i < 4; i++) {
            const a = rand()*Math.PI*2;
            add('rock', i%2 ? '#ccc49d' : p.rock, x+Math.cos(a)*.46, .028, z+Math.sin(a)*.46, .12+rand()*.12, .15, .17, 0, a);
          }
          if (tile === 19) rocks(add, x, z, p, rand, true);
          else if (rand() < .62) {
            add('cylinder', '#4a9b55', x-.23, .035, z+.18, .27, .035);
            add('tuft', '#ffa9be', x-.25, .108, z+.19, .15, .13, .15);
          }
        } else if (tile === 6) rocks(add, x, z, p, rand, false);
        else if (tile === 4 || tile === 30) treasure(add, x, z, tile === 30);
        else if (tile === 8 || tile === 9) lodge(add, x, z, tile === 9);
        else if (tile === 15 || tile === 18 || tile === 99) shrine(add, x, z, tile);
        else if ((tile >= 11 && tile <= 13) || tile === 16 || (tile >= 20 && tile <= 24)) {
          const friendly = tile >= 20 && tile <= 22;
          const tone = friendly ? '#2673ce' : tile === 16 ? '#92489f' : ['#ce4d38','#ad315c','#69355f'][tile%3];
          explorer(add, x, z, tone);
          if (friendly || tile >= 23 || tile === 16) markers.push({ x, z, tile });
        }
      }
    }
  }, true);
  const flora = kit.batch(add => {
    grid.forEach((row, z) => row.forEach((tile, x) => {
      const rand = randomStream(seed + x*737 + z*75431);
      if (tile === 7) grass(add, x, z, p, rand, true);
      if (![0, 1, 2, 10].includes(tile)) return;
      for (let i = 0; i < 2; i++) grass(add, x+rand()-.5, z+rand()-.5, p, rand, false);
      if (rand() < .37) {
        const dx = x + rand()*.62-.31, dz = z + rand()*.68-.34;
        const petals = ['#fff7c0','#ffca34','#fff8e0','#ff8276','#b398f9'][Math.floor(rand()*5)];
        for (let i = 0; i < 3; i++) {
          const a = i * 2.094, r = .08+rand()*.085;
          const fx = dx+Math.cos(a)*r, fz = dz+Math.sin(a)*r;
          add('blade', p.blade, fx, .065, fz, .066, .2, .06);
          add('rock', petals, fx, .155, fz, .124, .099, .12);
        }
      }
    }));
  });
  const ripples = kit.batch(add => ponds.forEach(({x,z}) => {
    for (let i = 0; i < 2; i++) add('ball', p.foam, x+.12-i*.19, .026, z+.1-i*.22, .233-i*.091, .02, .028);
  }), false, true);
  const floor = meadow(grid, p, seed);
  return { structures, flora, ripples, floor, markers };
}
