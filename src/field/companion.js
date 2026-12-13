import * as THREE from 'three';

const palettes = {
  GRASS: ['#63c477','#13685e','#ffda5d'], FIRE: ['#f85f3d','#99283e','#ffbe32'],
  WATER: ['#37bdec','#2454a6','#70ffe4'], ELECTRIC: ['#ffbd27','#7b402a','#53e5eb'],
  ICE: ['#8edcff','#4460a3','#b4fff8'], STEEL: ['#7788af','#2a3752','#ffd159'],
  ROCK: ['#bf7958','#523643','#f6c24b'], GROUND: ['#e3a361','#823e35','#ffe09e'],
  PSYCHIC: ['#ec7ab9','#78378b','#ffe698'], FAIRY: ['#ff9aae','#ae306d','#fffbc0'],
  DRAGON: ['#7260d4','#352563','#48f9ee'], DARK: ['#534977','#26193f','#ef5769'],
  GHOST: ['#8769c6','#402264','#58f3d5'], BUG: ['#b0db54','#327752','#ff9871'],
  WIND: ['#4cceac','#166288','#fff2a1'], FLYING: ['#71b8ed','#423e87','#ffc763'],
  LIGHT: ['#f9cf72','#b05639','#a8fffc'], POISON: ['#c074da','#5b2f85','#cadc65'],
  NORMAL: ['#db996b','#77443c','#ffd577'], FIGHTING: ['#e96445','#57353a','#ffc86c'],
};

function style(pet) {
  const name = pet.name || '';
  if (/蝶|蛾|蜂|蝉|虫|甲壳/.test(name)) return 'moth';
  if (/鱼|鲨|鲸|鲤|鳗|豚|鲲|鳐|水母/.test(name)) return 'fish';
  if (/鸟|雀|鹰|羽|鸭|鹤|隼|凤|鸦|企鹅|鸥|鹦/.test(name)) return 'bird';
  if (/兔|卯/.test(name)) return 'rabbit';
  if (/鼠|熊|獭|猴|狸/.test(name)) return 'bear';
  if (/龙|兽王|蜥|鳄|恐|翼/.test(name)) return 'drake';
  if (/鹿|羊|麒|牛|角/.test(name)) return 'deer';
  if (/猫|狐|犬|狼|狮|虎|豹|狗|貂/.test(name)) return 'fox';
  if (/芽|藤|菇|蕊|草|苗|森|叶|花/.test(name)) return 'sprout';
  if (/球|云|珠|泡|团/.test(name)) return 'wisp';
  if (/机|甲|偶|像|兵|卫|钢|铁|石/.test(name)) return 'golem';
  return ['drake','sprout','bird','fox','bear','moth','rabbit','deer'][pet.id % 8] || 'fox';
}

