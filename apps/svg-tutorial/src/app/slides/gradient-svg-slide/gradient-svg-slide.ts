import { Component, effect, inject, signal } from '@angular/core';
import { SlideLayout } from '../../shared/slide-layout/slide-layout';
import { CodeBlock } from '../../shared/code-block/code-block';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { BRAND_SVG } from '../../data/brand-svg.data';

interface GradientStop {
  offset: number;
  color: string;
  id: number;
}

@Component({
  selector: 'app-gradient-svg-slide',
  standalone: true,
  imports: [SlideLayout, CodeBlock],
  template: `
    <app-slide-layout title="Gradient SVG" subtitle="Transforming flat SVGs into vibrant gradients" concept="Advanced">
      <div class="flex-1 grid grid-cols-2 gap-8 min-h-0">
        <!-- Demo Panel -->
        <div class="flex flex-col gap-4">
          <h3 class="text-xl font-semibold text-[#E9EAEA]">Interactive Demo</h3>
          
          <!-- Controls -->
          <div class="flex flex-col gap-4 p-4 rounded-xl bg-[#3A3B3C] border border-[#58595B]">
            <!-- Toggle -->
            <div class="flex items-center gap-3">
              <span class="text-sm text-[#D3D4D5]">Flat Color</span>
              <button 
                (click)="toggleGradient()"
                class="relative w-14 h-7 rounded-full transition-colors duration-300"
                [class.bg-[#FF8583]]="isGradient()"
                [class.bg-[#58595B]]="!isGradient()"
              >
                <div 
                  class="absolute top-0.5 w-6 h-6 rounded-full bg-white transition-transform duration-300"
                  [class.translate-x-7]="isGradient()"
                  [class.translate-x-0.5]="!isGradient()"
                ></div>
              </button>
              <span class="text-sm text-[#D3D4D5]">Gradient</span>
            </div>
            
            @if (isGradient()) {
              <!-- Gradient Angle -->
              <div class="flex flex-col gap-2">
                <label class="text-sm text-[#D3D4D5]">Angle: {{ gradientAngle() }}deg</label>
                <input 
                  type="range" 
                  min="0" 
                  max="360" 
                  [value]="gradientAngle()"
                  (input)="gradientAngle.set(+($any($event).target).value)"
                >
              </div>
              
              <!-- Color Stops -->
              <div class="flex flex-col gap-3">
                <label class="text-sm text-[#D3D4D5]">Color Stops</label>
                @for (stop of stops(); track stop.id) {
                  <div class="flex items-center gap-3">
                    <input 
                      type="color" 
                      [value]="stop.color"
                      (input)="updateStop(stop.id, 'color', ($any($event).target).value)"
                    >
                    <input 
                      type="range" 
                      min="0" 
                      max="100" 
                      [value]="stop.offset"
                      (input)="updateStop(stop.id, 'offset', +($any($event).target).value)"
                      class="flex-1"
                    >
                    <span class="text-xs text-[#D3D4D5] w-10">{{ stop.offset }}%</span>
                    
                    @if (stops().length > 2) {
                      <button 
                        (click)="removeStop(stop.id)"
                        class="text-[#FF5537] hover:text-[#FF5537]/80 text-sm px-2"
                      >
                        X
                      </button>
                    }
                  </div>
                }
                
                @if (stops().length < 5) {
                  <button 
                    (click)="addStop()"
                    class="text-sm text-[#FF8583] hover:text-[#C87F7F] text-left"
                  >
                    + Add Color Stop
                  </button>
                }
              </div>
            }
          </div>
          
          <div 
            class="flex-1 flex items-center justify-center rounded-xl border border-[#58595B] bg-[#221F1F] p-8"
          >
            <div [innerHTML]="safeSvg()"></div>
          </div>
        </div>

        <!-- Code Panel -->
        <div class="flex flex-col gap-4 min-h-0">
          <h3 class="text-xl font-semibold text-[#E9EAEA]">Code Diff</h3>
          
          <div class="flex gap-2 text-sm">
            <button 
              (click)="showOriginal.set(true)"
              class="px-3 py-1 rounded transition-colors duration-200"
              [class.bg-[#58595B]]="showOriginal()"
              [class.bg-[#3A3B3C]]="!showOriginal()"
              [class.text-[#E9EAEA]]="showOriginal()"
              [class.text-[#757679]]="!showOriginal()"
            >
              Original
            </button>
            <button 
              (click)="showOriginal.set(false)"
              class="px-3 py-1 rounded transition-colors duration-200"
              [class.bg-[#58595B]]="!showOriginal()"
              [class.bg-[#3A3B3C]]="showOriginal()"
              [class.text-[#E9EAEA]]="!showOriginal()"
              [class.text-[#757679]]="showOriginal()"
            >
              With Gradient
            </button>
          </div>
          
          <div class="flex-1 min-h-0 overflow-auto">
            @if (showOriginal()) {
              <app-code-block 
                [code]="originalCode" 
                language="html"
              ></app-code-block>
            } @else {
              <app-code-block 
                [code]="gradientCode()" 
                language="html"
              ></app-code-block>
            }
          </div>
          
          <div class="p-4 rounded-lg bg-[#4E2A24] border border-[#FF8583]/30">
            <h4 class="text-sm font-semibold text-[#FF8583] mb-2">Gradient Concepts</h4>
            <ul class="text-sm text-[#E9EAEA] space-y-1 list-disc list-inside">
              <li><code class="text-[#FF8583]">&lt;defs&gt;</code> defines reusable elements</li>
              <li><code class="text-[#FF8583]">&lt;linearGradient&gt;</code> for color transitions</li>
              <li><code class="text-[#FF8583]">&lt;stop&gt;</code> elements define color points</li>
              <li><code class="text-[#FF8583]">fill="url(#id)"</code> references the gradient</li>
            </ul>
          </div>
        </div>
      </div>
    </app-slide-layout>
  `
})
export class GradientSvgSlide {
  private sanitizer = inject(DomSanitizer);
  
