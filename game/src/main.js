// Ember Clash — the game loop and screens.
// One job: own the frame. It reads the keyboard, steps the match, plays the
// sounds the match reports, and draws the right screen: title, fight, pause
// or match end. Demo modes (?demo=title|fight|ko|winner) freeze a staged
// scene instead of playing, so screenshots are stable renders.

import { STAGE } from './config.js';
import { Keyboard, P1_KEYS, P2_KEYS } from './input.js';
import { Match, PHASE } from './match.js';
import { SoundBank } from './audio.js';
import { makeAi, difficultyForRound, aiControls } from './ai.js';
import { applyDemo, DEMO_MODES } from './demo.js';
import {
  drawStage, drawFighter, drawFireball, drawSparks, drawHud, banner, drawTitle,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const demoMode = params.get('demo');
const seed = Number(params.get('seed') ?? 20261129) || 20261129;

const keyboard = new Keyboard();
const sounds = new SoundBank();
const match = new Match(seed);

let screen = 'title';
let selectedMode = 0; // 0 = solo vs CPU, 1 = two-player versus
let cpu = null;
let paused = false;
let time = 0;
let demo = null;

if (demoMode && DEMO_MODES.includes(demoMode)) {
  demo = applyDemo(match, demoMode);
  screen = demo === 'title' ? 'title' : 'match';
  if (demo === 'title') selectedMode = 0;
}

function startMatch(mode) {
  match.resetMatch();
  cpu = mode === 0 ? makeAi(difficultyForRound(1)) : null;
  screen = 'match';
  paused = false;
  sounds.ensure();
  sounds.select();
  announce('Round 1. Fight!');
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function playEventSounds(events) {
  for (const e of events) {
    if (e.type === 'fight') sounds.round();
    else if (e.type === 'hit') sounds.hit();
    else if (e.type === 'blocked') sounds.block();
    else if (e.type === 'fireball') sounds.fireball();
    else if (e.type === 'ko' || e.type === 'timeout') sounds.ko();
    else if (e.type === 'roundStart') announce(`Round ${e.round}`);
  }
}

function frame() {
  time++;
  if (!demo) {
    if (keyboard.wasPressed('KeyM')) {
      const muted = sounds.toggleMute();
      announce(muted ? 'Sound muted' : 'Sound on');
    }
    if (screen === 'title') {
      if (keyboard.wasPressed('Digit1')) startMatch(0);
      if (keyboard.wasPressed('Digit2')) startMatch(1);
      if (keyboard.wasPressed('Enter')) startMatch(selectedMode);
      if (keyboard.wasPressed('ArrowUp') || keyboard.wasPressed('KeyW')) selectedMode = 0;
      if (keyboard.wasPressed('ArrowDown') || keyboard.wasPressed('KeyS')) selectedMode = 1;
    } else if (screen === 'match') {
      if (keyboard.wasPressed('KeyP') || keyboard.wasPressed('Escape')) paused = !paused;
      if (!paused) {
        if (match.phase === PHASE.matchEnd) {
          if (keyboard.wasPressed('KeyR')) startMatch(cpu ? 0 : 1);
          if (keyboard.wasPressed('Enter')) screen = 'title';
        } else {
          const p1 = keyboard.intentsFor(P1_KEYS);
          let p2;
          if (cpu) {
            if (match.round > cpu.difficulty) cpu.difficulty = difficultyForRound(match.round);
            p2 = aiControls(cpu, match.p2, match.p1, match.rng);
          } else {
            p2 = keyboard.intentsFor(P2_KEYS);
          }
          match.step({ p1, p2 });
          playEventSounds(match.events);
        }
      }
    }
  }
  draw();
  keyboard.endFrame();
  requestAnimationFrame(frame);
}

function draw() {
  ctx.clearRect(0, 0, STAGE.width, STAGE.height);
  const shakeX = match.shake ? (Math.random() - 0.5) * match.shake * 2 : 0;
  const shakeY = match.shake ? (Math.random() - 0.5) * match.shake * 2 : 0;
  drawStage(ctx, time, shakeX, shakeY);

  if (screen === 'title') {
    drawTitle(ctx, time, selectedMode);
    return;
  }

  for (const ball of match.fireballs) drawFireball(ctx, ball, time);
  drawFighter(ctx, match.p1, time);
  drawFighter(ctx, match.p2, time);
  drawSparks(ctx, match.sparks);
  drawHud(ctx, match);

  if (match.phase === PHASE.intro) {
    const n = Math.ceil((90 - match.phaseFrame) / 30);
    banner(ctx, `ROUND ${match.round}`, match.phaseFrame > 60 ? 'FIGHT!' : 'Ready…');
    void n;
  } else if (match.phase === PHASE.ko) {
    banner(ctx, 'K.O.!', match.roundWinner === 0 ? 'Time up — a draw' : `${match.roundWinner === 1 ? 'KIRA' : 'BRAM'} takes round ${match.round}`, '#ff3b30');
  } else if (match.phase === PHASE.roundEnd) {
    banner(ctx, match.roundWinner === 0 ? 'DRAW' : `ROUND ${match.round} — ${match.roundWinner === 1 ? 'KIRA' : 'BRAM'}`, '');
  } else if (match.phase === PHASE.matchEnd) {
    const name = match.winner === 1 ? 'KIRA' : 'BRAM';
    banner(ctx, `${name} WINS!`, `${match.p1.roundsWon} — ${match.p2.roundsWon} · R rematch · Enter for title`, '#ffd23f');
  }

  if (paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    banner(ctx, 'PAUSED', 'P to resume · M mute', '#fff');
  }
}

canvas.addEventListener('click', (e) => {
  if (demo || screen !== 'title') return;
  const rect = canvas.getBoundingClientRect();
  const y = ((e.clientY - rect.top) / rect.height) * STAGE.height;
  if (y > 286 && y < 332) startMatch(0);
  else if (y > 342 && y < 388) startMatch(1);
});

// Expose the match for the play-test harness: window.__match lets a script
// drive the game and read its state without touching the keyboard.
window.__match = match;
window.__startMatch = startMatch;

requestAnimationFrame(frame);
