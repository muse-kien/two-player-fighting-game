// Ember Clash — tests. Run with `node --test` from the repository root.
// They import the same modules the browser game runs, so a passing suite
// means the combat, the rounds and the AI behave the way the game shows.

import test from 'node:test';
import assert from 'node:assert/strict';
import { MOVES } from '../game/src/config.js';
import { Fighter, attackHitbox, bodyBox, boxesOverlap } from '../game/src/fighter.js';
import { Match, PHASE } from '../game/src/match.js';
import { makeAi, aiControls } from '../game/src/ai.js';
import { FIGHTERS } from '../game/src/config.js';
import { mulberry32 } from '../game/src/random.js';

const empty = { left: false, right: false, jump: false, crouch: false, light: false, heavy: false, fireball: false };
const bothEmpty = { p1: { ...empty }, p2: { ...empty } };

function fightingMatch() {
  const m = new Match(7);
  for (let i = 0; i < 95; i++) m.step(bothEmpty);
  assert.equal(m.phase, PHASE.fight);
  return m;
}

test('hit detection: a live light hitbox overlapping the body lands', () => {
  const m = fightingMatch();
  const { p1, p2 } = m;
  p2.x = p1.x + 70; // inside light range
  p2.facing = -1;
  p1.startAttack('light');
  const before = p2.health;
  for (let i = 0; i < 6; i++) m.step(bothEmpty);
  assert.equal(p2.health, before - MOVES.light.damage);
  assert.equal(p2.state, 'hit');
});

test('hit detection: an attack out of range whiffs', () => {
  const m = fightingMatch();
  const { p1, p2 } = m;
  p2.x = p1.x + 400;
  p1.startAttack('heavy');
  const before = p2.health;
  for (let i = 0; i < 40; i++) m.step(bothEmpty);
  assert.equal(p2.health, before);
  assert.equal(p2.state, 'idle');
});

test('damage and block math: heavy hits for 13, a block takes 2 chip', () => {
  const m = fightingMatch();
  const { p1, p2 } = m;
  p2.x = p1.x + 80;
  p2.facing = -1;
  // Unblocked heavy.
  p1.startAttack('heavy');
  for (let i = 0; i < 14; i++) m.step(bothEmpty);
  assert.equal(p2.health, 100 - MOVES.heavy.damage);

  // Blocked heavy: hold away from Kira (P2 faces left, so away is right).
  p2.resetRound(520, -1);
  p1.resetRound(440, 1);
  m.phase = PHASE.fight;
  m.hitstop = 0; // the first heavy's hitstop would freeze the next frames
  p2.x = p1.x + 80;
  const blockControls = { p1: { ...empty }, p2: { ...empty, right: true } };
  p1.startAttack('heavy');
  for (let i = 0; i < 14; i++) m.step(blockControls);
  assert.equal(p2.health, 100 - MOVES.heavy.chip);
  assert.equal(p2.state, 'block');
});

test('attack data: light and heavy differ in range, damage and startup', () => {
  assert.ok(MOVES.heavy.range > MOVES.light.range);
  assert.ok(MOVES.heavy.damage > MOVES.light.damage);
  assert.ok(MOVES.heavy.startup > MOVES.light.startup);
  assert.ok(MOVES.heavy.recovery > MOVES.light.recovery);
});

test('round state machine: intro, fight, KO, round end, next round', () => {
  const m = new Match(3);
  assert.equal(m.phase, PHASE.intro);
  for (let i = 0; i < 89; i++) m.step(bothEmpty);
  assert.equal(m.phase, PHASE.intro);
  m.step(bothEmpty);
  assert.equal(m.phase, PHASE.fight);
  assert.equal(m.timeLeft, 99);

  // Knock Bram out with heavy hits. Hitstop freezes the attack clock, so
  // wait until Kira is free again before winding up the next one.
  const { p1, p2 } = m;
  for (let attempt = 0; attempt < 20 && p2.health > 0; attempt++) {
    if (!p1.busy) {
      p2.x = p1.x + 70;
      p1.startAttack('heavy');
    }
    for (let i = 0; i < 50 && p2.health > 0 && m.phase === PHASE.fight; i++) m.step(bothEmpty);
  }
  assert.equal(p2.health, 0);
  assert.equal(m.phase, PHASE.ko);
  for (let i = 0; i < 115; i++) m.step(bothEmpty);
  assert.equal(m.phase, PHASE.roundEnd);
  assert.equal(p1.roundsWon, 1);
  for (let i = 0; i < 105; i++) m.step(bothEmpty);
  assert.equal(m.phase, PHASE.intro);
  assert.equal(m.round, 2);
  assert.equal(p1.health, 100);
});

