import { randomUUID } from 'crypto';
import { db } from '../db/connection';

const ADJECTIVES = [
  'fierce', 'cunning', 'brave', 'swift', 'mighty', 'sly', 'noble', 'wild',
  'clever', 'bold', 'silent', 'proud', 'gentle', 'fierce', 'loyal', 'keen',
  'sharp', 'steady', 'fearless', 'stealthy', 'vivid', 'grand', 'alert', 'daring',
  'eager', 'fierce', 'gracious', 'happy', 'jolly', 'kind', 'lively', 'merry',
  'nice', 'plucky', 'quick', 'ready', 'super', 'tough', 'upbeat', 'valiant',
  'witty', 'zesty', 'agile', 'bright', 'calm', 'elegant', 'fancy', 'glorious',
  'heroic', 'icy', 'jumpy', 'magic', 'nifty', 'orange', 'playful', 'quirky',
  'royal', 'sunny', 'tiny', 'unique', 'vast', 'warm', 'young', 'zealous',
];

const ANIMALS = [
  'lion', 'fox', 'eagle', 'wolf', 'bear', 'tiger', 'hawk', 'shark',
  'dragon', 'panther', 'falcon', 'cobra', 'buffalo', 'cheetah', 'jaguar',
  'rhino', 'hippo', 'moose', 'elk', 'stag', 'ram', 'goat', 'camel',
  'llama', 'panda', 'koala', 'sloth', 'lemur', 'otter', 'seal', 'walrus',
  'orca', 'whale', 'dolphin', 'raven', 'crow', 'owl', 'bat', 'rat',
  'toad', 'newt', 'salamander', 'gecko', 'iguana', 'chameleon', 'vulture',
  'condor', 'crane', 'heron', 'stork', 'swan', 'goose', 'duck', 'frog',
  'crab', 'lobster', 'shrimp', 'snail', 'worm', 'beetle', 'wasp', 'hornet',
];

function generateAnimalName(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  return `${adj}-${animal}`;
}

export type Player = 1 | 2;

export interface GameState {
  pits: number[];
  currentPlayer: Player;
  scores: { 1: number; 2: number };
  message: string;
  isGameOver: boolean;
  lastMove?: { from: number; to: number; captures: number[] };
  playerNames: { 1: string; 2: string };
  gameId?: string;
}

function getPlayerPits(player: Player): number[] {
  return player === 1 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12];
}

function getStoreIndex(player: Player): number {
  return player === 1 ? 6 : 13;
}

function canPlay(state: GameState, pitIndex: number): boolean {
  if (state.isGameOver) return false;
  const playerPits = getPlayerPits(state.currentPlayer);
  return playerPits.includes(pitIndex) && state.pits[pitIndex] > 0;
}

export function sow(state: GameState, pitIndex: number): { state: GameState; steps: number[]; captures: number[]; extraTurn: boolean } | null {
  if (!canPlay(state, pitIndex)) return null;

  let pits = [...state.pits];
  let seeds = pits[pitIndex];
  pits[pitIndex] = 0;

  const steps: number[] = [pitIndex];
  let currentIndex = pitIndex;
  const opponentStore = getStoreIndex(state.currentPlayer === 1 ? 2 : 1);

  while (seeds > 0) {
    currentIndex = (currentIndex + 1) % 14;
    if (currentIndex === opponentStore) continue;
    pits[currentIndex]++;
    seeds--;
    steps.push(currentIndex);
  }

  const ownPits = getPlayerPits(state.currentPlayer);
  const ownStore = getStoreIndex(state.currentPlayer);
  let captures: number[] = [];

  if (ownPits.includes(currentIndex) && pits[currentIndex] === 1) {
    const oppositeIndex = 12 - currentIndex;
    if (pits[oppositeIndex] > 0) {
      captures = [currentIndex, oppositeIndex];
      pits[ownStore] += pits[oppositeIndex] + 1;
      pits[oppositeIndex] = 0;
      pits[currentIndex] = 0;
    }
  }

  const extraTurn = currentIndex === ownStore;
  const scores = { 1: pits[6], 2: pits[13] };

  const p1PitsEmpty = getPlayerPits(1).every(i => pits[i] === 0);
  const p2PitsEmpty = getPlayerPits(2).every(i => pits[i] === 0);
  const isGameOver = p1PitsEmpty || p2PitsEmpty;

  if (isGameOver) {
    if (p1PitsEmpty) {
      getPlayerPits(2).forEach(i => {
        pits[13] += pits[i];
        pits[i] = 0;
      });
    } else {
      getPlayerPits(1).forEach(i => {
        pits[6] += pits[i];
        pits[i] = 0;
      });
    }
    scores[1] = pits[6];
    scores[2] = pits[13];
  }

  const nextPlayer: Player = extraTurn ? state.currentPlayer : (state.currentPlayer === 1 ? 2 : 1);

  const nextName = state.playerNames[nextPlayer] || `Player ${nextPlayer}`;
  let message = isGameOver
    ? getWinnerMessage(scores, state.playerNames)
    : `${extraTurn ? `${nextName} gets another turn!` : `${nextName}'s turn`}`;

  const newState: GameState = {
    ...state,
    pits,
    currentPlayer: nextPlayer,
    scores,
    message,
    isGameOver,
    lastMove: { from: pitIndex, to: currentIndex, captures },
  };

  return { state: newState, steps, captures, extraTurn };
}

