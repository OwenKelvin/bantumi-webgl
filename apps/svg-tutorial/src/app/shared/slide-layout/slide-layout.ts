import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-slide-layout',
  standalone: true,
  template: `
    <div class="slide-container" animate.enter="slide-enter" animate.leave="slide-leave">
      <header class="slide-header">
        <h1 class="text-4xl font-bold text-[#FFFFFF] mb-2">{{ title }}</h1>
        @if (subtitle) {
          <p class="text-lg text-[#D3D4D5]">{{ subtitle }}</p>
        }
      </header>
      <main class="slide-content">
        <ng-content></ng-content>
      </main>
      <footer class="slide-footer">
        <span class="text-sm text-[#757679] uppercase tracking-wider">{{ concept }}</span>
      </footer>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
    .slide-container {
      height: 100vh;
      width: 100vw;
      display: flex;
      flex-direction: column;
      padding: 3rem;
      background: var(--color-screen);
      overflow: hidden;
    }
    .slide-header {
      flex-shrink: 0;
      margin-bottom: 2rem;
    }
    .slide-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: auto;
    }
    .slide-footer {
      flex-shrink: 0;
      margin-top: 2rem;
      padding-top: 1rem;
      border-top: 1px solid var(--color-border-primary);
    }
  `]
})
export class SlideLayout {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() concept = '';
}
