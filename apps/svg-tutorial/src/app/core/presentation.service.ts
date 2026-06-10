import { Injectable, signal, computed, effect, Inject, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class PresentationService {
  readonly currentIndex = signal(0);
  readonly totalSlides = signal(6);
  readonly direction = signal<'forward' | 'backward'>('forward');
  readonly progress = computed(() => ((this.currentIndex() + 1) / this.totalSlides()) * 100);
  readonly isThumbnailsVisible = signal(false);

  private document = inject(DOCUMENT);

  constructor() {
    // Keyboard navigation
    effect(() => {
      const handler = (event: KeyboardEvent) => {
        switch (event.key) {
          case 'ArrowRight':
          case 'ArrowDown':
          case ' ':
            event.preventDefault();
            this.next();
            break;
          case 'ArrowLeft':
          case 'ArrowUp':
            event.preventDefault();
            this.previous();
            break;
          case 'Escape':
            event.preventDefault();
            this.isThumbnailsVisible.update(v => !v);
            break;
          case 'Home':
            event.preventDefault();
            this.goTo(0);
            break;
          case 'End':
            event.preventDefault();
            this.goTo(this.totalSlides() - 1);
            break;
        }
      };

      this.document.addEventListener('keydown', handler);
      return () => this.document.removeEventListener('keydown', handler);
    });
  }

  next(): void {
    if (this.currentIndex() < this.totalSlides() - 1) {
      this.direction.set('forward');
      this.currentIndex.update(i => i + 1);
    }
  }

  previous(): void {
    if (this.currentIndex() > 0) {
      this.direction.set('backward');
      this.currentIndex.update(i => i - 1);
    }
  }

  goTo(index: number): void {
    if (index >= 0 && index < this.totalSlides()) {
      this.direction.set(index > this.currentIndex() ? 'forward' : 'backward');
      this.currentIndex.set(index);
    }
  }

  toggleThumbnails(): void {
    this.isThumbnailsVisible.update(v => !v);
  }
}
