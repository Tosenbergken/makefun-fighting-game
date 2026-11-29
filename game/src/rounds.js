// rounds.js — round timer, best-of-3 flow, KO/timeout/win transitions, rematch.

import { ROUND } from './config.js';

export class Rounds {
  constructor() {
    this.reset();
  }

  reset() {
    this.roundNo = 1;
    this.wins = [0, 0];
    this.timer = ROUND.seconds * 60;
    this.phase = 'intro';     // intro | fight | ko | roundEnd | matchEnd
    this.phaseFrame = 0;
    this.winner = null;       // fighter index or null (timeout draw)
    this.matchOver = false;
    this.banner = 'ROUND 1';
  }

  beginFight() {
    this.phase = 'fight';
    this.phaseFrame = 0;
    this.banner = 'FIGHT!';
  }

  // step per sim frame; f0/f1 fighters. Returns null or an action string.
  step(f0, f1) {
    this.phaseFrame++;
    let action = null;
    if (this.phase === 'intro') {
      this.banner = `ROUND ${this.roundNo}`;
      if (this.phaseFrame > 90) { this.beginFight(); action = 'fight-start'; }
    } else if (this.phase === 'fight') {
      this.banner = null;
      if (this.timer > 0) this.timer--;
      if (f0.hp <= 0 || f1.hp <= 0) {
        this.declare(f0.hp <= 0 ? 1 : 0, f0, f1);
        action = 'ko';
      } else if (this.timer === 0) {
        const winner = f0.hp === f1.hp ? null : (f0.hp > f1.hp ? 0 : 1);
        this.declare(winner, f0, f1);
        action = 'timeout';
      }
    } else if (this.phase === 'ko') {
      this.banner = this.winner === null ? 'DRAW' : 'K.O.';
      if (this.phaseFrame > 110) {
        this.phase = 'roundEnd';
        this.phaseFrame = 0;
      }
    } else if (this.phase === 'roundEnd') {
      if (this.winner !== null && this.wins[this.winner] >= ROUND.roundsToWin) {
        this.phase = 'matchEnd';
        this.matchOver = true;
        this.banner = `${this.winner === 0 ? f0.stats.name : f1.stats.name} WINS!`;
        action = 'match-end';
      } else {
        this.banner = this.winner === null ? 'DRAW' : `${this.winner === 0 ? f0.stats.name : f1.stats.name} WINS ROUND`;
        if (this.phaseFrame > 130) {
          this.roundNo++;
          this.timer = ROUND.seconds * 60;
          this.phase = 'intro';
          this.phaseFrame = 0;
          action = 'round-reset';
        }
      }
    }
    return action;
  }

  declare(winnerIdx, f0, f1) {
    this.winner = winnerIdx;
    if (winnerIdx !== null) this.wins[winnerIdx]++;
    const loser = winnerIdx === 0 ? f1 : winnerIdx === 1 ? f0 : null;
    if (loser) {
      loser.enterKO();
      if (winnerIdx === 0) f0.winPose = true; else f1.winPose = true;
    }
    this.phase = 'ko';
    this.phaseFrame = 0;
  }
}
