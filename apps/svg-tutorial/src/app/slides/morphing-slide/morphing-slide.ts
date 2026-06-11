import { Component, signal, input } from '@angular/core';
import { SlideLayout } from '../../shared/slide-layout/slide-layout';
import { CodeBlock } from '../../shared/code-block/code-block';

@Component({
  selector: 'app-morphing-slide',
  standalone: true,
  imports: [SlideLayout, CodeBlock],
  template: `
    <app-slide-layout title="SVG Morphing" subtitle="Compare cross-fade vs conditional rendering" concept="Intermediate">
      <div class="flex-1 flex flex-col gap-6 min-h-0">
        <!-- Controls -->
        <div class="flex items-center gap-4 p-3 rounded-xl bg-[#3A3B3C] border border-[#58595B] shrink-0">
          <button
            (click)="isMorphed.set(!isMorphed())"
            class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200"
            [class.bg-[#FF8583]]="isMorphed()"
            [class.text-[#221F1F]]="isMorphed()"
            [class.bg-[#58595B]]="!isMorphed()"
            [class.text-[#E9EAEA]]="!isMorphed()"
          >
            {{ isMorphed() ? 'Show Checked' : 'Show Empty' }}
          </button>

          <div class="flex items-center gap-2 ml-auto">
            <span class="text-xs text-[#A67B5B]">Tick Color:</span>
            <input
              type="color"
              [value]="tickColor()"
              (input)="tickColor.set(($any($event).target).value)"
              class="w-8 h-8 rounded cursor-pointer border border-[#58595B] bg-transparent"
            />
            <span class="text-xs text-[#757679] font-mono">{{ tickColor() }}</span>
          </div>
        </div>

        <!-- Comparison Grid -->
        <div class="flex-1 grid grid-cols-2 gap-8 min-h-0">
          <!-- Cross-Fade Demo -->
          <div class="flex flex-col gap-4 min-h-0">
            <h3 class="text-lg font-semibold text-[#E9EAEA]">Cross-Fade (CSS transition)</h3>
            <div class="flex-1 flex items-center justify-center rounded-xl border border-[#58595B] bg-[#221F1F] p-8">
              <svg width="120" height="120" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"
                   [class.morphed]="isMorphed()"
                   class="morph-svg"
              >
                <!-- State A: Filled + Checkmark -->
                <rect class="morph-rect" width="24" height="24" rx="5" fill="#FF8583"/>
                <path class="morph-check" fill-rule="evenodd" clip-rule="evenodd"
                      d="M20.4142 7.41421L9.20711 18.6213L4 13.4142L5.41421 12L9.20711 15.7929L19 6L20.4142 7.41421Z"
                      [attr.fill]="tickColor()"/>
                <!-- State B: Outline only -->
                <rect class="morph-outline" x="1" y="1" width="22" height="22" rx="4"
                      stroke="#FF8583" stroke-width="2" fill="none"/>
              </svg>
            </div>
            <p class="text-sm text-[#757679]">
              Both states exist in the DOM. CSS <code class="text-[#FF8583]">opacity</code> transitions create a smooth cross-fade.
            </p>
          </div>

          <!-- &#64;if() Conditional Demo -->
          <div class="flex flex-col gap-4 min-h-0">
            <h3 class="text-lg font-semibold text-[#E9EAEA]">&#64;if() (Conditional Render)</h3>
            <div class="flex-1 flex items-center justify-center rounded-xl border border-[#58595B] bg-[#221F1F] p-8">
              <svg width="120" height="120" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"
                   class="morph-svg"
              >
                @if (!isMorphed()) {
                  <rect width="24" height="24" rx="5" fill="#FF8583"/>
                  <path fill-rule="evenodd" clip-rule="evenodd"
                        d="M20.4142 7.41421L9.20711 18.6213L4 13.4142L5.41421 12L9.20711 15.7929L19 6L20.4142 7.41421Z"
                        [attr.fill]="tickColor()"/>
                } @else {
                  <rect x="1" y="1" width="22" height="22" rx="4"
                        stroke="#FF8583" stroke-width="2" fill="none"/>
                }
              </svg>
            </div>
            <p class="text-sm text-[#757679]">
              Angular <code class="text-[#FF8583]">&#64;if()</code> adds/removes elements instantly. No transition, no animation — just a hard swap.
            </p>
          </div>
        </div>

        <!-- Code Panel -->
        <div class="flex-1 min-h-0 overflow-auto rounded-xl border border-[#58595B] bg-[#221F1F]">
          <app-code-block
            [code]="morphCode"
            [language]="'css'"
          ></app-code-block>
        </div>
      </div>
    </app-slide-layout>
  `,
  styles: [`
    .morph-svg {
      overflow: visible;
    }
    .morph-rect {
      transition: opacity 1s ease;
      opacity: 1;
    }
    .morph-check {
      transition: opacity 1s ease;
      opacity: 1;
    }
    .morph-outline {
      transition: opacity 1s ease;
      opacity: 0;
    }
    .morphed .morph-rect {
      opacity: 0;
    }
    .morphed .morph-check {
      opacity: 0;
    }
    .morphed .morph-outline {
      opacity: 1;
    }
  `]
})
export class MorphingSlide {
  isMorphed = signal(false);
  tickColor = signal('#FFFFFF');

  morphCode = `/* Cross-Fade: both states in DOM, opacity swaps */

.morph-rect, .morph-check {
  opacity: 1;
  transition: opacity 1s ease;
}

.morph-outline {
  opacity: 0;
  transition: opacity 1s ease;
}

.morphed .morph-rect,
.morphed .morph-check {
  opacity: 0;
}

.morphed .morph-outline {
  opacity: 1;
}

/* ------------------------------------------------------- */

/* @if(): Angular removes one element, inserts the other */

@if (!isMorphed()) {
  <rect width="24" height="24" rx="5" fill="#FF8583"/>
  <path d="M20.4142..." [attr.fill]="tickColor()"/>
} @else {
  <rect x="1" y="1" width="22" height="22" rx="4"
        stroke="#FF8583" stroke-width="2" fill="none"/>
}`;
}
