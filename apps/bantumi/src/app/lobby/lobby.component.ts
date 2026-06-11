import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { GameNetworkService } from '../core/game-network.service';
import { BantumiGameService } from '../core/bantumi-game.service';
import { PlayerIdService } from '../core/player-id.service';
import { generateAnimalName } from '../core/animal-names';

@Component({
  selector: 'app-lobby',
  standalone: true,
  imports: [FormsModule, DatePipe],
  template: `
    <div class="relative w-full h-full flex flex-col items-center justify-center select-none bg-[#1A120B]">
      <div class="flex flex-col items-center gap-6 p-10 rounded-2xl bg-[#2C1810] border border-[#5C3A1E] shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-auto">
        <h1 class="text-3xl font-bold text-[#F5E6D3]">Bantumi Online</h1>

        <!-- Connection Status -->
        <div class="flex items-center gap-2">
          <span class="w-2 h-2 rounded-full" [class.bg-green-500]="network.connected()" [class.bg-red-500]="!network.connected()"></span>
          <span class="text-xs text-[#A67B5B]">{{ network.connected() ? 'Connected' : 'Disconnected' }}</span>
        </div>

        <!-- Mode Selector -->
        <div class="flex gap-4 w-full">
          <button
            (click)="game.setGameMode('local'); router.navigate(['/local'])"
            [disabled]="isLoading()"
            class="flex-1 px-6 py-4 rounded-xl bg-[#1A120B] border border-[#5C3A1E] text-[#F5E6D3] hover:border-[#A67B5B] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span class="text-lg font-semibold">Play Local</span>
            <p class="text-xs text-[#A67B5B] mt-1">Two players on one screen</p>
          </button>
        </div>

        <!-- Player Name -->
        <div class="w-full p-4 rounded-xl bg-[#1A120B] border border-[#5C3A1E]/60">
          <h3 class="text-sm font-semibold text-[#FFE44D] uppercase tracking-wider mb-3">Your Name</h3>
          <input
            type="text"
            [ngModel]="playerName()"
            (ngModelChange)="playerName.set($event)"
            [disabled]="isLoading()"
            placeholder="Enter your name"
            class="w-full px-4 py-2 rounded-lg bg-[#2C1810] border border-[#5C3A1E] text-[#F5E6D3] placeholder-[#58595B] focus:border-[#A67B5B] focus:outline-none disabled:opacity-40"
          />
        </div>

        <!-- Active Game Controls -->
        @if (activeGame(); as ag) {
          <div class="w-full p-4 rounded-xl bg-[#1A120B] border border-[#5C3A1E]/60">
            <h3 class="text-sm font-semibold text-[#FFE44D] uppercase tracking-wider mb-3">Your Game</h3>
            <div class="flex items-center justify-between p-3 rounded-lg bg-[#2C1810] border border-[#5C3A1E]">
              <div class="flex flex-col">
                <span class="text-sm text-[#F5E6D3] font-medium">Host: {{ ag.player1Name }}</span>
                <span class="text-xs text-[#A67B5B]">Status: {{ ag.status }}</span>
              </div>
              <div class="flex gap-2">
                <button
                  (click)="resumeGame(ag.id, ag)"
                  [disabled]="isLoading()"
                  class="px-4 py-1.5 rounded-full bg-[#FFD700] text-[#1A120B] text-sm font-bold hover:bg-[#FFE44D] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Resume
                </button>
                <button
                  (click)="forfeitCurrentGame(ag.id)"
                  [disabled]="isLoading()"
                  class="px-4 py-1.5 rounded-full bg-[#FF8583] text-[#1A120B] text-sm font-bold hover:bg-[#FFB3B1] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Forfeit
                </button>
              </div>
            </div>
          </div>
        } @else {
          <!-- Create Game -->
          <div class="w-full p-4 rounded-xl bg-[#1A120B] border border-[#5C3A1E]/60">
            <h3 class="text-sm font-semibold text-[#FFE44D] uppercase tracking-wider mb-3">Create Game</h3>
            <div class="flex gap-3">
              <button
                (click)="createGame()"
                [disabled]="isLoading()"
                class="px-6 py-2 rounded-full bg-[#FFD700] text-[#1A120B] font-bold hover:bg-[#FFE44D] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Create
              </button>
            </div>
          </div>
        }

        <!-- Waiting Games -->
        <div class="w-full p-4 rounded-xl bg-[#1A120B] border border-[#5C3A1E]/60">
          <h3 class="text-sm font-semibold text-[#FFE44D] uppercase tracking-wider mb-3">Waiting for Opponent</h3>
          @if (waitingGames().length === 0) {
            <p class="text-sm text-[#58595B]">No games waiting. Create one above!</p>
          } @else {
            <div class="space-y-2">
              @for (g of waitingGames(); track g.id) {
                <div class="flex items-center justify-between p-3 rounded-lg bg-[#2C1810] border border-[#5C3A1E]">
                  <div class="flex flex-col">
                    <span class="text-sm text-[#F5E6D3] font-medium">Host: {{ g.player1Name }}</span>
                    <span class="text-xs text-[#A67B5B]">Created {{ g.updatedAt | date:'short' }}</span>
                  </div>
                  @if (isOwnGame(g)) {
                    <span class="text-xs text-[#58595B]">Your game</span>
                  } @else {
                    <button
                      (click)="joinGame(g.id)"
                      [disabled]="isLoading()"
                      class="px-4 py-1.5 rounded-full bg-[#6B4226] text-[#F5E6D3] text-sm hover:bg-[#8B5E3C] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Join
                    </button>
                  }
                </div>
              }
            </div>
          }
        </div>

        <!-- Ongoing Games -->
        <div class="w-full p-4 rounded-xl bg-[#1A120B] border border-[#5C3A1E]/60">
          <h3 class="text-sm font-semibold text-[#FFE44D] uppercase tracking-wider mb-3">Ongoing Games</h3>
          @if (ongoingGames().length === 0) {
            <p class="text-sm text-[#58595B]">No active games. Join a waiting game to start!</p>
          } @else {
            <div class="space-y-2">
              @for (g of ongoingGames(); track g.id) {
                @if (isOwnGame(g)) {
                  <div class="flex items-center justify-between p-3 rounded-lg bg-[#2C1810] border border-[#5C3A1E]">
                    <div class="flex flex-col">
                      <span class="text-sm text-[#F5E6D3] font-medium">{{ g.player1Name }} vs {{ g.player2Name || '...' }}</span>
                      <span class="text-xs text-[#A67B5B]">Turn: {{ g.message }}</span>
                    </div>
                    <div class="flex gap-2">
                      <span class="text-xs text-[#58595B]">Your game</span>
                      <button
                        (click)="resumeGame(g.id, g)"
                        [disabled]="isLoading()"
                        class="px-4 py-1.5 rounded-full bg-[#FFD700] text-[#1A120B] text-sm font-bold hover:bg-[#FFE44D] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Resume
                      </button>
                    </div>
                  </div>
                } @else {
                  <div
                    class="flex items-center justify-between p-3 rounded-lg bg-[#2C1810] border border-[#5C3A1E] cursor-pointer hover:border-[#A67B5B] transition-all"
                    (click)="spectateGame(g.id)"
                  >
                    <div class="flex flex-col">
                      <span class="text-sm text-[#F5E6D3] font-medium">{{ g.player1Name }} vs {{ g.player2Name || '...' }}</span>
                      <span class="text-xs text-[#A67B5B]">Turn: {{ g.message }}</span>
                    </div>
                    <span class="text-xs px-2 py-1 rounded-full bg-[#5C3A1E] text-[#FFE44D]">Spectate</span>
                  </div>
                }
              }
            </div>
          }
        </div>

        <!-- Refresh Button -->
        <button
          (click)="refreshGames()"
          [disabled]="isLoading()"
          class="px-4 py-2 rounded-full bg-[#3A2518] text-[#A67B5B] text-sm hover:bg-[#5C3A1E] hover:text-[#F5E6D3] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Refresh List
        </button>
      </div>
    </div>
  `
})
export class LobbyComponent implements OnInit, OnDestroy {
  network = inject(GameNetworkService);
  game = inject(BantumiGameService);
  router = inject(Router);
  playerId = inject(PlayerIdService);

