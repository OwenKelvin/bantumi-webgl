import { Injectable, signal, computed } from '@angular/core';

export type Player = 1 | 2;

export interface PitState {
  index: number;      // 0-5 = P1 pits, 6-11 = P2 pits
  seeds: number;
  isStore: boolean;
  owner: Player;
}

export interface GameState {
  pits: number[];     // 0-5: P1 regular, 6: P1 store, 7-12: P2 regular, 13: P2 store
  currentPlayer: Player;
  scores: { 1: number; 2: number };
  message: string;
  isGameOver: boolean;
  animating: boolean;
  lastMove?: { from: number; to: number; captures: number[] };
  playerNames: { 1: string; 2: string };
  gameStarted: boolean;
  gameId?: string;
}

@Injectable({ providedIn: 'root' })
export class BantumiGameService {
  private readonly TOTAL_PITS = 14; // 6 + 1 store + 6 + 1 store
  private readonly INITIAL_SEEDS = 4;

  readonly state = signal<GameState>(this.createInitialState());

  readonly currentPlayer = computed(() => this.state().currentPlayer);
  readonly scores = computed(() => this.state().scores);
  readonly isGameOver = computed(() => this.state().isGameOver);
  readonly message = computed(() => this.state().message);
  readonly animating = computed(() => this.state().animating);
  readonly playerNames = computed(() => this.state().playerNames);
  readonly gameStarted = computed(() => this.state().gameStarted);
  readonly gameId = computed(() => this.state().gameId);

  readonly gameMode = signal<'local' | 'host' | 'guest' | 'spectator' | null>(null);
  readonly previousPitsForAnimation = signal<number[] | null>(null);

