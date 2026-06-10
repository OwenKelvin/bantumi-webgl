import { Component, signal, inject } from '@angular/core';
import { SlideLayout } from '../../shared/slide-layout/slide-layout';
import { CodeBlock } from '../../shared/code-block/code-block';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-animation-slide',
  standalone: true,
  imports: [SlideLayout, CodeBlock],
  template: `
    <app-slide-layout title="SVG Animation" subtitle="CSS transitions, @keyframes, and dynamic animations" concept="Animation">
      <div class="flex-1 grid grid-cols-2 gap-8 min-h-0">
        <!-- Demo Panel -->
        <div class="flex flex-col gap-4">
          <h3 class="text-xl font-semibold text-[#E9EAEA]">Interactive Demo</h3>
          
          <!-- Animation Controls -->
          <div class="flex gap-2 p-4 rounded-xl bg-[#3A3B3C] border border-[#58595B]">
            @for (anim of animations; track anim.id) {
              <button
                (click)="triggerAnimation(anim.id)"
                class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200"
                [class.bg-[#FF8583]]="currentAnimation() === anim.id"
                [class.text-[#221F1F]]="currentAnimation() === anim.id"
                [class.bg-[#58595B]]="currentAnimation() !== anim.id"
                [class.text-[#E9EAEA]]="currentAnimation() !== anim.id"
              >
                {{ anim.label }}
              </button>
            }
            <button
              (click)="stopAnimation()"
              class="px-4 py-2 rounded-lg text-sm font-medium bg-[#E60000] text-white hover:bg-[#FF5537] transition-colors duration-200"
            >
              Stop
            </button>
          </div>
          
          <div 
            class="flex-1 flex items-center justify-center rounded-xl border border-[#58595B] bg-[#221F1F] p-8"
          >
            <div [innerHTML]="safeSvg()"></div>
          </div>
          
          <p class="text-sm text-[#757679]">
            <span class="text-[#FF8583]">Try it:</span> Click animation buttons to see different effects on the SVG.
          </p>
        </div>

        <!-- Code Panel -->
        <div class="flex flex-col gap-4 min-h-0">
          <h3 class="text-xl font-semibold text-[#E9EAEA]">Animation Code</h3>
          <div class="flex-1 min-h-0 overflow-auto">
            <app-code-block 
              [code]="currentCode()" 
              [language]="'css'"
            ></app-code-block>
          </div>
          
          <div class="p-4 rounded-lg bg-[#4E2A24] border border-[#FF8583]/30">
            <h4 class="text-sm font-semibold text-[#FF8583] mb-2">Animation Techniques</h4>
            <ul class="text-sm text-[#E9EAEA] space-y-1 list-disc list-inside">
              <li><code class="text-[#FF8583]">@keyframes</code> for complex sequences</li>
              <li><code class="text-[#FF8583]">stroke-dasharray</code> for draw effects</li>
              <li><code class="text-[#FF8583]">transform</code> for scale/rotate</li>
              <li><code class="text-[#FF8583]">animate.enter</code> for Angular v21+</li>
            </ul>
          </div>
        </div>
      </div>
    </app-slide-layout>
  `
})
export class AnimationSlide {
  private sanitizer = inject(DomSanitizer);
  
  currentAnimation = signal<string | null>(null);
  safeSvg = signal<SafeHtml>('');
  currentCode = signal('');

  animations = [
    { id: 'draw', label: 'Path Draw' },
    { id: 'pulse', label: 'Pulse' },
    { id: 'rotate', label: 'Rotate' },
  ];

