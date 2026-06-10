import { Component, effect, inject, signal } from '@angular/core';
import { SlideLayout } from '../../shared/slide-layout/slide-layout';
import { CodeBlock } from '../../shared/code-block/code-block';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { BRAND_SVG } from '../../data/brand-svg.data';

@Component({
  selector: 'app-inline-svg-slide',
  standalone: true,
  imports: [SlideLayout, CodeBlock],
  template: `
    <app-slide-layout title="Inline SVG" subtitle="Embedding SVG directly in Angular templates" concept="Basics">
      <div class="flex-1 grid grid-cols-2 gap-8 min-h-0">
        <!-- Demo Panel -->
        <div class="flex flex-col gap-4">
          <div class="flex items-center justify-between">
            <h3 class="text-xl font-semibold text-[#E9EAEA]">Interactive Demo</h3>
            <div class="flex items-center gap-3">
              <label class="text-sm text-[#D3D4D5]">Size:</label>
              <input 
                type="range" 
                min="64" 
                max="320" 
                [value]="svgSize()"
                (input)="svgSize.set(+($any($event).target).value)"
                class="w-32"
              >
              <span class="text-sm text-[#FF8583] w-12">{{ svgSize() }}px</span>
            </div>
          </div>
          
          <div 
            class="flex-1 flex items-center justify-center rounded-xl border border-[#58595B] bg-[#221F1F] p-8 svg-interactive"
            [style.color]="'#FF8583'"
          >
            <div [innerHTML]="safeSvg()"></div>
          </div>
          
          <p class="text-sm text-[#757679]">
            <span class="text-[#FF8583]">Try it:</span> Hover over individual paths to see them highlight. Adjust the size slider above.
          </p>
        </div>

        <!-- Code Panel -->
        <div class="flex flex-col gap-4 min-h-0">
          <h3 class="text-xl font-semibold text-[#E9EAEA]">Template Code</h3>
          <div class="flex-1 min-h-0 overflow-auto">
            <app-code-block 
              [code]="codeExample" 
              language="html"
            ></app-code-block>
          </div>
          
          <div class="p-4 rounded-lg bg-[#4E2A24] border border-[#FF8583]/30">
            <h4 class="text-sm font-semibold text-[#FF8583] mb-2">Key Points</h4>
            <ul class="text-sm text-[#E9EAEA] space-y-1 list-disc list-inside">
              <li>SVG is embedded directly in the template</li>
              <li><code class="text-[#FF8583]">viewBox</code> enables scaling</li>
              <li><code class="text-[#FF8583]">fill="currentColor"</code> inherits color</li>
              <li>Paths can be styled with CSS <code class="text-[#FF8583]">:hover</code></li>
            </ul>
          </div>
        </div>
      </div>
    </app-slide-layout>
  `
})
export class InlineSvgSlide {
  private sanitizer = inject(DomSanitizer);
  
  svgSize = signal(192);
  safeSvg = signal<SafeHtml>('');
  
  codeExample = `<!-- inline-svg.component.html -->
<div class="brand-logo">
  <svg 
    [attr.width]="svgSize()" 
    [attr.height]="svgSize() * 0.75"
    viewBox="0 0 64 48" 
    fill="none"
  >
    <path 
      d="M8.03 33.97V31.31H0.1v11.95h7.94v-2.66H2.8v-1.98h3.82v-2.67H2.8v-1.98h5.23z"
      fill="currentColor" 
    />
    <!-- Additional paths... -->
    <path 
      d="M10.56 10.99H0.1v16.2l10.47.02 18.34-12.64 17.85 12.64h17.23L28.91 2.36 10.56 15v-4z"
      fill="currentColor" 
    />
  </svg>
</div>`;

  constructor() {
    effect(() => {
      const size = this.svgSize();
      const width = size;
      const height = Math.round(size * 0.75);
      const svgHtml = BRAND_SVG
        .replace('width="64"', `width="${width}"`)
        .replace('height="48"', `height="${height}"`);
      this.safeSvg.set(this.sanitizer.bypassSecurityTrustHtml(svgHtml));
    });
  }
}
