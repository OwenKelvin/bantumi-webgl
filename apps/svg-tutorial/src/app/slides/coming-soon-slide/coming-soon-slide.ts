import { Component, effect, inject, signal } from '@angular/core';
import { SlideLayout } from '../../shared/slide-layout/slide-layout';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

const COMING_SOON_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240" fill="none">
  <defs>
    <linearGradient id="csGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FF8583" />
      <stop offset="100%" stop-color="#621919" />
    </linearGradient>
  </defs>
  <circle cx="120" cy="120" r="90" stroke="url(#csGrad)" stroke-width="3" opacity="0.4" />
  <circle cx="120" cy="120" r="70" stroke="url(#csGrad)" stroke-width="2" opacity="0.6" />
  <circle cx="120" cy="120" r="50" stroke="url(#csGrad)" stroke-width="2" opacity="0.8" />
  <circle cx="120" cy="120" r="8" fill="#FF8583" />
  <path d="M120 30 L120 50 M120 190 L120 210 M30 120 L50 120 M190 120 L210 120" stroke="#FF8583" stroke-width="2" opacity="0.5" />
  <path d="M120 65 L120 85 M120 155 L120 175 M65 120 L85 120 M155 120 L175 120" stroke="#FF8583" stroke-width="2" opacity="0.3" />
</svg>
`;

@Component({
  selector: 'app-coming-soon-slide',
  standalone: true,
  imports: [SlideLayout],
  template: `
    <app-slide-layout title="Advanced Topics" subtitle="More Web Graphics techniques coming soon" concept="Advanced">
      <div class="flex-1 flex flex-col items-center justify-center gap-10">
        <!-- Animated SVG Graphic -->
        <div class="relative">
          <div class="w-64 h-64 text-[#FF8583] animate-pulse" [innerHTML]="safeSvg()"></div>
          <!-- Orbiting dots -->
          <div class="absolute inset-0 flex items-center justify-center">
            <div class="w-52 h-52 rounded-full border border-dashed border-[#FF8583]/30 animate-spin"></div>
          </div>
          <div class="absolute inset-0 flex items-center justify-center">
            <div class="w-40 h-40 rounded-full border border-dashed border-[#FF8583]/20 animate-spin"></div>
          </div>
        </div>

        <!-- Text -->
        <div class="text-center space-y-4 animate-fade-in-up">
          <h2 class="text-4xl font-light text-[#E9EAEA] tracking-wide">
            Stay Tuned
          </h2>
          <p class="text-lg text-[#757679] max-w-lg">
            Advanced Web Graphics topics are on the way.
            Think 3D with Three.js, shaders with WebGPU, performance optimization, and more.
          </p>
        </div>

        <!-- Topics teaser -->
        <div class="flex flex-wrap justify-center gap-3 animate-fade-in-up stagger-2">
          @for (topic of topics; track topic) {
            <span class="px-4 py-2 rounded-full bg-[#3A3B3C] border border-[#58595B] text-sm text-[#D3D4D5]">
              {{ topic }}
            </span>
          }
        </div>
      </div>
    </app-slide-layout>
  `
})
export class ComingSoonSlide {
  private sanitizer = inject(DomSanitizer);

  safeSvg = signal<SafeHtml>('');

  topics = [
    'Three.js',
    'WebGPU',
    'Custom Shaders',
    'Performance',
    'Particle Systems',
    'Post-Processing',
  ];

  constructor() {
    effect(() => {
      this.safeSvg.set(this.sanitizer.bypassSecurityTrustHtml(COMING_SOON_SVG));
    });
  }
}
