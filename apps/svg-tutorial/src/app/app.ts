import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PresentationService } from './core/presentation.service';
import { ProgressBar } from './shared/progress-bar/progress-bar';
import { NavigationControls } from './shared/navigation-controls/navigation-controls';
import { SlideThumbnails } from './shared/slide-thumbnails/slide-thumbnails';

@Component({
  imports: [RouterOutlet, ProgressBar, NavigationControls, SlideThumbnails],
  selector: 'app-root',
  template: `
    <app-progress-bar />
    <div class="relative h-screen w-screen overflow-hidden">
      <router-outlet />
    </div>
    <app-navigation-controls />
    <app-slide-thumbnails />
  `,
  styleUrl: './app.scss',
})
export class App {
  presentation = inject(PresentationService);
}
