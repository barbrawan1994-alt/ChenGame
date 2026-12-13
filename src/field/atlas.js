// One drawing serves both the field navigator and the full survey map. All
// dimensions below are fractions of a tile, so picking uses the same grid.
export function drawAtlas(canvas, grid, pattern, compact) {
  const size = compact ? 9 : 48;
  canvas.width = grid[0].length * size;
  canvas.height = grid.length * size;
  const ctx = canvas.getContext('2d');
  ctx.scale(size, size);
  const [grass, tree, pine, light] = ({
    snow:['#cbe5e8','#56819d','#41637e','#f4ffff'],
    sand:['#e8bb76','#9d6640','#805036','#e9984d'],
    ember:['#c57d69','#753e47','#482f43','#df8651'],
    spirit:['#bfb8dc','#63618e','#4b467c','#9d94ca'],
  })[pattern] || ['#bdda81','#478758','#226052','#7fb950'];
  function rect(color,x,y,w,h) {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  }
  function oval(color,x,y,w,h) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x,y,w,h,0,0,Math.PI*2); ctx.fill();
  }
  function shape(color,...points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i=0; i<points.length; i+=2) ctx.lineTo(points[i],points[i+1]);
    ctx.closePath(); ctx.fill();
  }
  rect(grass,0,0,grid[0].length,grid.length);
  grid.forEach((row,y) => row.forEach((tile,x) => {
    const seed = (13*x*x+71*y+17*x*y)%31;
    ctx.save();
    ctx.translate(x+.5,y+.5);
    rect(tile === 5 ? '#f2d18f' : seed%3 ? '#fffaac14' : '#275d4712',-.5,-.5,1,1);
    if (tile === 1 || tile === 14) {
      if (tile === 1) rect(tree,-.51,-.51,1.02,1.02);
      oval(pine,0,.29,.42,.16);
      if (seed%2 && tile === 1) {
        shape(pine,-.46,.31,0,-.49,.46,.31);
        shape(light,-.36,.04,0,-.49,.36,.04);
        shape(tree,0,-.49,0,.27,.4,.27);
      } else {
        oval(pine,.02,.02,.46,.43);
        oval(light,-.036,-.1,.414,.36);
        oval('#fff9ae47',-.16,-.22,.16,.094);
        if (tile === 14) for (let s of [-1,1]) oval('#f5493e',s*.18,s*.11,.13,.13);
      }
    } else if (tile === 3 || tile === 19) {
      oval('#fff7c9',0,0,.51,.44);
      oval('#197b99',0,0,.47,.4);
      oval('#5fc4cb',0,.052,.44,.33);
      rect('#dbf8e8',-.26,-.07,.3,.061);
      rect('#dbf8e8',.04,.069,.206,.048);
      if (tile === 19) shape('#fff',0,-.35,.21,0,0,.36,-.21,0);
    } else if (tile === 4 || tile === 30) {
      rect('#71402e',-.46,-.35,.92,.76);
      rect('#ffbe35',-.396,-.298,.792,.64);
      rect('#c55d29',-.306,-.227,.612,.5);
      rect('#ffdc5d',-.4,-.04,.8,.08);
      rect('#fff4ab',-.087,-.093,.174,.219);
    } else if (tile === 7) {
      oval('#6cac55',0,.13,.48,.28);
      for (let i=-1;i<=1;i++) shape(tree,i*.2-.153,.22,i*.28,-.4+Math.abs(i)*.12,i*.2+.154,.22);
    } else if (tile === 6) {
      shape('#68737e',-.43,.27,-.27,-.156,.109,-.32,.416,.196,.226,.33);
      shape('#a5aca3',-.43,.27,-.27,-.156,.109,-.32,.07,.113);
    } else if (tile === 8 || tile === 9) {
      rect('#fff7da',-.394,-.13,.79,.55);
      rect('#633f35',-.133,.076,.266,.344);
      shape(tile === 8 ? '#df4d36' : '#1c6681',-.56,-.038,0,-.515,.56,-.038);
    } else if ([11,12,13,15,16,18,20,21,22,23,24,99].includes(tile)) {
      const color = tile >= 20 && tile < 23 ? '#267ca4' : tile === 16 ? '#bb6d29' : '#9a4163';
      shape('#fff6c0',0,-.52,.49,0,0,.52,-.49,0);
      shape(color,0,-.433,.401,0,0,.433,-.401,0);
      rect('#fff',-.055,-.21,.11,.25);
      rect('#fff',-.055,.115,.11,.1);
    } else {
      oval('#46694f38',seed*.019-.36,.08,.071,.038);
      oval('#fbffcd87',seed*.023-.22,-.125,.06,.04);
    }
    ctx.restore();
  }));
}
