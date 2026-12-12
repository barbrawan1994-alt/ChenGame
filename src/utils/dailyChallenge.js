import { TYPES } from '../data/types';

export const getAvailableDailyChallengeTypes = party => Array.from(new Set(
  (Array.isArray(party) ? party : [])
    .flatMap(pet => [pet?.type, pet?.secondaryType, pet?.type2])
    .filter(type => typeof type === 'string' && Boolean(TYPES[type]))
));

export const dailyReward = badges => Math.min(3000 + badges * 500, 10000);

export function scoreDailyWin(challenge, battle, date) {
  if (!challenge || challenge.completed || challenge.date !== date || !battle || battle.isPvP || battle.type === 'contest_bug') return null;
  const slots = battle.isDouble ? battle.activeIdxs || [] : [battle.activeIdx];
  const survivors = slots.map(i => battle.playerCombatStates?.[i]).filter(pet => pet?.currentHp > 0);
  if (!getAvailableDailyChallengeTypes(survivors).includes(challenge.type)) return null;
  const wins = Math.min(challenge.target, (Number(challenge.wins) || 0) + 1);
  return { ...challenge, wins, completed: wins >= challenge.target };
}

export const createDailyChallenge = (party, date, random = Math.random) => {
  const availableTypes = getAvailableDailyChallengeTypes(party);
  if (!availableTypes.length) return null;

  const roll = Number(random());
  const normalizedRoll = Number.isFinite(roll) ? Math.min(0.999999999, Math.max(0, roll)) : 0;
  const type = availableTypes[Math.floor(normalizedRoll * availableTypes.length)];
  return {
    version: 2,
    date,
    type,
    typeName: TYPES[type]?.name || type,
    wins: 0,
    target: 3,
    completed: false,
  };
};

/**
 * Daily tasks in old saves could roll any of the game's 24 types, including
 * types that the player's current roster had never encountered. Migrate that
 * one legacy task once; version 2 tasks remain stable when the player changes
 * their team so that a deliberate roster choice does not rewrite progress.
 */
export const normalizeDailyChallenge = (party, challenge, date, random = Math.random) => {
  if (!challenge || challenge.date !== date) return createDailyChallenge(party, date, random);
  if (challenge.version >= 2 || challenge.completed) return { ...challenge, version: 2 };

  const availableTypes = getAvailableDailyChallengeTypes(party);
  if (!availableTypes.length) return null;
  if (availableTypes.includes(challenge.type)) {
    return {
      ...challenge,
      version: 2,
      typeName: TYPES[challenge.type]?.name || challenge.type,
      target: Math.max(1, Number(challenge.target) || 3),
    };
  }

  const replacement = createDailyChallenge(party, date, random);
  return replacement ? { ...replacement, target: Math.max(1, Number(challenge.target) || 3) } : null;
};
