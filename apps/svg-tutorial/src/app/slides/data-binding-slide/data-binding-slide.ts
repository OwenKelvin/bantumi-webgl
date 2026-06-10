import { Component, effect, inject, signal } from '@angular/core';
import { SlideLayout } from '../../shared/slide-layout/slide-layout';
import { CodeBlock } from '../../shared/code-block/code-block';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { BRAND_SVG } from '../../data/brand-svg.data';

@Component({
  selector: 'app-data-binding-slide',
  standalone: true,
  imports: [SlideLayout, CodeBlock],
  template: `
    <app-slide-layout title="Data Binding" subtitle="Dynamic attributes, styles, and classes on SVG elements" concept="Reactivity">
      <div class="flex-1 grid grid-cols-2 gap-8 min-h-0">
        <!-- Demo Panel -->
        <div class="flex flex-col gap-4">
          <h3 class="text-xl font-semibold text-[#E9EAEA]">Interactive Demo</h3>
          
          <!-- Controls -->
          <div class="grid grid-cols-2 gap-4 p-4 rounded-xl bg-[#3A3B3C] border border-[#58595B]">
            <div class="flex flex-col gap-2">
              <label class="text-sm text-[#D3D4D5]">Fill Color</label>
              <input 
                type="color" 
                [value]="fillColor()"
                (input)="fillColor.set(($any($event).target).value)"
              >
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-sm text-[#D3D4D5]">Stroke Color</label>
              <input 
                type="color" 
                [value]="strokeColor()"
                (input)="strokeColor.set(($any($event).target).value)"
              >
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-sm text-[#D3D4D5]">Opacity</label>
              <input 
                type="range" 
                min="0.1" 
                max="1" 
                step="0.1"
                [value]="opacity()"
                (input)="opacity.set(+($any($event).target).value)"
              >
              <span class="text-xs text-[#FF8583]">{{ opacity() }}</span>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-sm text-[#D3D4D5]">Stroke Width</label>
              <input 
                type="range" 
                min="0" 
                max="3" 
                step="0.5"
                [value]="strokeWidth()"
                (input)="strokeWidth.set(+($any($event).target).value)"
              >
              <span class="text-xs text-[#FF8583]">{{ strokeWidth() }}px</span>
            </div>
          </div>
          
          <div 
            class="flex-1 flex items-center justify-center rounded-xl border border-[#58595B] bg-[#221F1F] p-8"
          >
            <div [innerHTML]="safeSvg()"></div>
          </div>
          
          <div class="flex gap-2">
            <button 
              (click)="randomize()"
              class="px-4 py-2 rounded-lg bg-[#FF8583] text-[#221F1F] font-medium hover:bg-[#C87F7F] transition-colors duration-200"
            >
              Randomize Colors
            </button>
            <button 
              (click)="reset()"
              class="px-4 py-2 rounded-lg bg-[#3A3B3C] border border-[#58595B] text-[#E9EAEA] hover:bg-[#58595B] transition-colors duration-200"
            >
              Reset
            </button>
          </div>
        </div>

        <!-- Code Panel -->
        <div class="flex flex-col gap-4 min-h-0">
          <h3 class="text-xl font-semibold text-[#E9EAEA]">Live Code</h3>
          <div class="flex-1 min-h-0 overflow-auto">
            <app-code-block 
              [code]="generatedCode()" 
              language="html"
            ></app-code-block>
          </div>
          
          <div class="p-4 rounded-lg bg-[#4E2A24] border border-[#FF8583]/30">
            <h4 class="text-sm font-semibold text-[#FF8583] mb-2">Binding Techniques</h4>
            <ul class="text-sm text-[#E9EAEA] space-y-1 list-disc list-inside">
              <li><code class="text-[#FF8583]">[attr.fill]</code> — Attribute binding</li>
              <li><code class="text-[#FF8583]">[style.stroke]</code> — Style binding</li>
              <li><code class="text-[#FF8583]">[style.opacity]</code> — Dynamic opacity</li>
              <li><code class="text-[#FF8583]">[class.active]</code> — Class binding</li>
            </ul>
          </div>
        </div>
      </div>
    </app-slide-layout>
  `
})
export class DataBindingSlide {
  private sanitizer = inject(DomSanitizer);
  
  fillColor = signal('#FF8583');
  strokeColor = signal('#FFFFFF');
  opacity = signal(1);
  strokeWidth = signal(0);
  safeSvg = signal<SafeHtml>('');
  generatedCode = signal('');

  constructor() {
    effect(() => {
      const svgHtml = this.generateSvg();
      this.safeSvg.set(this.sanitizer.bypassSecurityTrustHtml(svgHtml));
      this.generatedCode.set(this.generateCode());
    });
  }

  private generateSvg(): string {
    const fill = this.fillColor();
    const stroke = this.strokeColor();
    const opacity = this.opacity();
    const strokeWidth = this.strokeWidth();
    
    return BRAND_SVG
      .replace(/fill="currentColor"/g, `fill="${fill}"`)
      .replace(/style="fill: var\(--tw-color-brand, currentColor\);"/g, `fill="${fill}"`)
      .replace('</svg>', `<style>
        svg path {
          stroke: ${stroke};
          stroke-width: ${strokeWidth}px;
          opacity: ${opacity};
          transition: all 300ms ease;
        }
      </style>
    </svg>`);
  }

  private generateCode(): string {
    return `<svg viewBox="0 0 64 48" fill="none">
  <path 
    d="M8.03..."
    [attr.fill]="'${this.fillColor()}'"
    [style.stroke]="'${this.strokeColor()}'"
    [style.stroke-width.px]="${this.strokeWidth()}"
    [style.opacity]="${this.opacity()}"
  />
  <!-- All paths inherit these bindings -->
  <path 
    d="M10.56..."
    fill="${this.fillColor()}"
    style="stroke: ${this.strokeColor()}; 
           stroke-width: ${this.strokeWidth()}px; 
           opacity: ${this.opacity()};"
  />
</svg>`;
  }

  randomize(): void {
    const randomColor = () => '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');
    this.fillColor.set(randomColor());
    this.strokeColor.set(randomColor());
    this.opacity.set(Math.round(Math.random() * 9 + 1) / 10);
    this.strokeWidth.set(Math.round(Math.random() * 6) / 2);
  }

  reset(): void {
    this.fillColor.set('#FF8583');
    this.strokeColor.set('#FFFFFF');
    this.opacity.set(1);
    this.strokeWidth.set(0);
  }
}
