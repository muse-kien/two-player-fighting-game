// Ember Clash — the CPU opponent.
// One job: decide what player 2 does when nobody is holding its keys.
// A small state machine with a reaction clock: it walks into range, throws
// a punch when close, sometimes blocks when the player winds up, and fires
// a fireball from afar. Each round it gets a little faster and bolder, so a
// lone player feels the match ramp up.

import { FIGHTER, STAGE } from './config.js';

export function makeAi(difficulty = 1) {
  return {
    difficulty,
    thinkFrame: 0,
    plan: null, // { kind: 'approach' | 'attack' | 'block' | 'retreat' | 'fireball' | 'jump', frames }
    reaction: Math.max(8, 26 - difficulty * 4),
  };
}

// Difficulty climbs with the round: 1 in round one, up to 3 by round three.
export function difficultyForRound(round) {
  return Math.min(3, round);
}

function choosePlan(ai, self, foe, rng) {
  const dist = Math.abs(foe.x - self.x);
  const foeAttacking = foe.state === 'attack' && foe.move && foe.moveFrame < foe.move.startup + 2;
  const roll = rng();

  // Read the opponent: if they are winding up close by, sometimes guard.
  if (foeAttacking && dist < 170 && roll < 0.28 + ai.difficulty * 0.08) {
    return { kind: 'block', frames: 18 + Math.floor(rng() * 14) };
  }
  // Far away with meter to burn: throw a fireball.
  if (dist > 340 && self.meter >= FIGHTER.fireballCost && self.fireballCooldown === 0 && roll < 0.45) {
    return { kind: 'fireball', frames: 6 };
  }
  // In range: strike, favouring heavy when the player is cornered or hurt.
  if (dist < 120) {
    const heavyChance = foe.health < 35 || foe.x < STAGE.leftWall + 120 || foe.x > STAGE.rightWall - 120 ? 0.42 : 0.22;
    return { kind: roll < heavyChance ? 'heavy' : 'light', frames: 8 };
  }
  // Mid range: close the gap, sometimes with a hop to keep it lively.
  if (dist < 300 && roll < 0.18) return { kind: 'jump', frames: 20 };
  if (dist >= 120) return { kind: 'approach', frames: 24 + Math.floor(rng() * 20) };
  return { kind: 'retreat', frames: 14 };
}

// Turn the current plan into the same intent shape a keyboard produces.
export function aiControls(ai, self, foe, rng) {
  const out = { left: false, right: false, jump: false, crouch: false, light: false, heavy: false, fireball: false };
  if (self.state === 'ko' || self.state === 'hit') return out;
  ai.thinkFrame++;
  if (!ai.plan || ai.plan.frames <= 0 || ai.thinkFrame % ai.reaction === 0) {
    ai.plan = choosePlan(ai, self, foe, rng);
  }
  ai.plan.frames--;
  const towardRight = foe.x > self.x;
  switch (ai.plan.kind) {
    case 'approach':
      if (towardRight) out.right = true; else out.left = true;
      break;
    case 'retreat':
      if (towardRight) out.left = true; else out.right = true;
      break;
    case 'jump':
      out.jump = true;
      if (towardRight) out.right = true; else out.left = true;
      break;
    case 'block':
      // Hold away from the foe.
      if (towardRight) out.left = true; else out.right = true;
      break;
    case 'light':
      out.light = true;
      break;
    case 'heavy':
      out.heavy = true;
      break;
    case 'fireball':
      out.fireball = true;
      break;
    default:
      break;
  }
  return out;
}
