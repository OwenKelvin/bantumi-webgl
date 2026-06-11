import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class PresentationService {
  private router = inject(Router);
  private document = inject(DOCUMENT);

  readonly currentIndex = signal(0);
  readonly totalSlides = signal(10);
  readonly direction = signal<'forward' | 'backward'>('forward');
  readonly progress = computed(() => ((this.currentIndex() + 1) / this.totalSlides()) * 100);
  readonly isThumbnailsVisible = signal(false);

  // Sync FROM router events TO signal state (e.g., direct URL visit)
  // Sync FROM signal state TO router navigation (e.g., button clicks)
  private isNavigating = false;

  constructor() {
    // Listen to router events and update signal state
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event) => {
      const url = (event as NavigationEnd).urlAfterRedirects || (event as NavigationEnd).url;
      const match = url.match(/\/slide\/(\d+)/);
      if (match) {
        const idx = parseInt(match[1], 10) - 1; // slide/1 -> index 0
        if (!this.isNavigating) {
          this.currentIndex.set(idx);
          this.direction.set('forward');
        }
        this.isNavigating = false;
      }
    });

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

  private navigateTo(index: number): void {
    this.isNavigating = true;
    this.router.navigate(['/slide', index + 1]);
  }

  next(): void {
    if (this.currentIndex() < this.totalSlides() - 1) {
      this.direction.set('forward');
      const newIndex = this.currentIndex() + 1;
      this.currentIndex.set(newIndex);
      this.navigateTo(newIndex);
    }
  }

  previous(): void {
    if (this.currentIndex() > 0) {
      this.direction.set('backward');
      const newIndex = this.currentIndex() - 1;
      this.currentIndex.set(newIndex);
      this.navigateTo(newIndex);
    }
  }

  goTo(index: number): void {
    if (index >= 0 && index < this.totalSlides()) {
      this.direction.set(index > this.currentIndex() ? 'forward' : 'backward');
      this.currentIndex.set(index);
      this.navigateTo(index);
    }
  }

  toggleThumbnails(): void {
    this.isThumbnailsVisible.update(v => !v);
  }
}
