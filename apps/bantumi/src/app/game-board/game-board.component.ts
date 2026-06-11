import { Component, ElementRef, ViewChild, inject, signal, effect, AfterViewInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BantumiGameService, Player } from '../core/bantumi-game.service';
import { GameNetworkService } from '../core/game-network.service';
import { WebGLRendererService } from '../core/webgl-renderer.service';

@Component({
  selector: 'app-game-board',
  standalone: true,
  template: `
    <div class="relative w-full h-full flex flex-col items-center justify-center select-none">

      <!-- Setup Overlay (local only) -->
      @if (!game.gameStarted() && isLocal()) {
        <div class="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#1A120B]/95 backdrop-blur-sm">
          <div class="flex flex-col items-center gap-8 p-10 rounded-2xl bg-[#2C1810] border border-[#5C3A1E] shadow-2xl max-w-md w-full mx-4">
            <h1 class="text-3xl font-bold text-[#F5E6D3]">Bantumi</h1>
            <p class="text-sm text-[#A67B5B] text-center">Enter player names to begin</p>

            <div class="flex flex-col gap-4 w-full">
              <div class="flex flex-col gap-2">
                <label class="text-sm text-[#FFE44D] font-medium uppercase tracking-wider">Player 1</label>
                <input
                  type="text"
                  [value]="game.playerNames()[1]"
                  (input)="game.setPlayerName(1, ($any($event).target).value)"
                  placeholder="Enter name"
                  class="w-full px-4 py-3 rounded-lg bg-[#1A120B] border border-[#5C3A1E] text-[#F5E6D3] placeholder-[#58595B] focus:border-[#A67B5B] focus:outline-none transition-colors"
                />
              </div>

              <div class="flex flex-col gap-2">
                <label class="text-sm text-[#E8E8E8] font-medium uppercase tracking-wider">Player 2</label>
                <input
                  type="text"
                  [value]="game.playerNames()[2]"
                  (input)="game.setPlayerName(2, ($any($event).target).value)"
                  placeholder="Enter name"
                  class="w-full px-4 py-3 rounded-lg bg-[#1A120B] border border-[#5C3A1E] text-[#F5E6D3] placeholder-[#58595B] focus:border-[#A67B5B] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <button
              (click)="game.startGame()"
              class="w-full px-6 py-3 rounded-full bg-[#FFD700] text-[#1A120B] font-bold text-base
                     hover:bg-[#FFE44D] transition-all duration-200 shadow-lg shadow-[#FFD700]/20"
            >
              Start Game
            </button>
          </div>
        </div>
      }

      <!-- Waiting for Opponent Overlay -->
      @if (isOnline() && !game.playerNames()[2]) {
        <div class="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#1A120B]/95 backdrop-blur-sm">
          <div class="flex flex-col items-center gap-6 p-10 rounded-2xl bg-[#2C1810] border border-[#5C3A1E] shadow-2xl max-w-md w-full mx-4">
            <div class="w-16 h-16 rounded-full border-4 border-[#5C3A1E] border-t-[#FFD700] animate-spin"></div>
            <h2 class="text-2xl font-bold text-[#F5E6D3]">Waiting for Opponent</h2>
            <p class="text-sm text-[#A67B5B] text-center">
              Share this game with a friend so they can join and play.
            </p>
            <button
              (click)="router.navigate(['/'])"
              class="px-6 py-2.5 rounded-full bg-[#6B4226] text-[#F5E6D3] font-medium text-sm hover:bg-[#8B5E3C] transition-all duration-200"
            >
              Back to Lobby
            </button>
          </div>
        </div>
      }

      <!-- Header / Scores -->
      <div class="absolute top-4 left-0 right-0 flex justify-between items-center px-8 z-10">
        <div class="flex flex-col items-start"
             [class.opacity-60]="game.currentPlayer() !== 2"
             [class.opacity-100]="game.currentPlayer() === 2">
          <span class="text-sm text-[#E8E8E8] font-medium uppercase tracking-wider">{{ game.playerNames()[2] || 'Waiting for opponent' }}</span>
          <span class="text-3xl font-bold text-[#E8E8E8]">{{ game.scores()[2] }}</span>
        </div>

        <div class="flex flex-col items-center">
          <span class="text-xs text-[#C4956A] uppercase tracking-widest mb-1">Bantumi</span>
          <div class="px-4 py-1.5 rounded-full bg-[#3A2518] border border-[#8B5E3C]">
            <span class="text-sm font-medium"
                  [class.text-[#FFD700]]="game.currentPlayer() === 1"
                  [class.text-[#C0C0C0]]="game.currentPlayer() === 2">
              {{ game.message() }}
            </span>
          </div>
          @if (isOnline()) {
            <div class="flex items-center gap-1.5 mt-1">
              <span class="w-1.5 h-1.5 rounded-full"
                    [class.bg-green-500]="network.connected()"
                    [class.bg-red-500]="!network.connected()"></span>
              <span class="text-[10px] text-[#A67B5B]">{{ network.connected() ? 'Online' : 'Offline' }}</span>
            </div>
          }
        </div>

        <div class="flex flex-col items-end"
             [class.opacity-60]="game.currentPlayer() !== 1"
             [class.opacity-100]="game.currentPlayer() === 1">
          <span class="text-sm text-[#FFE44D] font-medium uppercase tracking-wider">{{ game.playerNames()[1] || 'Player 1' }}</span>
          <span class="text-3xl font-bold text-[#FFE44D]">{{ game.scores()[1] }}</span>
        </div>
      </div>

      <!-- Canvas -->
      <canvas
        #canvas
        class="w-full h-full cursor-pointer"
        [class.cursor-not-allowed]="isSpectator()"
        (click)="onClick($event)"
        (mousemove)="onMouseMove($event)"
        (mouseleave)="onMouseLeave()"
      ></canvas>

      <!-- Notification Popup -->
      @if (showNotification()) {
        <div class="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
          <div class="glitter-text text-5xl font-bold tracking-wider pop-in"
               [class.text-[#FFD700]]="notificationType() === 'extra'"
               [class.text-[#FF8583]]="notificationType() === 'capture'"
               [class.text-[#FFE44D]]="notificationType() === 'win'"
               [class.text-[#E8E8E8]]="notificationType() === 'draw'">
            {{ notificationText() }}
          </div>
        </div>
      }

      <!-- Controls -->
      <div class="absolute bottom-6 flex items-center gap-4 z-10">
        @if (isLocal()) {
          <button
            (click)="game.resetGame(); game.startGame()"
            class="px-6 py-2.5 rounded-full bg-[#6B4226] text-[#F5E6D3] font-medium text-sm
                   hover:bg-[#8B5E3C] transition-all duration-200 shadow-lg border border-[#A67B5B]/60"
          >
            New Game
          </button>

          @if (game.isGameOver()) {
            <button
              (click)="game.resetGame(); game.startGame()"
              class="px-6 py-2.5 rounded-full bg-[#FFE44D] text-[#1A120B] font-bold text-sm
                     hover:bg-[#FFF066] transition-all duration-200 shadow-lg shadow-[#FFE44D]/30 animate-pulse"
            >
              Play Again
            </button>
          }
        } @else {
          @if (game.isGameOver()) {
            <button
              (click)="router.navigate(['/'])"
              class="px-6 py-2.5 rounded-full bg-[#FFE44D] text-[#1A120B] font-bold text-sm
                     hover:bg-[#FFF066] transition-all duration-200 shadow-lg shadow-[#FFE44D]/30 animate-pulse"
            >
              Play Again
            </button>
          }

          @if (!game.isGameOver() && !isSpectator()) {
            <button
              (click)="forfeitCurrentGame()"
              class="px-6 py-2.5 rounded-full bg-[#FF8583] text-[#1A120B] font-medium text-sm
                     hover:bg-[#FFB3B1] transition-all duration-200 shadow-lg"
            >
              Forfeit
            </button>
          }

          <button
            (click)="router.navigate(['/'])"
            class="px-6 py-2.5 rounded-full bg-[#6B4226] text-[#F5E6D3] font-medium text-sm
                   hover:bg-[#8B5E3C] transition-all duration-200 shadow-lg border border-[#A67B5B]/60"
          >
            Back to Lobby
          </button>
        }

        <button
          (click)="showHelp.set(true)"
          class="w-10 h-10 rounded-full flex items-center justify-center bg-[#3A2518] text-[#A67B5B] font-bold text-sm
                 hover:bg-[#5C3A1E] hover:text-[#F5E6D3] transition-all duration-200 shadow-lg border border-[#5C3A1E]"
          title="How to play"
          aria-label="How to play"
        >
          ?
        </button>
      </div>

      <!-- Help Overlay -->
      @if (showHelp()) {
        <div
          class="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#1A120B]/95 backdrop-blur-sm"
          (click)="showHelp.set(false)"
        >
          <div
            class="flex flex-col gap-6 p-8 rounded-2xl bg-[#2C1810] border border-[#5C3A1E] shadow-2xl max-w-lg w-full mx-4 max-h-[85vh] overflow-auto"
            (click)="$event.stopPropagation()"
          >
            <div class="flex items-center justify-between">
              <h2 class="text-2xl font-bold text-[#F5E6D3]">How to Play Bantumi</h2>
              <button
                (click)="showHelp.set(false)"
                class="w-8 h-8 rounded-full flex items-center justify-center text-[#A67B5B] hover:text-[#F5E6D3] hover:bg-[#5C3A1E] transition-all"
                aria-label="Close help"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>
            </div>

            <div class="space-y-5">
              <!-- Objective -->
              <div class="p-4 rounded-xl bg-[#1A120B] border border-[#5C3A1E]/60">
                <h3 class="text-sm font-semibold text-[#FFE44D] uppercase tracking-wider mb-2">Objective</h3>
                <p class="text-sm text-[#D3D4D5] leading-relaxed">
                  Collect more seeds than your opponent in your store. The player with the most seeds when the game ends wins.
                </p>
              </div>

              <!-- Board -->
              <div class="p-4 rounded-xl bg-[#1A120B] border border-[#5C3A1E]/60">
                <h3 class="text-sm font-semibold text-[#FFE44D] uppercase tracking-wider mb-2">The Board</h3>
                <ul class="text-sm text-[#D3D4D5] space-y-1.5 leading-relaxed">
                  <li class="flex items-start gap-2">
                    <span class="w-2 h-2 rounded-full bg-[#FFD700] mt-1.5 shrink-0"></span>
                    <span><strong class="text-[#FFE44D]">Player 1 (bottom)</strong> — 6 regular pits + store on the right</span>
                  </li>
                  <li class="flex items-start gap-2">
                    <span class="w-2 h-2 rounded-full bg-[#E8E8E8] mt-1.5 shrink-0"></span>
                    <span><strong class="text-[#E8E8E8]">Player 2 (top)</strong> — 6 regular pits + store on the left</span>
                  </li>
                </ul>
              </div>

              <!-- How to Play -->
              <div class="p-4 rounded-xl bg-[#1A120B] border border-[#5C3A1E]/60">
                <h3 class="text-sm font-semibold text-[#FFE44D] uppercase tracking-wider mb-2">How to Play</h3>
                <p class="text-sm text-[#D3D4D5] leading-relaxed">
                  Click one of <strong class="text-[#F5E6D3]">your</strong> pits to pick up all seeds. They are sown one-by-one counter-clockwise into the next pits. The opponent's store is always skipped.
                </p>
              </div>

              <!-- Scoring Methods -->
              <div class="p-4 rounded-xl bg-[#1A120B] border border-[#5C3A1E]/60">
                <h3 class="text-sm font-semibold text-[#FFE44D] uppercase tracking-wider mb-3">Scoring Methods</h3>
                <div class="space-y-3">
                  <div class="flex items-start gap-3">
                    <div class="w-8 h-8 rounded-full bg-[#FFD700]/20 flex items-center justify-center shrink-0">
                      <svg class="w-4 h-4 text-[#FFD700]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
                      </svg>
                    </div>
                    <div>
                      <p class="text-sm font-semibold text-[#F5E6D3]">Extra Turn</p>
                      <p class="text-sm text-[#D3D4D5] leading-relaxed">If your last seed lands in <strong class="text-[#FFE44D]">your own store</strong>, you get another turn immediately.</p>
                    </div>
                  </div>
                  <div class="flex items-start gap-3">
                    <div class="w-8 h-8 rounded-full bg-[#FF8583]/20 flex items-center justify-center shrink-0">
                      <svg class="w-4 h-4 text-[#FF8583]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
                      </svg>
                    </div>
                    <div>
                      <p class="text-sm font-semibold text-[#F5E6D3]">Capture</p>
                      <p class="text-sm text-[#D3D4D5] leading-relaxed">If your last seed lands in an <strong class="text-[#FFE44D]">empty pit on your side</strong>, you capture that seed plus all seeds in the opposite pit. Both go to your store.</p>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Game Over -->
              <div class="p-4 rounded-xl bg-[#1A120B] border border-[#5C3A1E]/60">
                <h3 class="text-sm font-semibold text-[#FFE44D] uppercase tracking-wider mb-2">Game Over</h3>
                <p class="text-sm text-[#D3D4D5] leading-relaxed">
                  When one player has no seeds left in any regular pit, the game ends. The other player collects all remaining seeds on their side into their store. The player with the most seeds wins.
                </p>
              </div>
            </div>

            <button
              (click)="showHelp.set(false)"
              class="w-full px-6 py-3 rounded-full bg-[#6B4226] text-[#F5E6D3] font-medium text-sm
                     hover:bg-[#8B5E3C] transition-all duration-200 shadow-lg border border-[#A67B5B]/60"
            >
              Got it — Let's Play!
            </button>
          </div>
        </div>
      }

      <!-- Turn indicator -->
      <div class="absolute left-4 top-1/2 -translate-y-1/2 flex flex-col items-center gap-2">
        <div class="w-1 h-16 rounded-full transition-all duration-500"
             [class.bg-[#FFD700]]="game.currentPlayer() === 1"
             [class.bg-[#C0C0C0]]="game.currentPlayer() === 2"
             [class.shadow-[0_0_12px_rgba(255,228,77,0.6)]]="game.currentPlayer() === 1"
             [class.shadow-[0_0_12px_rgba(232,232,232,0.6)]]="game.currentPlayer() === 2"
             [class.opacity-40]="game.isGameOver()"
        ></div>
      </div>
    </div>
  `
})
export class GameBoardComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  game = inject(BantumiGameService);
  renderer = inject(WebGLRendererService);
  network = inject(GameNetworkService);
  route = inject(ActivatedRoute);
  router = inject(Router);

  showHelp = signal(false);
  showNotification = signal(false);
  notificationText = signal('');
  notificationType = signal<'extra' | 'capture' | 'win' | 'draw'>('extra');

  private animFrameId = 0;
  private hoveredPit = signal(-1);
  private notificationTimer: ReturnType<typeof setTimeout> | null = null;
  private notifiedGameOver = false;

  constructor() {
    effect(() => {
      const preMovePits = this.game.previousPitsForAnimation();
      const state = this.game.state();
      if (
        preMovePits &&
        state.lastMove &&
        this.isOnline()
      ) {
        const from = state.lastMove.from;
        const player: Player = [0, 1, 2, 3, 4, 5].includes(from) ? 1 : 2;
        const { steps, captures } = this.game.computeSowSteps(preMovePits, player, from);

        const onComplete = () => {
          this.game.setAnimating(false);
          if (this.game.isGameOver()) {
            const msg = this.game.message();
            const type = msg.includes('draw') ? 'draw' : 'win';
            this.triggerNotification(msg, type, 3000);
          } else if (captures.length > 0) {
            this.triggerNotification('Captured!', 'capture');
          }
        };

        this.renderer.startSowAnimation(preMovePits, steps, captures, onComplete);
        this.game.previousPitsForAnimation.set(null);
      }
    });

    effect(() => {
      const isOver = this.game.isGameOver();
      const animating = this.game.animating();
      const mode = this.game.gameMode();
      if (
        isOver &&
        !animating &&
        !this.notifiedGameOver &&
        (mode === 'host' || mode === 'guest' || mode === 'spectator')
      ) {
        this.notifiedGameOver = true;
        const msg = this.game.message();
        if (msg.includes('forfeit')) {
          this.triggerNotification(msg, 'capture', 3000);
        } else {
          const type = msg.includes('draw') ? 'draw' : 'win';
          this.triggerNotification(msg, type, 3000);
        }
      }
      if (!isOver) {
        this.notifiedGameOver = false;
      }
    });
  }

  isLocal(): boolean {
    return this.game.gameMode() === 'local';
  }

  isOnline(): boolean {
    const mode = this.game.gameMode();
    return mode === 'host' || mode === 'guest' || mode === 'spectator';
  }

  isSpectator(): boolean {
    return this.game.gameMode() === 'spectator';
  }

  /** Returns the pit indices this user is allowed to click in online mode */
  private getMyPits(): number[] {
    const mode = this.game.gameMode();
    if (mode === 'host') return [0, 1, 2, 3, 4, 5];
    if (mode === 'guest') return [7, 8, 9, 10, 11, 12];
    return [];
  }

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    const success = this.renderer.init(canvas);
    if (!success) {
      console.error('WebGL initialization failed');
      return;
    }

    // Handle resize
    const resizeObserver = new ResizeObserver(() => {
      this.renderer.resize(canvas);
    });
    resizeObserver.observe(canvas);

    // Start render loop
    this.renderLoop();

    // Route handling for online games (refreshes / direct links)
    this.route.params.subscribe((params) => {
      const gameId = params['id'];
      if (gameId && !this.game.gameMode()) {
        // Direct navigation without lobby setup: default to spectator
        this.network.connect();
        this.network.getGame(gameId).subscribe({
          next: (state) => {
            this.game.setGameMode('spectator');
            this.game.setOnlineState(state);
            this.network.joinRoom(gameId);
          },
          error: (err) => console.error('Failed to load game', err),
        });
      } else if (gameId && this.game.gameMode()) {
        // Already configured by lobby, just ensure socket room
        this.network.connect();
        this.network.joinRoom(gameId);
      }
    });

    this.ngOnDestroy = () => {
      cancelAnimationFrame(this.animFrameId);
      resizeObserver.disconnect();
    };
  }

  ngOnDestroy(): void {
    // Implemented dynamically in ngAfterViewInit
  }

  private renderLoop(): void {
    this.renderer.setHoveredPit(this.hoveredPit());
    this.renderer.render();
    this.animFrameId = requestAnimationFrame(() => this.renderLoop());
  }

  onClick(event: MouseEvent): void {
    if (this.isSpectator()) return;

    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const pitIndex = this.renderer.screenToPit(x, y);
    if (pitIndex < 0) return;

    if (this.isOnline()) {
      // Online mode: only allow clicking your own pits, and only on your turn
      const myPits = this.getMyPits();
      if (!myPits.includes(pitIndex)) return;
      if (!this.game.canPlay(pitIndex)) return;
      this.game.setAnimating(true);
      this.network.sendMove(this.game.gameId()!, this.game.currentPlayer(), pitIndex);
      return;
    }

    // Local mode: sow directly
    const preMovePits = [...this.game.state().pits];
    const result = this.game.sow(pitIndex);
    if (result) {
      this.game.setAnimating(true);

      const onAnimComplete = () => {
        if (this.game.isGameOver()) {
          const msg = this.game.message();
          const type = msg.includes('draw') ? 'draw' : 'win';
          this.triggerNotification(msg, type, 3000);
        } else if (result.captures.length > 0) {
          this.triggerNotification('Captured!', 'capture');
        } else if (result.extraTurn) {
          this.triggerNotification('Extra Turn!', 'extra');
        }
      };

      this.renderer.startSowAnimation(preMovePits, result.steps, result.captures, onAnimComplete);
    }
  }

  private triggerNotification(
    text: string,
    type: 'extra' | 'capture' | 'win' | 'draw',
    duration = 1000
  ): void {
    if (this.notificationTimer) {
      clearTimeout(this.notificationTimer);
    }
    this.notificationText.set(text);
    this.notificationType.set(type);
    this.showNotification.set(true);
    this.notificationTimer = setTimeout(() => {
      this.showNotification.set(false);
      this.notificationTimer = null;
    }, duration);
  }

  onMouseMove(event: MouseEvent): void {
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const pitIndex = this.renderer.screenToPit(x, y);
    // In online mode, only highlight your own pits
    if (this.isOnline() && pitIndex >= 0) {
      const myPits = this.getMyPits();
      if (!myPits.includes(pitIndex)) {
        this.hoveredPit.set(-1);
        return;
      }
    }
    if (pitIndex !== this.hoveredPit()) {
      this.hoveredPit.set(pitIndex);
    }
  }

  onMouseLeave(): void {
    this.hoveredPit.set(-1);
  }

  forfeitCurrentGame(): void {
    const gameId = this.game.gameId();
    if (!gameId) return;
    this.network.forfeitGame(gameId).subscribe({
      next: () => {
        this.router.navigate(['/']);
      },
      error: (err) => console.error('Forfeit failed', err),
    });
  }
}
