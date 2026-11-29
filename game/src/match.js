// Ember Clash — the match: rounds, the timer, fireballs and hit resolution.
// One job: own the fight itself. It steps both fighters, resolves every
// attack and fireball, counts the round clock, and decides when a round and
// a match are over. Pure logic: no canvas, no sound, no keys.

import { FIREBALL, FIGHTERS, FIGHTER, MATCH, STAGE } from './config.js';
import { Fighter, bodyBox, boxesOverlap, separateBodies } from './fighter.js';
import { mulberry32 } from './random.js';

export const PHASE = {
  intro: 'intro',
  fight: 'fight',
  ko: 'ko',
  roundEnd: 'roundEnd',
  matchEnd: 'matchEnd',
};

export class Match {
  constructor(seed = 20261129) {
    this.rng = mulberry32(seed);
    this.seed = seed;
    this.p1 = new Fighter(FIGHTERS[0], 440, 1);
    this.p2 = new Fighter(FIGHTERS[1], 840, -1);
    this.fireballs = [];
    this.sparks = [];
    this.shake = 0;
    this.hitstop = 0;
    this.phase = PHASE.intro;
    this.phaseFrame = 0;
    this.round = 1;
    this.timeLeft = MATCH.roundSeconds;
    this.frameCount = 0;
    this.winner = null;
    this.roundWinner = null;
    this.events = []; // plain {type, ...} records the renderer and audio read
  }

  get fighting() {
    return this.phase === PHASE.fight;
  }

  resetMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.winner = null;
    this.startRound();
  }

  startRound() {
    this.p1.resetRound(440, 1);
    this.p2.resetRound(840, -1);
    this.fireballs = [];
    this.sparks = [];
    this.shake = 0;
    this.hitstop = 0;
    this.phase = PHASE.intro;
    this.phaseFrame = 0;
    this.timeLeft = MATCH.roundSeconds;
    this.roundWinner = null;
    this.events.push({ type: 'roundStart', round: this.round });
  }

  // One frame. `controls` is { p1: {...}, p2: {...} } with the resolved
  // intents { left, right, jump, crouch, back, light, heavy, fireball }.
  // Returns nothing; read this.events (cleared each frame) for what happened.
  step(controls) {
    this.events = [];
    this.frameCount++;
    if (this.shake > 0) this.shake--;

    if (this.phase === PHASE.intro) {
      this.phaseFrame++;
      if (this.phaseFrame >= MATCH.introFrames) {
        this.phase = PHASE.fight;
        this.phaseFrame = 0;
        this.events.push({ type: 'fight' });
      }
      return;
    }
    if (this.phase === PHASE.ko) {
      this.phaseFrame++;
      this.stepFightersIdle();
      if (this.phaseFrame >= MATCH.koFrames) this.endRound();
      return;
    }
    if (this.phase === PHASE.roundEnd) {
      this.phaseFrame++;
      this.stepFightersIdle();
      if (this.phaseFrame >= 100) {
        if (this.winner) {
          this.phase = PHASE.matchEnd;
          this.phaseFrame = 0;
        } else {
          this.round++;
          this.startRound();
        }
      }
      return;
    }
    if (this.phase === PHASE.matchEnd) return;

    // PHASE.fight
    if (this.hitstop > 0) {
      this.hitstop--;
      return;
    }
    if (this.frameCount % 60 === 0 && this.timeLeft > 0) {
      this.timeLeft--;
      if (this.timeLeft === 0) {
        this.decideTimeout();
        return;
      }
    }

    this.applyControls(this.p1, controls.p1, this.p2);
    this.applyControls(this.p2, controls.p2, this.p1);
    this.p1.step(controls.p1);
    this.p2.step(controls.p2);
    this.faceEachOther();
    separateBodies(this.p1, this.p2);
    this.resolveMelee();
    this.stepFireballs();
    for (const spark of this.sparks) spark.life--;
    this.sparks = this.sparks.filter((s) => s.life > 0);
  }

  applyControls(self, c, foe) {
    const away = self.facing === 1 ? c.left : c.right;
    const toward = self.facing === 1 ? c.right : c.left;
    self.updateBlock(away, c.crouch);
    if (self.busy || self.blocking) return;
    if (c.light) {
      if (!self.onGround) self.startAttack('jumpKick');
      else self.startAttack('light');
    } else if (c.heavy) {
      if (!self.onGround) self.startAttack('jumpKick');
      else self.startAttack('heavy');
    } else if (c.fireball) {
      const ball = self.tryFireball();
      if (ball) {
        this.fireballs.push(ball);
        this.events.push({ type: 'fireball', by: self === this.p1 ? 1 : 2 });
      }
    }
    void toward;
    void foe;
  }

  faceEachOther() {
    if (this.p1.state === 'ko' || this.p2.state === 'ko') return;
    if (this.p1.busy || this.p2.busy) return;
    this.p1.facing = this.p2.x >= this.p1.x ? 1 : -1;
    this.p2.facing = -this.p1.facing;
  }

  resolveMelee() {
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      if (attacker.hasHitThisSwing) continue;
      const box = attacker.liveHitbox();
      if (!box) continue;
      if (!boxesOverlap(box, bodyBox(defender))) continue;
      attacker.hasHitThisSwing = true;
      this.landHit(attacker, defender, attacker.move);
    }
  }

  landHit(attacker, defender, move) {
    const blocked = defender.blocking && defender.onGround && defender.facing !== attacker.facing;
    const damage = defender.takeHit(move, attacker, blocked);
    attacker.meter = Math.min(FIGHTER.maxMeter, attacker.meter + move.meterGain);
    defender.meter = Math.min(FIGHTER.maxMeter, defender.meter + Math.floor(move.meterGain / 2));
    this.hitstop = move.hitstop;
    this.shake = blocked ? 3 : 6;
    this.sparks.push({
      x: defender.x - attacker.facing * 30,
      y: defender.y - 100,
      life: 14,
      color: blocked ? '#9fd8ff' : '#ffd23f',
      big: move.damage >= 10,
    });
    this.events.push({
      type: blocked ? 'blocked' : 'hit',
      by: attacker === this.p1 ? 1 : 2,
      damage,
      ko: !defender.alive,
    });
    if (!defender.alive) this.beginKo(attacker);
  }

  stepFireballs() {
    for (const ball of this.fireballs) {
      ball.x += ball.vx;
      ball.life--;
      const target = ball.owner === this.p1 ? this.p2 : this.p1;
      const box = { x: ball.x - FIREBALL.width / 2, y: ball.y - FIREBALL.height / 2, w: FIREBALL.width, h: FIREBALL.height };
      if (boxesOverlap(box, bodyBox(target))) {
        const move = { damage: FIREBALL.damage, chip: FIREBALL.chip, knockback: 6, hitstop: 5, meterGain: 8 };
        this.landHit(ball.owner, target, move);
        ball.life = 0;
        continue;
      }
      if (ball.x < STAGE.leftWall - 40 || ball.x > STAGE.rightWall + 40) ball.life = 0;
    }
    this.fireballs = this.fireballs.filter((b) => b.life > 0);
  }

  stepFightersIdle() {
    this.p1.step({ left: false, right: false, jump: false, crouch: false });
    this.p2.step({ left: false, right: false, jump: false, crouch: false });
    for (const spark of this.sparks) spark.life--;
    this.sparks = this.sparks.filter((s) => s.life > 0);
  }

  beginKo(winnerFighter) {
    this.phase = PHASE.ko;
    this.phaseFrame = 0;
    this.roundWinner = winnerFighter === this.p1 ? 1 : 2;
    this.events.push({ type: 'ko', by: this.roundWinner });
  }

  decideTimeout() {
    if (this.p1.health === this.p2.health) {
      this.roundWinner = 0; // a drawn round: nobody takes it, replay it
      this.events.push({ type: 'draw' });
    } else {
      const winnerFighter = this.p1.health > this.p2.health ? this.p1 : this.p2;
      this.roundWinner = winnerFighter === this.p1 ? 1 : 2;
      const loser = winnerFighter === this.p1 ? this.p2 : this.p1;
      loser.health = 0;
      loser.state = 'ko';
      this.events.push({ type: 'timeout', by: this.roundWinner });
    }
    this.phase = PHASE.ko;
    this.phaseFrame = 0;
  }

  endRound() {
    if (this.roundWinner === 1) this.p1.roundsWon++;
    if (this.roundWinner === 2) this.p2.roundsWon++;
    if (this.p1.roundsWon >= MATCH.roundsToWin) this.winner = 1;
    else if (this.p2.roundsWon >= MATCH.roundsToWin) this.winner = 2;
    this.phase = PHASE.roundEnd;
    this.phaseFrame = 0;
    this.events.push({ type: 'roundEnd', winner: this.roundWinner, matchWinner: this.winner });
  }
}