  /** Returns the pit indices for a player's regular pits */
  getPlayerPits(player: Player): number[] {
    return player === 1 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12];
  }

  /** Returns the store index for a player */
  getStoreIndex(player: Player): number {
    return player === 1 ? 6 : 13;
  }

  /** Checks if a pit belongs to the current player and can be played */
  canPlay(pitIndex: number): boolean {
    const s = this.state();
    if (s.isGameOver || s.animating) return false;
    const playerPits = this.getPlayerPits(s.currentPlayer);
    return playerPits.includes(pitIndex) && s.pits[pitIndex] > 0;
  }

  /** Attempts to sow seeds from a pit. Returns move result for animation. */
  sow(pitIndex: number): { success: boolean; steps: number[]; captures: number[]; extraTurn: boolean } | null {
    if (!this.canPlay(pitIndex)) return null;

    const s = this.state();
    let pits = [...s.pits];
    let seeds = pits[pitIndex];
    pits[pitIndex] = 0;

    const steps: number[] = [pitIndex];
    let currentIndex = pitIndex;
    const opponentStore = this.getStoreIndex(s.currentPlayer === 1 ? 2 : 1);

    while (seeds > 0) {
      currentIndex = (currentIndex + 1) % this.TOTAL_PITS;
      // Skip opponent's store
      if (currentIndex === opponentStore) continue;
      pits[currentIndex]++;
      seeds--;
      steps.push(currentIndex);
    }

    // Check for capture: if last seed lands in own empty pit, capture opposite pit + last seed
    const ownPits = this.getPlayerPits(s.currentPlayer);
    const ownStore = this.getStoreIndex(s.currentPlayer);
    let captures: number[] = [];

    if (ownPits.includes(currentIndex) && pits[currentIndex] === 1) {
      // Landed in own empty pit -> capture
      const oppositeIndex = 12 - currentIndex;
      if (pits[oppositeIndex] > 0) {
        captures = [currentIndex, oppositeIndex];
        pits[ownStore] += pits[oppositeIndex] + 1;
        pits[oppositeIndex] = 0;
        pits[currentIndex] = 0;
      }
    }

    // Check for extra turn: last seed in own store
    const extraTurn = currentIndex === ownStore;

    // Update scores
    const scores = { 1: pits[6], 2: pits[13] };

    // Check game over: one side has no seeds
    const p1PitsEmpty = this.getPlayerPits(1).every(i => pits[i] === 0);
    const p2PitsEmpty = this.getPlayerPits(2).every(i => pits[i] === 0);
    const isGameOver = p1PitsEmpty || p2PitsEmpty;

    if (isGameOver) {
      // Collect remaining seeds
      if (p1PitsEmpty) {
        this.getPlayerPits(2).forEach(i => {
          pits[13] += pits[i];
          pits[i] = 0;
        });
      } else {
        this.getPlayerPits(1).forEach(i => {
          pits[6] += pits[i];
          pits[i] = 0;
        });
      }
      scores[1] = pits[6];
      scores[2] = pits[13];
    }

    const nextPlayer: Player = extraTurn ? s.currentPlayer : (s.currentPlayer === 1 ? 2 : 1);

    const nextName = s.playerNames[nextPlayer] || `Player ${nextPlayer}`;
    let message = isGameOver
      ? this.getWinnerMessage(scores)
      : `${extraTurn ? `${nextName} gets another turn!` : `${nextName}'s turn`}`;

    this.state.set({
      ...s,
      pits,
      currentPlayer: nextPlayer,
      scores,
      message,
      isGameOver,
      animating: false,
      lastMove: { from: pitIndex, to: currentIndex, captures }
    });

    return { success: true, steps, captures, extraTurn };
  }

  resetGame(): void {
    const names = this.state().playerNames;
    this.state.set({ ...this.createInitialState(), playerNames: names });
  }

  startGame(): void {
    this.state.update(s => {
      const currentName = s.playerNames[s.currentPlayer] || `Player ${s.currentPlayer}`;
      return { ...s, gameStarted: true, message: `${currentName}'s turn` };
    });
  }

  setPlayerName(player: Player, name: string): void {
    this.state.update(s => ({
      ...s,
      playerNames: { ...s.playerNames, [player]: name }
    }));
  }

  setAnimating(value: boolean): void {
    this.state.update(s => ({ ...s, animating: value }));
  }

  setGameMode(mode: 'local' | 'host' | 'guest' | 'spectator' | null): void {
    this.gameMode.set(mode);
  }

  setOnlineState(state: GameState): void {
    this.state.set({ ...state, gameStarted: true });
  }

  /** Pure helper: compute sow steps and captures from a pre-move pit array without mutating state. */
  computeSowSteps(pits: number[], player: Player, pitIndex: number): { steps: number[]; captures: number[] } {
    const seeds = pits[pitIndex];
    const steps: number[] = [pitIndex];
    let currentIndex = pitIndex;
    const opponentStore = player === 1 ? 13 : 6;
    const ownPits = player === 1 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12];
    const ownStore = player === 1 ? 6 : 13;

    // Simulate distribution on a copy
    const sim = [...pits];
    sim[pitIndex] = 0;
    let remaining = seeds;

    while (remaining > 0) {
      currentIndex = (currentIndex + 1) % this.TOTAL_PITS;
      if (currentIndex === opponentStore) continue;
      sim[currentIndex]++;
      remaining--;
      steps.push(currentIndex);
    }

    let captures: number[] = [];
    if (ownPits.includes(currentIndex) && sim[currentIndex] === 1) {
      const oppositeIndex = 12 - currentIndex;
      if (sim[oppositeIndex] > 0) {
        captures = [currentIndex, oppositeIndex];
      }
    }

    return { steps, captures };
  }

  private createInitialState(): GameState {
    const pits = new Array(this.TOTAL_PITS).fill(0);
    // P1 pits: 0-5, P1 store: 6, P2 pits: 7-12, P2 store: 13
    [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12].forEach(i => pits[i] = this.INITIAL_SEEDS);

    return {
      pits,
      currentPlayer: 1,
      scores: { 1: 0, 2: 0 },
      message: "Player 1's turn",
      isGameOver: false,
      animating: false,
      playerNames: { 1: 'Player 1', 2: 'Player 2' },
      gameStarted: false
    };
  }

  private getWinnerMessage(scores: { 1: number; 2: number }): string {
    const names = this.state().playerNames;
    const name1 = names[1] || 'Player 1';
    const name2 = names[2] || 'Player 2';
    if (scores[1] > scores[2]) return `${name1} wins! ${scores[1]} - ${scores[2]}`;
    if (scores[2] > scores[1]) return `${name2} wins! ${scores[2]} - ${scores[1]}`;
    return `It's a draw! ${scores[1]} - ${scores[2]}`;
  }
}
