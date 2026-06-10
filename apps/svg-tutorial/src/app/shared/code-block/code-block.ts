import { Component, Input, ViewChild, ElementRef, AfterViewInit, OnChanges, SimpleChanges, inject, signal, effect } from '@angular/core';
import { DOCUMENT } from '@angular/common';

declare const Prism: typeof import('prismjs') | undefined;

@Component({
  selector: 'app-code-block',
  standalone: true,
  template: `
    <div class="relative group">
      <div class="flex items-center justify-between px-4 py-2 bg-[#3A3B3C] border-b border-[#58595B] rounded-t-lg">
        <span class="text-xs font-medium text-[#D3D4D5] uppercase tracking-wider">{{ language }}</span>
        <button 
          (click)="copyCode()"
          class="text-xs text-[#FF8583] hover:text-[#C87F7F] transition-colors duration-200 flex items-center gap-1"
        >
          @if (copied()) {
            <span>Copied!</span>
          } @else {
            <span>Copy</span>
          }
        </button>
      </div>
      <pre class="language-{{ language }} rounded-b-lg max-h-[400px] overflow-auto"><code #codeRef>{{ code }}</code></pre>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class CodeBlock implements AfterViewInit, OnChanges {
  private document = inject(DOCUMENT);
  
  @Input() code = '';
  @Input() language: 'typescript' | 'html' | 'css' | 'svg' | 'scss' = 'html';
  @ViewChild('codeRef') codeRef!: ElementRef<HTMLElement>;

  copied = signal(false);
  private prismLoaded = false;

  async ngAfterViewInit(): Promise<void> {
    await this.loadPrism();
    this.highlight();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['code'] && this.prismLoaded) {
      // Need to wait for DOM update
      setTimeout(() => this.highlight(), 0);
    }
  }

  private async loadPrism(): Promise<void> {
    if (this.prismLoaded) return;
    
    if (typeof Prism !== 'undefined') {
      this.prismLoaded = true;
      return;
    }
    
    // Load PrismJS from CDN if not available
    const prismScript = this.document.createElement('script');
    prismScript.src = 'https://cdn.jsdelivr.net/npm/prismjs@1.29.0/prism.min.js';
    prismScript.onload = () => {
      this.prismLoaded = true;
      this.highlight();
    };
    this.document.head.appendChild(prismScript);
    
    // Load additional language support
    const langScript = this.document.createElement('script');
    langScript.src = 'https://cdn.jsdelivr.net/npm/prismjs@1.29.0/components/prism-typescript.min.js';
    this.document.head.appendChild(langScript);
  }

  private highlight(): void {
    if (this.codeRef?.nativeElement && typeof Prism !== 'undefined') {
      // Set the text content to ensure it's plain text
      this.codeRef.nativeElement.textContent = this.code;
      Prism.highlightElement(this.codeRef.nativeElement);
    }
  }

  copyCode(): void {
    navigator.clipboard.writeText(this.code).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    });
  }
}