const sides = [-1, 1];
export function companion(add, pet, joint = () => {}) {
  const id = pet.id || 1, species = style(pet);
  const [primary, dark, accent] = palettes[pet.type] || Object.values(palettes)[id % Object.keys(palettes).length];
  const tint = (color, hue) => new THREE.Color(color).offsetHSL(hue, 0, 0);
  const hue = pet.isShiny || pet.isFusedShiny ? .39 : ((id * 7) % 11 - 5) * .008;
  const body = tint(primary, hue), shadow = tint(dark, hue);
  const light = body.clone().lerp(new THREE.Color('#fffae7'), .36);
  const ivory = '#fff4da', ink = '#231930', gold = '#ffb83d';
  const winged = species === 'moth', bird = species === 'bird', fish = species === 'fish';
  const golem = species === 'golem', dragon = species === 'drake', sprout = species === 'sprout';
  const wisp = species === 'wisp';
  const orb = golem ? 'tuft' : 'ball';
  // Back silhouette: the paired wing panels, fan tail or plume are visible in profile too.
  for (const s of sides) {
    if (winged || dragon) {
      joint('wing', s, s*.395, 1.32, -.27);
      const w = dragon ? .73 : 1;
      for (let i = 0; i < 2; i++) {
        const x = s*(i ? .87 : 1.04)*w, y = i ? .89 : 1.85;
        const angle = i ? 1.04*s : -.75*s;
        const d = i ? 1.18*w : 1.82*w;
        add('ball', shadow, x,y,-.27, .91*w,d,.231,angle);
        add('ball', i ? accent : body, x,y,-.176, .741*w,d*.88,.145,angle);
        add('ball', i ? body : light, x*1.07,y,-.108, .45*w,d*.59,.094,angle);
        if (!i) {
          add('ball', shadow, x*1.23,2.101,-.092,.3,.35,.11,angle);
          add('ball', accent, x*1.23,2.101,-.021,.148,.17,.044,angle);
          add('ball', accent, x*1.2,2.065,-.364,.27,.29,.068,angle);
        }
      }
    } else if (fish) {
      joint('fin', s, .71, 1.24, -.32);
      add('ball', shadow, 1.24, 1.24+s*.365, -.32, .585, 1.44,.38,-s*.89);
      add('ball', body, 1.29, 1.24+s*.36,-.182,.37,1.16,.22,-s*.89);
    } else if (bird) {
      joint('wing', s, s*.58, 1.02, -.08);
      for (let i=0;i<3;i++) add('ball', i===2 ? accent : shadow, s*(.77+i*.104),.81+i*.185,-.08,.29,1.12,.41,-s*(.68+i*.13));
    }
  }
  joint();
  if (sprout) {
    for (const s of sides) {
      add('leaf', shadow, s*.865, .782, -.39, .94, 1.72, .58, -s*.87);
      add('leaf', body, s*.902, .816, -.304, .85, 1.64, .556, -s*.87);
    }
  } else if (['fox','bear','rabbit','deer'].includes(species)) {
    joint('tail', 1, .5, .49, -.49);
    add('ball', shadow, .82, .88, -.5, .92, 1.48, .83, -.78);
    add('ball', body, .99, 1.07, -.48, .86, 1.36, .77, -.61);
    add('ball', accent, 1.26, 1.48, -.49, .72, .95, .71, -.41);
    add('cone', accent, 1.416, 1.85, -.49, .49, .72, .52, -.54);
    joint();
  } else if (dragon) {
    joint('tail', 1, 0, .41, -.4);
    add('ball',body,.11,.43,-.79,.513,.53,1.37,0,-.24,.07);
    add('leaf',accent,.269,.54,-1.45,.426,.545,.77,.22,-.31,.45);
    for (let i=0;i<3;i++) add('cone',shadow,.1*i,.696,-.663-.23*i,.216,.313,.242,0,0,-.54);
    joint();
  }
  add(orb, body, 0, .794, 0, fish ? 1.75 : 1.4, 1.46, 1.32);
  add(orb, ivory, 0, .76, .326, 1.12, 1.24,.89);
  for (const s of sides) {
    if (!fish && !wisp) {
      add(orb, shadow, s*.399, .237, .08, .57, .47, .74);
      add(orb, bird ? gold : light, s*.409, .201, .285, .58, .35, .61);
    }
    if (!bird) {
      add(orb, golem ? shadow : body, s*.623, .72, .352, .4, .68, .48, s*.38);
      add(orb, light, s*.704, .541, .435, .35, .35, .41);
    }
  }
  // Ears, antlers and antennae sit behind the face, with a separate inner surface.
  for (const s of sides) {
    joint('ear', s, s*.49, 1.88, 0);
    if (species === 'fox' || dragon || golem) {
      add('cone', shadow, s*.665,2.023,0,.924,1.374,.793,-s*.382);
      add('cone', body, s*.641,1.992,.119,.809,1.216,.721,-s*.382);
      add('cone', accent, s*.696,2.104,.277,.456,.708,.394,-s*.382);
    } else if (species === 'bear' || species === 'rabbit') {
      const tall = species === 'rabbit';
      const h = tall ? 1.73 : .863;
      add('ball', shadow, s*.704, tall ? 2.307 : 1.994,0,.814,h,.531,-s*.304);
      add('ball', light, s*.704, tall ? 2.307 : 1.994,.151,.716,h*.91,.415,-s*.304);
      add('ball', '#ff9a91',s*.704,tall ? 2.307 : 1.994,.274,.497,h*.704,.247,-s*.304);
    } else if (winged || species === 'deer') {
      add('cylinder', shadow,s*.476,2.201,.053,.104,.99,.104,-s*.499);
      add('ball',accent,s*.711,2.641,.053,.281);
      if (!winged) {
        add('cylinder',shadow,s*.736,2.387,.053,.111,.571,.108,-s*1.115);
        add('ball',accent,s*.983,2.51,.053,.209);
        add('ball',body,s*.898,1.766,0,.494,.993,.404,-s*.94);
      }
    }
  }
  joint();
  if (sprout) {
    for (const s of sides) add('leaf', body, s*.46, 2.318, -.067, .72, 1.37, .536, -s*1.08);
    for (let i = 0; i < 6; i++) {
      const a = i*Math.PI/3;
      add('ball', accent, Math.cos(a)*.347, 2.367+Math.sin(a)*.319, .307, .62, .426, .346, a);
    }
    add('ball', gold, 0, 2.363, .502, .453, .458, .24);
  } else if (wisp) {
    add('ring', accent, 0, 2.708, 0, 1.49, 1.74, 1.49, -.215, 0, .22);
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        add('ball', i === 1 ? light : body, s*(.85 + i*.17), 1.32 + i*.24, -.158, .86 - i*.167);
      }
      add('leaf', accent, s*1.207, .798, .17, .197, .46, .202);
    }
  } else if (bird || fish) {
    for (let i = -1; i <= 1; i++) {
      const angle = i*.8 + .2;
      add('ball', i ? shadow : accent, i*.38,2.243-Math.abs(i)*.142,-.054,.53,1.227,.516,-angle);
      add('ball', i ? body : accent, i*.4,2.243-Math.abs(i)*.142,.05,.436,1.191,.472,-angle);
    }
  }
  add(orb, body,0,1.557,.119,2.037,1.704,1.664);
  for (const s of sides) {
    add('ball', ivory, s*.347,1.36,.666,1.033,.905,.551,-s*.42);
    const eye = s*.438;
    joint('eye', s, eye, 1.565, 1.04);
    add('ball', ink,eye,1.565,.965,.393,.552,.193,0,s*.3);
    add('ball',shadow,eye,1.508,1.009,.317,.407,.142,0,s*.3);
    add('ball',ink,eye,1.601,1.044,.27,.362,.124,0,s*.3);
    add('ball','#ffffff',eye-.067,1.702,1.108,.133);
    add('ball','#ffffff',eye+.063,1.476,1.097,.058);
    joint();
    add('ball','#ff8777',s*.669,1.323,.914,.246,.118,.067,0,s*.37);
    if (dragon || species === 'fox' || golem) {
      add('ball',shadow,s*.496,1.924,.835,.52,.137,.183,s*.287);
    }
  }
  if (bird) add('leaf',gold,0,1.384,1.064,.516,.385,.466);
  else {
    add('ball', ink,0,1.381,1.034,.161,.117,.108);
    for (const s of sides) add('ball',ink,s*.063,1.281,.967,.151,.042,.042,s*.385);
  }
  add('leaf', accent,0,2.047,.858,.263,.394,.183,0,0,-.405);
  for (const s of sides) add('ball', light,s*.238,2.129,.756,.118,.228,.109,-s*.499);
  add('ball',shadow,0,.916,.388,1.318,.28,.918);
  add('ball',gold,0,.829,.861,.341,.344,.147);
  add('leaf',accent,0,.843,.94,.18,.228,.076);
}

