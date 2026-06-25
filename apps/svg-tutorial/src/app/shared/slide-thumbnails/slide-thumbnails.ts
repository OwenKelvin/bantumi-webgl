import { Component, inject } from '@angular/core';
import { PresentationService } from '../../core/presentation.service';

@Component({
  selector: 'app-slide-thumbnails',
  standalone: true,
  template: `
    @if (presentation.isThumbnailsVisible()) {
      <div 
        class="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 flex gap-2 p-3 rounded-2xl bg-[#221F1F]/95 backdrop-blur-sm border border-[#58595B] shadow-2xl"
        animate.enter="animate-fade-in-up"
      >
        @for (slide of slides; track slide.id; let i = $index) {
          <button
            (click)="presentation.goTo(i)"
            class="relative w-16 h-10 rounded-lg border-2 transition-all duration-200 overflow-hidden group"
            [class.border-[#FF8583]]="presentation.currentIndex() === i"
            [class.border-[#58595B]]="presentation.currentIndex() !== i"
            [class.scale-105]="presentation.currentIndex() === i"
            [title]="slide.title"
          >
            <div 
              class="absolute inset-0 flex items-center justify-center text-[8px] font-bold transition-colors duration-200"
              [class.text-[#FF8583]]="presentation.currentIndex() === i"
              [class.text-[#757679]]="presentation.currentIndex() !== i"
              [class.group-hover:text-[#E9EAEA]]="presentation.currentIndex() !== i"
            >
              {{ i + 1 }}
            </div>
            <div 
              class="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF8583] transition-all duration-300"
              [class.opacity-100]="presentation.currentIndex() === i"
              [class.opacity-0]="presentation.currentIndex() !== i"
            ></div>
          </button>
        }
      </div>
      
      <div class="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 text-xs text-[#757679] animate-fade-in-up">
        Press <kbd class="px-1 rounded bg-[#3A3B3C] border border-[#58595B]">ESC</kbd> to close
      </div>
    }
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class SlideThumbnails {
  presentation = inject(PresentationService);

  slides = [
    { id: 'title', title: 'Introduction' },
    { id: 'inline', title: 'Inline SVG' },
    { id: 'binding', title: 'Data Binding' },
    { id: 'components', title: 'SVG Components' },
    { id: 'animation', title: 'Animation' },
    { id: 'morphing', title: 'Morphing' },
    { id: 'gradient', title: 'Gradient SVG' },
    { id: 'webgl', title: 'WebGL Basics' },
    { id: 'webgl-morph', title: 'WebGL Morph' },
    { id: 'coming-soon', title: 'Advanced Tools' },
    { id: 'questions', title: 'Questions?' },
  ];
}
