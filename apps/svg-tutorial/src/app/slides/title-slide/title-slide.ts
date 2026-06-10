import { Component, effect, inject, signal } from '@angular/core';
import { SlideLayout } from '../../shared/slide-layout/slide-layout';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { BRAND_SVG } from '../../data/brand-svg.data';

@Component({
  selector: 'app-title-slide',
  standalone: true,
  imports: [SlideLayout],
  template: `
    <app-slide-layout title="Web Graphics Development" subtitle="From SVG Basics to WebGL & Beyond" concept="Basic">
      <div class="flex-1 flex flex-col items-center justify-center gap-8">
        <!-- Large Animated Brand SVG -->
        <div 
          class="transform transition-all duration-700 hover:scale-110 cursor-pointer"
          (click)="isAnimating.update(v => !v)"
          [class.animate-pulse]="isAnimating()"
        >
          <div class="w-64 h-48 text-[#FF8583]" [innerHTML]="safeSvg()"></div>
        </div>

        <!-- Staggered Text Reveal -->
        <div class="text-center space-y-4">
          <h2 class="text-3xl font-light text-[#E9EAEA] animate-fade-in-up stagger-1">
            A Comprehensive Tutorial
          </h2>
          <p class="text-lg text-[#757679] animate-fade-in-up stagger-2">
            Interactive slides with live demos
          </p>
        </div>

        <!-- Keyboard Hint -->
        <div class="mt-8 flex items-center gap-3 text-sm text-[#58595B] animate-fade-in-up stagger-3">
          <span>Press</span>
          <kbd class="px-2 py-1 rounded bg-[#3A3B3C] border border-[#58595B] text-[#E9EAEA]">→</kbd>
          <span>to begin</span>
        </div>
      </div>
    </app-slide-layout>
  `
})
export class TitleSlide {
  private sanitizer = inject(DomSanitizer);
  
  isAnimating = signal(false);
  safeSvg = signal<SafeHtml>('');

  constructor() {
    effect(() => {
      const svgHtml = BRAND_SVG
        .replace('width="64"', 'width="256"')
        .replace('height="48"', 'height="192"');
      this.safeSvg.set(this.sanitizer.bypassSecurityTrustHtml(svgHtml));
    });
  }
}
