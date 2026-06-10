import { Component, ElementRef, ViewChild, inject, signal, effect, AfterViewInit, OnDestroy } from '@angular/core';
import { BantumiGameService, Player } from '../core/bantumi-game.service';
import { WebGLRendererService } from '../core/webgl-renderer.service';

@Component({
  selector: 'app-game-board',
  standalone: true,
  template: `
    <div class="relative w-full h-full flex flex-col items-center justify-center select-none">

      <!-- Setup Overlay -->
      @if (!game.gameStarted()) {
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

      <!-- Header / Scores -->
      <div class="absolute top-4 left-0 right-0 flex justify-between items-center px-8 z-10">
        <div class="flex flex-col items-start"
             [class.opacity-60]="game.currentPlayer() !== 2"
             [class.opacity-100]="game.currentPlayer() === 2">
          <span class="text-sm text-[#E8E8E8] font-medium uppercase tracking-wider">{{ game.playerNames()[2] || 'Player 2' }}</span>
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
        (click)="onClick($event)"
        (mousemove)="onMouseMove($event)"
        (mouseleave)="onMouseLeave()"
      ></canvas>

      <!-- Controls -->
      <div class="absolute bottom-6 flex items-center gap-4 z-10">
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
      </div>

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

  private animFrameId = 0;
  private hoveredPit = signal(-1);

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

    // Clean up observer on destroy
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
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const pitIndex = this.renderer.screenToPit(x, y);
    if (pitIndex >= 0) {
      const preMovePits = [...this.game.state().pits];
      const result = this.game.sow(pitIndex);
      if (result) {
        this.game.setAnimating(true);
        this.renderer.startSowAnimation(preMovePits, result.steps, result.captures);
      }
    }
  }

  onMouseMove(event: MouseEvent): void {
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const pitIndex = this.renderer.screenToPit(x, y);
    if (pitIndex !== this.hoveredPit()) {
      this.hoveredPit.set(pitIndex);
    }
  }

  onMouseLeave(): void {
    this.hoveredPit.set(-1);
  }
}