  private baseSvg = `<svg width="256" height="192" viewBox="0 0 64 48" fill="none" xmlns="http://www.w3.org/2000/svg">
  <style>
    .anim-path {
      fill: none;
      stroke: #FF8583;
      stroke-width: 0.5;
      transition: all 300ms ease;
    }
  </style>
  <path class="anim-path" id="p1" d="M8.03181 33.9656V31.3096H0.0961914V43.2569H8.03181V40.601H2.79579V38.6193H6.61673V35.9473H2.79579V33.9656H8.03181Z"/>
  <path class="anim-path" id="p2" d="M20.6006 40.8977C20.9645 40.3944 21.2578 39.8451 21.4725 39.2647C21.708 38.6353 21.8288 37.9699 21.8292 37.2991C21.8365 36.4526 21.6588 35.6145 21.3081 34.8415C20.6536 33.392 19.4556 32.2471 17.9639 31.6454C17.2046 31.3382 16.3901 31.1844 15.5691 31.1932C14.748 31.2021 13.9372 31.3734 13.1849 31.697C12.4505 32.0178 11.7857 32.4745 11.2266 33.0422C10.6773 33.6077 10.2398 34.2688 9.93624 34.9918C9.44803 36.1264 9.32698 37.3814 9.58957 38.5861C9.85215 39.7908 10.4856 40.8867 11.4038 41.7246C11.9814 42.2487 12.6535 42.6621 13.3853 42.9436C14.1086 43.2236 14.8788 43.3679 15.656 43.3691C16.1984 43.3707 16.7385 43.2989 17.2611 43.1558C17.7094 43.0362 18.1454 42.8753 18.5631 42.6753L19.0958 43.2613H22.7628L20.6006 40.8977ZM14.495 38.228C14.8575 38.6305 15.2492 39.0548 15.6607 39.4895C16.0103 39.8622 16.3449 40.228 16.6584 40.5778C16.3335 40.6705 15.9967 40.7172 15.6583 40.7165C15.1937 40.7198 14.7334 40.6289 14.3062 40.4493C13.891 40.2754 13.5127 40.0264 13.1907 39.7154C12.8705 39.405 12.6151 39.0361 12.4388 38.6294C12.2566 38.209 12.1641 37.7562 12.1673 37.2991C12.1656 36.8394 12.2588 36.3841 12.4412 35.9608C12.6165 35.5498 12.8692 35.1751 13.186 34.8564C13.5092 34.5348 13.8943 34.2797 14.3188 34.106C14.7432 33.9324 15.1986 33.8436 15.6583 33.845C16.1171 33.8433 16.5713 33.9342 16.993 34.1122C17.4064 34.2856 17.7814 34.5369 18.0968 34.8519C18.4155 35.1716 18.6715 35.5464 18.8522 35.9574C19.0384 36.3793 19.1336 36.8346 19.1319 37.2945C19.1335 37.6083 19.0875 37.9206 18.9955 38.2211C18.9301 38.4343 18.8479 38.6421 18.7496 38.8427L16.4125 36.3003L14.3773 38.0915L14.495 38.228Z"/>
  <path class="anim-path" id="p3" d="M30.9396 31.3096V38.3762C30.9442 38.713 30.8853 39.0478 30.7659 39.3636C30.6639 39.6368 30.5078 39.8875 30.3066 40.101C30.1214 40.2957 29.8982 40.4517 29.6504 40.5597C29.4076 40.664 29.1454 40.7179 28.8805 40.7179C28.6155 40.7179 28.3534 40.664 28.1106 40.5597C27.8624 40.4517 27.6388 40.2957 27.4531 40.101C27.2524 39.8872 27.0963 39.6366 26.9939 39.3636C26.8752 39.0477 26.8167 38.7129 26.8214 38.3762V31.3096H24.1404V38.6743C24.1335 39.3197 24.2522 39.9605 24.4901 40.562C24.7104 41.1153 25.0414 41.6196 25.4634 42.0448C25.8904 42.4667 26.4005 42.7984 26.9624 43.0196C28.1979 43.4905 29.5677 43.4905 30.8032 43.0196C31.3664 42.7975 31.8785 42.4664 32.3092 42.0459C32.7362 41.6224 33.0706 41.1174 33.2918 40.562C33.5295 39.9604 33.6482 39.3197 33.6415 38.6743V31.3096H30.9396Z"/>
  <path class="anim-path" id="p4" d="M39.633 31.3096H36.9497V43.2569H39.633V31.3096Z"/>
  <path class="anim-path" id="p5" d="M42.0503 31.3096V33.9656H45.3164V43.2569H48.016V33.9656H51.2483V31.3096H42.0503Z"/>
  <path class="anim-path" id="p6" d="M60.6567 31.3096L58.0713 34.8647L55.4708 31.3096H52.1499L52.3539 31.5894C52.6904 32.0528 53.0467 32.539 53.4228 33.0482C53.7989 33.5573 54.1746 34.07 54.5499 34.586C54.9268 35.1067 55.3033 35.6208 55.6794 36.1285C56.0416 36.6193 56.3862 37.0895 56.7134 37.539V43.2569H59.4165V37.539L63.9997 31.3096H60.6567Z"/>
  <path class="anim-path" id="p7" fill-rule="evenodd" clip-rule="evenodd" d="M10.5624 10.9961H0.0961914V27.2015L10.5694 27.2175L28.9141 14.5741L46.7657 27.2153H63.9961L28.9083 2.35724L10.5624 14.9961V10.9961Z"/>
</svg>`;