  isGradient = signal(false);
  gradientAngle = signal(90);
  stops = signal<GradientStop[]>([
    { id: 1, offset: 0, color: '#FF8583' },
    { id: 2, offset: 100, color: '#621919' },
  ]);
  showOriginal = signal(false);
  safeSvg = signal<SafeHtml>('');
  gradientCode = signal('');

  originalCode = BRAND_SVG;

  constructor() {
    effect(() => {
      const svg = this.generateSvg();
      this.safeSvg.set(this.sanitizer.bypassSecurityTrustHtml(svg));
      this.gradientCode.set(svg);
    });
  }

  private generateSvg(): string {
    if (!this.isGradient()) {
      return BRAND_SVG;
    }

    const angle = this.gradientAngle();
    const stops = this.stops();
    
    // Calculate gradient vector based on angle
    const rad = (angle - 90) * (Math.PI / 180);
    const x1 = 50 + 50 * Math.cos(rad);
    const y1 = 50 + 50 * Math.sin(rad);
    const x2 = 50 - 50 * Math.cos(rad);
    const y2 = 50 - 50 * Math.sin(rad);
    
    const stopsHtml = stops
      .sort((a, b) => a.offset - b.offset)
      .map(s => `      <stop offset="${s.offset}%" stop-color="${s.color}" />`)
      .join('\n');

    const defs = `
  <defs>
    <linearGradient id="brandGradient" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">
${stopsHtml}
    </linearGradient>
  </defs>`;

    return BRAND_SVG
      .replace('<svg', `<svg`)
      .replace('fill="currentColor"', 'fill="url(#brandGradient)"')
      .replace(/style="fill: var\(--tw-color-brand, currentColor\);"/g, 'fill="url(#brandGradient)"')
      .replace('>', `>${defs}`);
  }

  toggleGradient(): void {
    this.isGradient.update(v => !v);
  }

  addStop(): void {
    if (this.stops().length >= 5) return;
    const newId = Math.max(...this.stops().map(s => s.id), 0) + 1;
    const offset = Math.round(100 / (this.stops().length + 1));
    this.stops.update(stops => [
      ...stops,
      { id: newId, offset, color: '#FFFFFF' }
    ]);
  }

  removeStop(id: number): void {
    if (this.stops().length <= 2) return;
    this.stops.update(stops => stops.filter(s => s.id !== id));
  }

  updateStop(id: number, field: 'color' | 'offset', value: string | number): void {
    this.stops.update(stops => 
      stops.map(s => s.id === id ? { ...s, [field]: value } : s)
    );
  }
}
