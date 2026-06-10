import { Component, inject } from '@angular/core';
import { PresentationService } from '../../core/presentation.service';

@Component({
  selector: 'app-navigation-controls',
  standalone: true,
  template: `
    <div class="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4">
      <!-- Previous Button -->
      <button
        (click)="presentation.previous()"
        [disabled]="presentation.currentIndex() === 0"
        class="w-12 h-12 rounded-full flex items-center justify-center bg-[#3A3B3C] border border-[#58595B] text-[#FFFFFF] hover:bg-[#58595B] hover:border-[#FF8583] disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 shadow-lg"
        aria-label="Previous slide"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
        </svg>
      </button>

      <!-- Slide Counter -->
      <div class="px-5 py-2 rounded-full bg-[#3A3B3C] border border-[#58595B] text-sm font-medium text-[#E9EAEA] shadow-lg min-w-[100px] text-center">
        <span class="text-[#FF8583]">{{ presentation.currentIndex() + 1 }}</span>
        <span class="text-[#757679] mx-1">/</span>
        <span class="text-[#757679]">{{ presentation.totalSlides() }}</span>
      </div>

      <!-- Next Button -->
      <button
        (click)="presentation.next()"
        [disabled]="presentation.currentIndex() === presentation.totalSlides() - 1"
        class="w-12 h-12 rounded-full flex items-center justify-center bg-[#3A3B3C] border border-[#58595B] text-[#FFFFFF] hover:bg-[#58595B] hover:border-[#FF8583] disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 shadow-lg"
        aria-label="Next slide"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
        </svg>
      </button>

      <!-- Keyboard Hint -->
      <div class="hidden xl:flex items-center gap-1 ml-2 text-xs text-[#757679]">
        <kbd class="px-1.5 py-0.5 rounded bg-[#3A3B3C] border border-[#58595B]">←</kbd>
        <kbd class="px-1.5 py-0.5 rounded bg-[#3A3B3C] border border-[#58595B]">→</kbd>
        <span>to navigate</span>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class NavigationControls {
  presentation = inject(PresentationService);
}