function getWinnerMessage(scores: { 1: number; 2: number }, names: { 1: string; 2: string }): string {
  const n1 = names[1] || 'Player 1';
  const n2 = names[2] || 'Player 2';
  if (scores[1] > scores[2]) return `${n1} wins! ${scores[1]} - ${scores[2]}`;
  if (scores[2] > scores[1]) return `${n2} wins! ${scores[2]} - ${scores[1]}`;
  return `It's a draw! ${scores[1]} - ${scores[2]}`;
}

function createInitialState(player1Name: string): GameState {
  const p1 = player1Name || generateAnimalName();
  const pits = new Array(14).fill(0);
  [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12].forEach(i => pits[i] = 4);
  return {
    pits,
    currentPlayer: 1,
    scores: { 1: 0, 2: 0 },
    message: `${p1}'s turn`,
    isGameOver: false,
    playerNames: { 1: p1, 2: '' },
  };
}

export async function createGame(player1Name: string, player1Id?: string): Promise<string> {
  const state = createInitialState(player1Name);
  const id = randomUUID();
  db.prepare(`
    INSERT INTO Games (id, player1_name, player1_id, pits, current_player, scores, status, message)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    state.playerNames[1],
    player1Id ?? null,
    JSON.stringify(state.pits),
    state.currentPlayer,
    JSON.stringify(state.scores),
    'waiting',
    state.message
  );
  return id;
}

export async function getGames(status?: string, excludePlayer1Id?: string): Promise<any[]> {
  let sql = `
    SELECT id, player1_name, player2_name, player1_id, player2_id, status, current_player, scores, winner, message, updated_at
    FROM Games
  `;
  const conditions: string[] = [];
  const params: any[] = [];

  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }
  if (excludePlayer1Id) {
    conditions.push('(player1_id IS NULL OR player1_id != ?)');
    params.push(excludePlayer1Id);
  }
  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }
  sql += ' ORDER BY updated_at DESC';

  const rows = db.prepare(sql).all(...params);
  return rows.map((r: any) => ({
    id: r.id,
    player1Name: r.player1_name,
    player2Name: r.player2_name,
    player1Id: r.player1_id,
    player2Id: r.player2_id,
    status: r.status,
    currentPlayer: r.current_player,
    scores: JSON.parse(r.scores),
    winner: r.winner,
    message: r.message,
    updatedAt: r.updated_at,
  }));
}

export async function getGame(id: string): Promise<GameState | null> {
  const row: any = db.prepare('SELECT * FROM Games WHERE id = ?').get(id);
  if (!row) return null;
  return {
    pits: JSON.parse(row.pits),
    currentPlayer: row.current_player,
    scores: JSON.parse(row.scores),
    message: row.message,
    isGameOver: row.status === 'completed',
    lastMove: row.last_move ? JSON.parse(row.last_move) : undefined,
    playerNames: { 1: row.player1_name, 2: row.player2_name || '' },
    gameId: row.id,
  };
}

export async function joinGame(id: string, player2Name: string, playerId?: string): Promise<GameState | null> {
  const game = await getGame(id);
  if (!game) return null;

  const row: any = db.prepare('SELECT player1_id, player2_id FROM Games WHERE id = ?').get(id);
  if (row?.player2_id) return null;

  // Prevent joining your own game
  if (row?.player1_id && row.player1_id === playerId) return null;

  const state = { ...game, playerNames: { ...game.playerNames, 2: player2Name || generateAnimalName() } };

  db.prepare(`
    UPDATE Games
    SET player2_name = ?, player2_id = ?, status = ?, pits = ?, scores = ?, message = ?
    WHERE id = ?
  `).run(
    state.playerNames[2],
    playerId ?? null,
    'ongoing',
    JSON.stringify(state.pits),
    JSON.stringify(state.scores),
    state.message,
    id
  );

  return state;
}

export async function makeMove(id: string, player: Player, pitIndex: number, playerId?: string): Promise<GameState | null> {
  const game = await getGame(id);
  if (!game || game.isGameOver || game.currentPlayer !== player) return null;

  // Validate that the move sender is actually the player they claim to be
  if (playerId) {
    const row: any = db.prepare('SELECT player1_id, player2_id FROM Games WHERE id = ?').get(id);
    if (player === 1 && row?.player1_id && row.player1_id !== playerId) return null;
    if (player === 2 && row?.player2_id && row.player2_id !== playerId) return null;
  }

  const result = sow(game, pitIndex);
  if (!result) return null;

  const { state: newState } = result;
  const status = newState.isGameOver ? 'completed' : 'ongoing';
  const winner = newState.isGameOver
    ? (newState.scores[1] > newState.scores[2] ? 1 : newState.scores[2] > newState.scores[1] ? 2 : null)
    : null;

  db.prepare(`
    UPDATE Games
    SET pits = ?, current_player = ?, scores = ?, status = ?, message = ?, winner = ?, last_move = ?
    WHERE id = ?
  `).run(
    JSON.stringify(newState.pits),
    newState.currentPlayer,
    JSON.stringify(newState.scores),
    status,
    newState.message,
    winner,
    JSON.stringify(newState.lastMove),
    id
  );

  return newState;
}

export async function getActiveGameForPlayer(playerId: string): Promise<any | null> {
  const row: any = db.prepare(`
    SELECT id, player1_name, player2_name, player1_id, player2_id, status, current_player, scores, winner, message, updated_at
    FROM Games
    WHERE (player1_id = ? OR player2_id = ?) AND status IN ('waiting', 'ongoing')
    ORDER BY updated_at DESC
    LIMIT 1
  `).get(playerId, playerId);
  if (!row) return null;
  return {
    id: row.id,
    player1Name: row.player1_name,
    player2Name: row.player2_name,
    player1Id: row.player1_id,
    player2Id: row.player2_id,
    status: row.status,
    currentPlayer: row.current_player,
    scores: JSON.parse(row.scores),
    winner: row.winner,
    message: row.message,
    updatedAt: row.updated_at,
  };
}

export async function forfeitGame(id: string, playerId?: string): Promise<GameState | null> {
  const game = await getGame(id);
  if (!game || game.isGameOver) return null;

  // Determine which player is forfeiting
  const row: any = db.prepare('SELECT player1_id, player2_id FROM Games WHERE id = ?').get(id);
  let forfeiting: Player;
  if (row?.player1_id && row.player1_id === playerId) {
    forfeiting = 1;
  } else if (row?.player2_id && row.player2_id === playerId) {
    forfeiting = 2;
  } else {
    // Fallback: if no playerId or unknown, assume player 1 forfeits
    forfeiting = 1;
  }

  const winner: Player = forfeiting === 1 ? 2 : 1;

  const state: GameState = {
    ...game,
    isGameOver: true,
    scores: { ...game.scores, [winner]: game.scores[winner] + 999 },
    message: `${game.playerNames[forfeiting]} forfeited. ${game.playerNames[winner]} wins!`,
    lastMove: game.lastMove,
  };

  db.prepare(`
    UPDATE Games
    SET status = ?, message = ?, winner = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run('completed', state.message, winner, id);

  return state;
}
