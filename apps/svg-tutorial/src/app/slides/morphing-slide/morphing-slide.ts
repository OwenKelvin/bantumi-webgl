import { Component, signal } from '@angular/core';
import { SlideLayout } from '../../shared/slide-layout/slide-layout';
import { CodeBlock } from '../../shared/code-block/code-block';

@Component({
  selector: 'app-morphing-slide',
  standalone: true,
  imports: [SlideLayout, CodeBlock],
  template: `
    <app-slide-layout title="SVG Morphing" subtitle="Smooth transitions between SVG states with CSS" concept="Intermediate">
      <div class="flex-1 grid grid-cols-2 gap-8 min-h-0">
        <!-- Demo Panel -->
        <div class="flex flex-col gap-4">
          <h3 class="text-xl font-semibold text-[#E9EAEA]">Interactive Demo</h3>

          <div class="flex-1 flex flex-col items-center justify-center rounded-xl border border-[#58595B] bg-[#221F1F] p-8 gap-4">
            <div (click)="isMorphed.set(!isMorphed())" class="cursor-pointer">
              <svg width="120" height="120" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"
                   [class.morphed]="isMorphed()"
                   class="morph-svg">
                <rect class="morph-rect" width="24" height="24" rx="5" fill="#A32A29"/>
                <path class="morph-check" fill-rule="evenodd" clip-rule="evenodd"
                      d="M20.4142 7.41421L9.20711 18.6213L4 13.4142L5.41421 12L9.20711 15.7929L19 6L20.4142 7.41421Z"
                      fill="white"/>
              </svg>
            </div>
            <p class="text-sm text-[#757679]">Click the icon to morph</p>
          </div>

          <p class="text-sm text-[#757679]">
            <span class="text-[#FF8583]">Technique:</span> CSS transitions on SVG presentation attributes
            (fill, stroke, opacity, transform) with class toggling.
          </p>
        </div>

        <!-- Code Panel -->
        <div class="flex flex-col gap-4 min-h-0">
          <h3 class="text-xl font-semibold text-[#E9EAEA]">Morphing Code</h3>
          <div class="flex-1 min-h-0 overflow-auto">
            <app-code-block
              [code]="morphCode"
              [language]="'css'"
            ></app-code-block>
          </div>

          <div class="p-4 rounded-lg bg-[#4E2A24] border border-[#FF8583]/30">
            <h4 class="text-sm font-semibold text-[#FF8583] mb-2">Morphing Techniques</h4>
            <ul class="text-sm text-[#E9EAEA] space-y-1 list-disc list-inside">
              <li><code class="text-[#FF8583]">CSS transitions</code> on fill, stroke, opacity</li>
              <li><code class="text-[#FF8583]">transform</code> for scale/position shifts</li>
              <li><code class="text-[#FF8583]">Class toggling</code> to trigger state change</li>
              <li><code class="text-[#FF8583]">stroke-dashoffset</code> for path draw effects</li>
            </ul>
          </div>
        </div>
      </div>
    </app-slide-layout>
  `,
  styles: [`
    .morph-svg {
      overflow: visible;
    }
    .morph-rect {
      transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
      transform-origin: center;
    }
    .morph-check {
      transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
      transform-origin: center;
      opacity: 1;
      transform: scale(1);
    }
    .morphed .morph-rect {
      fill: none;
      stroke: #A32A29;
      stroke-width: 2;
      x: 1;
      y: 1;
      width: 22;
      height: 22;
      rx: 4;
      transform: scale(0.95);
    }
    .morphed .morph-check {
      opacity: 0;
      transform: scale(0.3) rotate(-10deg);
    }
  `]
})
export class MorphingSlide {
  isMorphed = signal(false);

  morphCode = `/* SVG Morphing with CSS */

.morph-rect {
  transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
  transform-origin: center;
}

.morph-check {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  transform-origin: center;
  opacity: 1;
  transform: scale(1);
}

/* Morphed state */
.morphed .morph-rect {
  fill: none;
  stroke: #A32A29;
  stroke-width: 2;
  x: 1; y: 1;
  width: 22; height: 22;
  rx: 4;
  transform: scale(0.95);
}

.morphed .morph-check {
  opacity: 0;
  transform: scale(0.3) rotate(-10deg);
}

/* HTML */
<svg [class.morphed]="isMorphed()">
  <rect class="morph-rect" width="24" height="24" rx="5" fill="#A32A29"/>
  <path class="morph-check" d="M20.4142..." fill="white"/>
</svg>`;
}
