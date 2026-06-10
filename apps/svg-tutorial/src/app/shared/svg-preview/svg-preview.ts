import { Component, Input, Output, EventEmitter } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-svg-preview',
  standalone: true,
  template: `
    <div 
      class="relative flex items-center justify-center p-8 rounded-xl border transition-all duration-300"
      [class.border-[#58595B]]="!isActive"
      [class.border-[#FF8583]]="isActive"
      [class.bg-[#221F1F]]="!isActive"
      [class.bg-[#4E2A24]]="isActive"
      [class.shadow-lg]="isActive"
      [class.shadow-[#FF8583]/20]="isActive"
    >
      <div 
        class="svg-interactive transition-transform duration-300"
        [class.scale-105]="isActive"
        [innerHTML]="safeSvg"
      ></div>
      
      @if (showControls) {
        <div class="absolute bottom-3 right-3 flex gap-2">
          <button 
            (click)="toggleActive.emit(!isActive)"
            class="px-3 py-1 text-xs rounded-full bg-[#3A3B3C] text-[#E9EAEA] hover:bg-[#FF8583] hover:text-[#221F1F] transition-all duration-200"
          >
            {{ isActive ? 'Reset' : 'Interact' }}
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class SvgPreview {
  @Input() svgContent = '';
  @Input() isActive = false;
  @Input() showControls = false;
  @Output() toggleActive = new EventEmitter<boolean>();

  safeSvg: SafeHtml;

  constructor(private sanitizer: DomSanitizer) {
    this.safeSvg = this.sanitizer.bypassSecurityTrustHtml('');
  }

  ngOnChanges(): void {
    this.safeSvg = this.sanitizer.bypassSecurityTrustHtml(this.svgContent);
  }
}
