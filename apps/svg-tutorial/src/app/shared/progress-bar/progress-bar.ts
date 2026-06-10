import { Component, inject } from '@angular/core';
import { PresentationService } from '../../core/presentation.service';

@Component({
  selector: 'app-progress-bar',
  standalone: true,
  template: `
    <div class="fixed top-0 left-0 right-0 z-50 h-1 bg-[#3A3B3C]">
      <div 
        class="h-full bg-[#FF8583] transition-all duration-500 ease-out"
        [style.width.%]="presentation.progress()"
      ></div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class ProgressBar {
  presentation = inject(PresentationService);
}