  playerName = signal('');
  waitingGames = signal<any[]>([]);
  ongoingGames = signal<any[]>([]);
  activeGame = signal<any | null>(null);
  isLoading = signal(false);
  private pollInterval: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.network.connect();
    this.loadActiveGame();
    this.refreshGames();
    this.pollInterval = setInterval(() => this.refreshGames(), 3000);
  }

  ngOnDestroy(): void {
    if (this.pollInterval) clearInterval(this.pollInterval);
  }

  isOwnGame(g: any): boolean {
    const id = this.playerId.playerId();
    return g.player1Id === id || g.player2Id === id;
  }

  private loadActiveGame(): void {
    this.network.getActiveGame().subscribe({
      next: (game) => this.activeGame.set(game),
      error: (err) => console.error('Failed to load active game', err),
    });
  }

  createGame(): void {
    if (this.isLoading()) return;
    const name = this.playerName().trim() || generateAnimalName();
    this.isLoading.set(true);
    this.network.createGame(name).subscribe({
      next: ({ id }) => {
        this.game.setGameMode('host');
        this.game.state.update(s => ({ ...s, gameId: id, playerNames: { ...s.playerNames, 1: name } }));
        this.network.joinRoom(id);
        this.router.navigate(['/game', id]);
      },
      error: (err) => {
        console.error('Create game failed', err);
        this.isLoading.set(false);
      },
    });
  }

  resumeGame(gameId: string, gameData?: any): void {
    if (this.isLoading()) return;
    this.isLoading.set(true);

    const id = this.playerId.playerId();
    let role: 'host' | 'guest' | null = null;
    if (gameData) {
      if (gameData.player1Id === id) role = 'host';
      else if (gameData.player2Id === id) role = 'guest';
    }

    this.network.getGame(gameId).subscribe({
      next: (state) => {
        if (role === 'host') {
          this.game.setGameMode('host');
        } else if (role === 'guest') {
          this.game.setGameMode('guest');
        } else {
          this.game.setGameMode('spectator');
        }
        this.game.setOnlineState(state);
        this.network.joinRoom(gameId);
        this.router.navigate(['/game', gameId]);
      },
      error: (err) => {
        console.error('Resume game failed', err);
        this.isLoading.set(false);
      },
    });
  }

  forfeitCurrentGame(gameId: string): void {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.network.forfeitGame(gameId).subscribe({
      next: () => {
        this.activeGame.set(null);
        this.isLoading.set(false);
        this.refreshGames();
      },
      error: (err) => {
        console.error('Forfeit game failed', err);
        this.isLoading.set(false);
      },
    });
  }

  joinGame(gameId: string): void {
    if (this.isLoading()) return;
    const name = this.playerName().trim() || generateAnimalName();
    this.isLoading.set(true);
    this.network.joinGame(gameId, name).subscribe({
      next: (state) => {
        this.game.setGameMode('guest');
        this.game.setOnlineState(state);
        this.network.joinRoom(gameId);
        this.router.navigate(['/game', gameId]);
      },
      error: (err) => {
        console.error('Join game failed', err);
        this.isLoading.set(false);
      },
    });
  }

  spectateGame(gameId: string): void {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.network.getGame(gameId).subscribe({
      next: (state) => {
        this.game.setGameMode('spectator');
        this.game.setOnlineState(state);
        this.network.joinRoom(gameId);
        this.router.navigate(['/game', gameId]);
      },
      error: (err) => {
        console.error('Spectate game failed', err);
        this.isLoading.set(false);
      },
    });
  }

  refreshGames(): void {
    if (this.isLoading()) return;
    this.network.getGames('waiting').subscribe({
      next: (games) => this.waitingGames.set(games),
      error: (err) => console.error('Failed to load waiting games', err),
    });
    this.network.getGames('ongoing').subscribe({
      next: (games) => this.ongoingGames.set(games),
      error: (err) => console.error('Failed to load ongoing games', err),
    });
    this.loadActiveGame();
  }
}
