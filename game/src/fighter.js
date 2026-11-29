// Ember Clash — the fighter: movement, attacks, blocking and damage.
// One job: one combatant's body and state machine. No DOM, no canvas, no
// sound here, so the same code runs in the browser and in node --test.
//
// States: idle, walk, jump, crouch, attack, block, hit, ko. An attack runs
// through startup -> active -> recovery; only during active frames does its
// hitbox exist. Facing is always toward the opponent.

import { FIGHTER, FIREBALL, MOVES, STAGE } from './config.js';

export function attackHitbox(fighter, move) {
  const dir = fighter.facing;
  const reach = fighter.x + dir * (FIGHTER.width / 2 + move.range / 2);
  const top = fighter.y - (fighter.crouching ? FIGHTER.crouchHeight : FIGHTER.height) + 34;
  return {
    x: reach - move.range / 2,
    y: top,
    w: move.range,
    h: 52,
  };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function bodyBox(fighter) {
  const h = fighter.crouching ? FIGHTER.crouchHeight : FIGHTER.height;
  return { x: fighter.x - FIGHTER.width / 2, y: fighter.y - h, w: FIGHTER.width, h };
}

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = STAGE.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.health = FIGHTER.maxHealth;
    this.meter = 0;
    this.state = 'idle';
    this.crouching = false;
    this.blocking = false;
    this.onGround = true;
    this.move = null; // active MOVES entry
    this.moveFrame = 0;
    this.hitFrame = 0;
    this.fireballCooldown = 0;
    this.roundsWon = 0;
    this.hasHitThisSwing = false;
    this.walkFrame = 0;
  }

  get alive() {
    return this.health > 0;
  }

  get busy() {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'ko';
  }

  heightNow() {
    return this.crouching ? FIGHTER.crouchHeight : FIGHTER.height;
  }

  // Holding away from the opponent (or down) raises a block. A block only
  // counts while standing or crouching on the ground and not attacking.
  updateBlock(holdBack, holdDown) {
    if (this.hitFrame > 0 && this.state === 'block') return; // blockstun: keep the guard up
    const want = (holdBack || holdDown) && this.onGround && !this.busy;
    this.blocking = want;
    if (want && this.state !== 'block') this.state = 'block';
    if (!want && this.state === 'block') this.state = 'idle';
  }

  startAttack(kind) {
    if (this.busy || !this.onGround && kind !== 'jumpKick') return false;
    if (!this.onGround && kind !== 'jumpKick') return false;
    const move = MOVES[kind];
    if (!move) return false;
    this.move = move;
    this.moveFrame = 0;
    this.state = 'attack';
    this.hasHitThisSwing = false;
    this.vx = 0;
    return true;
  }

  // A fireball needs meter and a cooled-down arm. It spawns in front of the
  // fighter and travels on its own; the match owns the projectile list.
  tryFireball() {
    if (this.busy || !this.onGround) return null;
    if (this.meter < FIGHTER.fireballCost) return null;
    if (this.fireballCooldown > 0) return null;
    this.meter -= FIGHTER.fireballCost;
    this.fireballCooldown = FIGHTER.fireballCooldownFrames;
    this.move = { name: 'fireball', range: 0, damage: 0, chip: 0, startup: 10, active: 2, recovery: 14, knockback: 0, hitstop: 0, meterGain: 0 };
    this.moveFrame = 0;
    this.state = 'attack';
    this.hasHitThisSwing = false;
    return {
      x: this.x + this.facing * (FIGHTER.width / 2 + 24),
      y: this.y - 96,
      vx: this.facing * FIREBALL.speed,
      owner: this,
      life: FIREBALL.lifetimeFrames,
    };
  }

  takeHit(move, attacker, blocked) {
    const damage = blocked ? move.chip : move.damage;
    this.health = Math.max(0, this.health - damage);
    if (blocked) {
      this.vx = attacker.facing * move.knockback * 0.35;
      this.state = 'block';
      this.hitFrame = 6;
    } else {
      this.state = this.health <= 0 ? 'ko' : 'hit';
      this.hitFrame = this.health <= 0 ? 9999 : 13;
      this.vx = attacker.facing * move.knockback;
      if (this.health <= 0) this.vy = -3;
    }
    if (this.health <= 0) this.state = 'ko';
    return damage;
  }

  // One frame of the fighter: advance the attack clock, gravity, and the
  // walk cycle. `input` is { left, right, jump, crouch } already resolved
  // to screen directions; the match passes facing-relative intents.
  step(input) {
    if (this.fireballCooldown > 0) this.fireballCooldown--;
    if (this.state === 'ko') {
      this.x += this.vx;
      this.vx *= 0.86;
      if (this.y < STAGE.groundY) {
        this.vy += FIGHTER.gravity;
        this.y += this.vy;
        if (this.y >= STAGE.groundY) { this.y = STAGE.groundY; this.vy = 0; }
      }
      this.x = clampX(this.x);
      return;
    }
    if (this.state === 'hit') {
      this.hitFrame--;
      this.x += this.vx;
      this.vx *= 0.82;
      if (this.hitFrame <= 0) { this.state = 'idle'; this.vx = 0; }
      this.x = clampX(this.x);
      return;
    }
    if (this.state === 'block' && this.hitFrame > 0) {
      // Blockstun: pushed back, cannot act until the frames run out.
      this.hitFrame--;
      this.x += this.vx;
      this.vx *= 0.82;
      if (this.hitFrame <= 0) { this.state = 'idle'; this.vx = 0; }
      this.x = clampX(this.x);
      return;
    }
    if (this.state === 'attack') {
      this.moveFrame++;
      const m = this.move;
      if (this.moveFrame >= m.startup + m.active + m.recovery) {
        this.move = null;
        this.state = 'idle';
      }
      // A jump kick keeps its owner drifting forward while it is out.
      if (!this.onGround) {
        this.vy += FIGHTER.gravity;
        this.y += this.vy;
        this.x += this.vx;
        if (this.y >= STAGE.groundY) { this.y = STAGE.groundY; this.vy = 0; this.onGround = true; }
      }
      this.x = clampX(this.x);
      return;
    }
    // Free movement.
    this.crouching = !!input.crouch && this.onGround;
    if (input.jump && this.onGround) {
      this.vy = -FIGHTER.jumpSpeed;
      this.onGround = false;
      this.state = 'jump';
    }
    if (input.left || input.right) {
      const dir = input.left ? -1 : 1;
      this.vx = dir * FIGHTER.walkSpeed;
      if (this.onGround && !this.crouching) {
        this.state = 'walk';
        this.walkFrame++;
      }
    } else {
      this.vx = 0;
      if (this.onGround && this.state !== 'block') this.state = this.crouching ? 'crouch' : 'idle';
    }
    if (!this.onGround) {
      this.vy += FIGHTER.gravity;
      this.y += this.vy;
      this.state = 'jump';
      if (this.y >= STAGE.groundY) {
        this.y = STAGE.groundY;
        this.vy = 0;
        this.onGround = true;
        this.state = 'idle';
      }
    }
    this.x += this.vx;
    this.x = clampX(this.x);
  }

  // Is this fighter's attack live right now, and where does it reach?
  liveHitbox() {
    if (this.state !== 'attack' || !this.move) return null;
    const m = this.move;
    if (this.moveFrame < m.startup || this.moveFrame >= m.startup + m.active) return null;
    if (m.name === 'fireball') return null;
    return attackHitbox(this, m);
  }

  resetRound(x, facing) {
    this.x = x;
    this.y = STAGE.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = FIGHTER.maxHealth;
    this.meter = 0;
    this.state = 'idle';
    this.crouching = false;
    this.blocking = false;
    this.onGround = true;
    this.move = null;
    this.moveFrame = 0;
    this.hitFrame = 0;
    this.fireballCooldown = 0;
    this.hasHitThisSwing = false;
  }
}

function clampX(x) {
  return Math.max(STAGE.leftWall + FIGHTER.width / 2, Math.min(STAGE.rightWall - FIGHTER.width / 2, x));
}

// Push two overlapping bodies apart so fighters never stand inside each other.
export function separateBodies(a, b) {
  const minGap = FIGHTER.width - 6;
  const gap = b.x - a.x;
  if (Math.abs(gap) >= minGap) return;
  const push = (minGap - Math.abs(gap)) / 2;
  const dir = gap >= 0 ? 1 : -1;
  a.x = clampX(a.x - dir * push);
  b.x = clampX(b.x + dir * push);
}