// Portraits and the tiny field companion stay single batches. The close-up
// groups only the moving pieces, with pivots in the same model coordinates.
export function rigCompanion(kit, pet) {
  const root = new THREE.Group();
  const torso = [], parts = [];
  let shapes = torso;
  companion((...args) => shapes.push(args), pet, (kind, side, x, y, z) => {
    shapes = kind ? [] : torso;
    if (kind) parts.push({kind, side, x, y, z, shapes});
  });
  const batch = pieces => kit.batch(add => pieces.forEach(args => add(...args)),true);
  root.add(batch(torso));
  for (const part of parts) {
    if (!part.shapes.length) continue;
    const pivot = new THREE.Group();
    pivot.position.set(part.x,part.y,part.z);
    const child = batch(part.shapes);
    child.position.copy(pivot.position).negate();
    pivot.add(child);
    part.pivot = pivot;
    root.add(pivot);
  }
  function pose(t, joy) {
    const blink = Math.min(1, Math.abs((t+1.7)%3.89-1.945)*11);
    for (const {pivot,kind,side} of parts) {
      if (!pivot) continue;
      if (kind === 'eye') pivot.scale.y = .063 + .937*blink;
      if (kind === 'ear') pivot.rotation.z = side*(.042*Math.sin(t*2.35+side) - joy*.24);
      if (kind === 'wing') pivot.rotation.y = side*(.12 + .33*Math.sin(t*4.9) + joy*.45);
      if (kind === 'tail') pivot.rotation.y = .31*Math.sin(t*2.6)+joy*.43;
      if (kind === 'fin') pivot.rotation.z = side*.15*Math.cos(t*3.7);
    }
  }
  return { root, pose };
}