test('round state machine: winning two rounds ends the match', () => {
  const m = fightingMatch();
  const { p1, p2 } = m;
  for (const round of [1, 2]) {
    assert.equal(m.round, round);
    // Wait out the round intro before throwing a punch.
    for (let i = 0; i < 100 && m.phase !== PHASE.fight; i++) m.step(bothEmpty);
    assert.equal(m.phase, PHASE.fight);
    p2.health = 1;
    p2.x = p1.x + 70;
    p1.startAttack('light');
    for (let i = 0; i < 8; i++) m.step(bothEmpty);
    assert.equal(m.phase, PHASE.ko);
    for (let i = 0; i < 115; i++) m.step(bothEmpty);
    assert.equal(m.phase, PHASE.roundEnd);
    for (let i = 0; i < 105; i++) m.step(bothEmpty);
    if (round === 1) assert.equal(m.phase, PHASE.intro);
  }
  assert.equal(m.phase, PHASE.matchEnd);
  assert.equal(m.winner, 1);
  assert.equal(p1.roundsWon, 2);
});

test('round timer: 99 seconds tick down one per 60 frames', () => {
  const m = fightingMatch();
  for (let i = 0; i < 60; i++) m.step(bothEmpty);
  assert.equal(m.timeLeft, 98);
  for (let i = 0; i < 60 * 10; i++) m.step(bothEmpty);
  assert.equal(m.timeLeft, 88);
});

test('fireball: needs meter, travels, and damages on contact', () => {
  const m = fightingMatch();
  const { p1, p2 } = m;
  p1.meter = 100;
  p2.x = p1.x + 300;
  const ball = p1.tryFireball();
  assert.ok(ball);
  assert.equal(p1.meter, 70);
  m.fireballs.push(ball);
  const before = p2.health;
  for (let i = 0; i < 40; i++) m.step(bothEmpty);
  assert.ok(p2.health < before);
  assert.equal(m.fireballs.length, 0);

  // Without meter there is no fireball.
  p1.meter = 10;
  assert.equal(p1.tryFireball(), null);
});

test('AI decisions: approaches from far, attacks up close, never fires broke', () => {
  const rng = mulberry32(42);
  const ai = makeAi(2);
  const self = new Fighter(FIGHTERS[1], 900, -1);
  const foe = new Fighter(FIGHTERS[0], 440, 1);
  const far = aiControls(ai, self, foe, rng);
  assert.ok(far.left || far.right || far.jump, 'far away the CPU closes in');
  assert.equal(far.light, false);

  self.x = 500;
  foe.x = 440;
  const ai2 = makeAi(2);
  let attacked = false;
  for (let i = 0; i < 40; i++) {
    const c = aiControls(ai2, self, foe, rng);
    if (c.light || c.heavy) { attacked = true; break; }
  }
  assert.ok(attacked, 'up close the CPU throws a punch');

  // Fireball only with meter.
  self.meter = 0;
  self.x = 1000;
  const ai3 = makeAi(3);
  for (let i = 0; i < 60; i++) {
    const c = aiControls(ai3, self, foe, rng);
    assert.equal(c.fireball, false, 'no meter, no fireball');
  }
});

test('AI ramps: a later round reacts faster than round one', () => {
  const a1 = makeAi(1);
  const a3 = makeAi(3);
  assert.ok(a3.reaction < a1.reaction);
});

test('determinism: same seed and same inputs replay identically', () => {
  const script = (m, i) => ({
    p1: { ...empty, right: i < 40, light: i === 50 || i === 90, heavy: i === 120 },
    p2: { ...empty, left: i < 30, light: i === 70 },
  });
  const run = () => {
    const m = new Match(99);
    for (let i = 0; i < 200; i++) m.step(script(m, i));
    return { p1x: m.p1.x, p2x: m.p2.x, p1hp: m.p1.health, p2hp: m.p2.health, phase: m.phase, round: m.round, t: m.timeLeft };
  };
  assert.deepEqual(run(), run());
});

test('hitboxes: overlapping boxes overlap, distant ones do not', () => {
  const a = { x: 0, y: 0, w: 10, h: 10 };
  assert.ok(boxesOverlap(a, { x: 5, y: 5, w: 10, h: 10 }));
  assert.ok(!boxesOverlap(a, { x: 11, y: 0, w: 10, h: 10 }));
  const f = new Fighter(FIGHTERS[0], 400, 1);
  const box = bodyBox(f);
  assert.equal(box.w, 64);
  const hb = attackHitbox(f, MOVES.light);
  assert.ok(hb.w === MOVES.light.range);
});
