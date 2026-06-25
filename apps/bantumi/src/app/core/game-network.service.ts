import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { io, Socket } from 'socket.io-client';
import { BantumiGameService, GameState, Player } from './bantumi-game.service';
import { PlayerIdService } from './player-id.service';

const API_URL = 'https://88k53n15-3333.inc1.devtunnels.ms/api';

@Injectable({ providedIn: 'root' })
export class GameNetworkService {
  private http = inject(HttpClient);
  private game = inject(BantumiGameService);
  private playerId = inject(PlayerIdService);

  private socket: Socket | null = null;
  connected = signal(false);

  connect(): void {
    if (this.socket?.connected) return;
    this.socket = io('https://88k53n15-3333.inc1.devtunnels.ms/');

    this.socket.on('connect', () => {
      console.log('Socket connected');
      this.connected.set(true);
    });

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected');
      this.connected.set(false);
    });

    this.socket.on('state-update', (state: GameState) => {
      this.applyRemoteState(state);
    });

    this.socket.on('game-over', () => {
      // state-update already has final state
    });
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
    this.connected.set(false);
  }

  joinRoom(gameId: string): void {
    this.socket?.emit('join-room', gameId);
  }

  sendMove(gameId: string, player: Player, pitIndex: number): void {
    this.socket?.emit('move', { gameId, player, pitIndex, playerId: this.playerId.playerId() });
  }

  createGame(player1Name: string) {
    return this.http.post<{ id: string }>(`${API_URL}/games`, { player1Name, playerId: this.playerId.playerId() });
  }

  joinGame(gameId: string, player2Name: string) {
    return this.http.post<GameState>(`${API_URL}/games/${gameId}/join`, { player2Name, playerId: this.playerId.playerId() });
  }

  getGames(status?: string) {
    const params = [`status=${status || ''}`, `excludePlayerId=${this.playerId.playerId()}`].join('&');
    return this.http.get<any[]>(`${API_URL}/games?${params}`);
  }

  getGame(gameId: string) {
    return this.http.get<GameState>(`${API_URL}/games/${gameId}`);
  }

  getActiveGame() {
    return this.http.get<any | null>(`${API_URL}/games/active?playerId=${this.playerId.playerId()}`);
  }

  forfeitGame(gameId: string) {
    return this.http.post<GameState>(`${API_URL}/games/${gameId}/forfeit`, { playerId: this.playerId.playerId() });
  }

  private applyRemoteState(state: GameState): void {
    const current = this.game.state();
    const isRemoteMove =
      state.lastMove &&
      this.game.gameMode() !== 'local' &&
      this.game.gameMode() !== null &&
      (!current.lastMove ||
        state.lastMove.from !== current.lastMove.from ||
        state.lastMove.to !== current.lastMove.to);

    if (isRemoteMove) {
      this.game.previousPitsForAnimation.set([...current.pits]);
      this.game.state.set({
        ...state,
        animating: true,
        gameStarted: true,
      });
    } else {
      this.game.state.set({
        ...state,
        animating: current.animating,
        gameStarted: true,
      });
    }
  }
}
