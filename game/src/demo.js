// Ember Clash — demo scenes for screenshots.
// One job: stage a frozen, readable moment of the game for each ?demo=
// mode, using the real match and renderer, so every screenshot is a render
// of the game's own code. Nothing here is random: the same URL always shows
// the same frame.
//
//   ?demo=title   the title screen with both modes and the controls
//   ?demo=fight   mid-fight: a heavy strike landing, sparks flying
//   ?demo=ko      the K.O. moment, Bram down, round 2 to Kira
//   ?demo=winner  the match winner screen, Kira takes the match 2–0

import { MOVES } from './config.js';
import { PHASE } from './match.js';

export const DEMO_MODES = ['title', 'fight', 'ko', 'winner'];

export function applyDemo(match, mode) {
  const { p1, p2 } = match;
  if (mode === 'fight') {
    match.phase = PHASE.fight;
    match.phaseFrame = 0;
    match.round = 2;
    match.timeLeft = 73;
    p1.roundsWon = 1;
    p2.roundsWon = 0;
    p1.resetRound(560, 1);
    p2.resetRound(660, -1);
    p1.health = 62;
    p2.health = 48;
    p1.meter = 55;
    p2.meter = 30;
    // Kira's heavy slash is one frame into its active window; Bram reels.
    p1.state = 'attack';
    p1.move = MOVES.heavy;
    p1.moveFrame = MOVES.heavy.startup + 1;
    p1.hasHitThisSwing = true;
    p2.state = 'hit';
    p2.hitFrame = 10;
    p2.vx = 4;
    match.sparks.push({ x: 640, y: 470, life: 12, color: '#ffd23f', big: true });
    match.sparks.push({ x: 620, y: 500, life: 9, color: '#ff9a2a', big: false });
    match.shake = 4;
    return 'fight';
  }
  if (mode === 'ko') {
    match.phase = PHASE.ko;
    match.phaseFrame = 45;
    match.round = 2;
    match.timeLeft = 41;
    p1.roundsWon = 1;
    p2.roundsWon = 0;
    p1.resetRound(520, 1);
    p2.resetRound(700, -1);
    p1.health = 71;
    p2.health = 0;
    p1.meter = 80;
    p2.meter = 12;
    p2.state = 'ko';
    p2.hitFrame = 9999;
    match.roundWinner = 1;
    match.sparks.push({ x: 690, y: 480, life: 10, color: '#ffd23f', big: true });
    return 'ko';
  }
  if (mode === 'winner') {
    match.phase = PHASE.matchEnd;
    match.phaseFrame = 0;
    match.round = 2;
    match.timeLeft = 12;
    p1.roundsWon = 2;
    p2.roundsWon = 0;
    p1.resetRound(500, 1);
    p2.resetRound(760, -1);
    p1.health = 64;
    p2.health = 0;
    p1.meter = 45;
    p2.meter = 0;
    p2.state = 'ko';
    p2.hitFrame = 9999;
    match.winner = 1;
    match.roundWinner = 1;
    return 'winner';
  }
  return 'title';
}