  triggerAnimation(type: string): void {
    this.currentAnimation.set(type);
    
    let svgWithStyle = this.baseSvg;
    
    switch (type) {
      case 'draw':
        svgWithStyle = svgWithStyle.replace('</style>', `
    .anim-path {
      fill: none;
      stroke: #FF8583;
      stroke-width: 0.5;
      stroke-dasharray: 1000;
      stroke-dashoffset: 1000;
      animation: draw 2s ease-in-out forwards;
    }
    @keyframes draw {
      to { stroke-dashoffset: 0; fill: #FF8583; }
    }
  </style>`);
        this.currentCode.set(`/* Path Draw Animation */
@keyframes draw {
  to {
    stroke-dashoffset: 0;
    fill: #FF8583;
  }
}

.anim-path {
  fill: none;
  stroke: #FF8583;
  stroke-dasharray: 1000;
  stroke-dashoffset: 1000;
  animation: draw 2s ease-in-out forwards;
}`);
        break;
        
      case 'pulse':
        svgWithStyle = svgWithStyle.replace('</style>', `
    .anim-path {
      fill: #FF8583;
      stroke: none;
      animation: pulse 1.5s ease-in-out infinite;
      transform-origin: center;
    }
    @keyframes pulse {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.05); opacity: 0.8; }
    }
  </style>`);
        this.currentCode.set(`/* Pulse Animation */
@keyframes pulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.05); opacity: 0.8; }
}

.anim-path {
  fill: #FF8583;
  animation: pulse 1.5s ease-in-out infinite;
  transform-origin: center;
}`);
        break;
        
      case 'rotate':
        svgWithStyle = svgWithStyle.replace('</style>', `
    .anim-path {
      fill: #FF8583;
      stroke: none;
      animation: rotate 4s linear infinite;
      transform-origin: center;
    }
    @keyframes rotate {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
  </style>`);
        this.currentCode.set(`/* Rotate Animation */
@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.anim-path {
  fill: #FF8583;
  animation: rotate 4s linear infinite;
  transform-origin: center;
}`);
        break;
    }
    
    this.safeSvg.set(this.sanitizer.bypassSecurityTrustHtml(svgWithStyle));
  }

  stopAnimation(): void {
    this.currentAnimation.set(null);
    this.safeSvg.set(this.sanitizer.bypassSecurityTrustHtml(this.baseSvg));
    this.currentCode.set('');
  }

  constructor() {
    this.safeSvg.set(this.sanitizer.bypassSecurityTrustHtml(this.baseSvg));
  }
}
