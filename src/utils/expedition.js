const badgesByType = { gold: 2, exp: 1, stone: 5, stat: 5, gold_pro: 6, shiny_hunt: 8, infinity: 10, hyakki: 10 };
const luckyNatures = new Set(['naive', 'hasty', 'quirky', 'serious', 'hardy', 'jolly', 'timid', 'modest', 'adamant', 'bold']);

// Interaction tiles can end a route, but cannot be used as shortcuts.
const transitTiles = new Set([0, 2, 3, 4, 5, 6, 7, 10, 14, 17, 19, 30]);
const fieldNames = {
  1:'树林', 2:'平地', 3:'水域', 4:'宝箱', 5:'沙地', 6:'矿石', 7:'高草丛', 8:'精灵中心', 9:'道馆',
  11:'突击兵', 12:'干部', 13:'首领', 14:'果树', 15:'祭坛', 16:'旅行商人', 18:'传送阵', 19:'治愈之泉',
  20:'捕虫大会', 21:'钓鱼大会', 22:'选美大会', 23:'精英训练家', 24:'赏金猎人', 30:'家具宝箱', 99:'主线目标',
};
export function fieldName(grid, {x, y}, objective) {
  if (objective?.x === x && objective.y === y) return objective.name;
  return fieldNames[grid[y]?.[x]] || '原野';
}

export function fieldDirection(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return null;
  return dx ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
}

export function findFieldRoute(grid, start, goal) {
  const queue = [{ x: start.x, y: start.y, parent: -1 }];
  const visited = new Set([`${start.x},${start.y}`]);
  for (let i = 0; i < queue.length; i++) {
    const { x, y } = queue[i];
    const tile = grid[y]?.[x];
    if (tile == null || tile === 1) continue;
    if (goal ? x === goal.x && y === goal.y : tile === 8) {
      const path = [];
      for (let j = i; j > 0; j = queue[j].parent) path.push({ x: queue[j].x, y: queue[j].y });
      return path.reverse();
    }
    if (i && !transitTiles.has(tile)) continue;
    for (const [nx, ny] of [[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]]) {
      const key = `${nx},${ny}`;
      if (visited.has(key) || grid[ny]?.[nx] == null) continue;
      visited.add(key);
      queue.push({ x: nx, y: ny, parent: i });
    }
  }
  return null;
}

export function dungeonAccess(d, party, badgeCount, gold, cooldown, tagRule, now = Date.now()) {
  const safari = d.id === 'safari_zone';
  const req = safari ? 10 : d.reqBadges || badgesByType[d.type] || 0;
  const level = safari ? 85 : Math.max(d.recLvl || 1, { hyakki: 80, ragnarok: 95, infinity: 40 }[d.type] || 1);
  const alive = party.filter(p => p?.currentHp > 0).length;
  const fee = d.restriction === 'entry_fee' ? 5000 + badgeCount * 500 : 0;
  const seconds = cooldown?.count >= 3 ? Math.max(0, Math.ceil((cooldown.lastTime + 300000 - now) / 1000)) : 0;
  const remaining = seconds ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : '';
  let reason = '';
  if (!party[0] || !alive) reason = '需要可出战的伙伴';
  else if (party[0].currentHp <= 0) reason = '请先恢复或更换首发';
  else if (party[0].level < level) reason = `首发需达到 Lv.${level}`;
  else if (badgeCount < req) reason = `还差 ${req - badgeCount} 枚徽章`;
  else if (tagRule && !tagRule.allowed) reason = tagRule.reason || '阵容不符合条件';
  else if (d.type === 'double' && alive < 2) reason = '需要两位可出战伙伴';
  else if (d.restriction === 'min_lvl_60' && party.some(p => p.level < 60)) reason = '所有伙伴需达到 Lv.60';
  else if (d.restriction === 'solo_run' && party.length !== 1) reason = '仅限一位伙伴出战';
  else if (d.restriction === 'lucky_nature' && !luckyNatures.has(party[0].nature)) reason = '首发性格需为天真、急躁、浮躁、严肃、努力、开朗、胆小、内敛、固执或大胆';
  else if (gold < fee) reason = `入场还差 ${fee - gold} 金`;
  return { req, level, fee, reason, remaining, ready: !reason && !remaining };
}

export function regionGate(map, previous, badges, completed, war) {
  if (map.isCapital || map.isContested) {
    if (!war?.faction) return '需加入国战阵营后开放';
    if (map.isCapital && map.capitalFaction !== war.faction &&
      !(Array.isArray(war.capitalSiegeWins) && war.capitalSiegeWins.some(w => w.target === map.capitalFaction && w.season === war.season))) return '本赛季需在国战中攻下该都城';
    return '';
  }
  const cleared = completed.includes('ECLIPSE_HQ_CLEARED');
  if (map.id === 99 && cleared) return '日蚀要塞已摧毁';
  if (map.id === 9 && !cleared) return '需摧毁【日蚀要塞】';
  const req = map.id === 99 ? 8 : map.unlockBadges;
  if (req) return badges.length < req ? `需收集 ${req} 枚徽章（当前 ${badges.length} 枚）` : '';
  if (previous?.badge && !badges.includes(previous.badge)) return `需通关【${previous.name}】`;
  return '';
}

export function assessCoverage(party, targets, multiplier) {
  const ready = party.filter(unit => unit?.currentHp > 0);
  const attackers = ready.map(unit => ({ unit, types: [...new Set((unit.moves || [])
    .filter(move => move?.t && move.p > 0 && move.pp !== 0).map(move => move.t))] }));
  const weak = (type, enemy) => [...new Set([enemy.type, enemy.secondaryType, enemy.type2].filter(Boolean))]
    .reduce((n, t) => n * multiplier(type, t), 1) > 1;
  const scores = attackers.map(({ unit, types }) => ({ unit, targets: targets.filter(enemy => types.some(type => weak(type, enemy))) }));
  const counters = new Map(targets.map(target => [target, []]));
  scores.forEach(row => row.targets.forEach(target => counters.get(target).push(row.unit)));
  const gaps = targets.filter(target => !counters.get(target).length);
  const best = scores.sort((a, b) => b.targets.length - a.targets.length)[0];
  return { count: targets.length - gaps.length, total: targets.length, lead: best?.targets.length ? best.unit : null, gaps, counters };
}
