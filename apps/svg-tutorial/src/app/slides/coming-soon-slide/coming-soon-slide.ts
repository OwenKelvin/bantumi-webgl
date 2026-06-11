import { Component, effect, inject, signal } from '@angular/core';
import { SlideLayout } from '../../shared/slide-layout/slide-layout';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

const ANIMATION_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240" fill="none">
  <defs>
    <linearGradient id="csGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FF8583" />
      <stop offset="100%" stop-color="#621919" />
    </linearGradient>
  </defs>
  <circle cx="120" cy="120" r="90" stroke="url(#csGrad)" stroke-width="3" opacity="0.4" />
  <circle cx="120" cy="120" r="70" stroke="url(#csGrad)" stroke-width="2" opacity="0.6" />
  <circle cx="120" cy="120" r="50" stroke="url(#csGrad)" stroke-width="2" opacity="0.8" />
  <circle cx="120" cy="120" r="8" fill="#FF8583" />
  <path d="M120 30 L120 50 M120 190 L120 210 M30 120 L50 120 M190 120 L210 120" stroke="#FF8583" stroke-width="2" opacity="0.5" />
  <path d="M120 65 L120 85 M120 155 L120 175 M65 120 L85 120 M155 120 L175 120" stroke="#FF8583" stroke-width="2" opacity="0.3" />
</svg>
`;

interface ToolLink {
  name: string;
  description: string;
  url: string;
  tags: string[];
}

@Component({
  selector: 'app-coming-soon-slide',
  standalone: true,
  imports: [SlideLayout],
  template: `
    <app-slide-layout
      title="Advanced Web Graphics"
      subtitle="Tools and libraries for production-grade graphics"
      concept="Advanced"
    >
      <div class="flex-1 flex flex-col items-center gap-8 min-h-0">
        <!-- Animation Graphic -->
        <div class="relative shrink-0">
          <div
            class="w-40 h-40 text-[#FF8583] animate-pulse"
            [innerHTML]="safeSvg()"
          ></div>
          <div class="absolute inset-0 flex items-center justify-center">
            <div
              class="w-32 h-32 rounded-full border border-dashed border-[#FF8583]/30 animate-spin"
            ></div>
          </div>
          <div class="absolute inset-0 flex items-center justify-center">
            <div
              class="w-24 h-24 rounded-full border border-dashed border-[#FF8583]/20 animate-spin"
            ></div>
          </div>
        </div>

        <!-- Tool Grid -->
        <div class="w-full max-w-4xl grid grid-cols-3 gap-4">
          @for (tool of tools; track tool.name) {
            <a
              [href]="tool.url"
              target="_blank"
              rel="noopener noreferrer"
              class="group flex flex-col gap-2 p-4 rounded-xl bg-[#2C1810] border border-[#5C3A1E] hover:border-[#FF8583] hover:bg-[#3A2518] transition-all duration-200"
            >
              <div class="flex items-center gap-2">
                <span
                  class="text-base font-semibold text-[#F5E6D3] group-hover:text-[#FF8583] transition-colors"
                  >{{ tool.name }}</span
                >
                <svg
                  class="w-3.5 h-3.5 text-[#58595B] group-hover:text-[#A67B5B] transition-colors"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                  />
                </svg>
              </div>
              <p class="text-xs text-[#A67B5B] leading-relaxed">
                {{ tool.description }}
              </p>
              <div class="flex flex-wrap gap-1 mt-auto">
                @for (tag of tool.tags; track tag) {
                  <span
                    class="px-1.5 py-0.5 rounded text-[10px] bg-[#1A120B] text-[#58595B] border border-[#5C3A1E]/40"
                    >{{ tag }}</span
                  >
                }
              </div>
            </a>
          }
        </div>
      </div>
    </app-slide-layout>
  `,
})
export class ComingSoonSlide {
  private sanitizer = inject(DomSanitizer);

  safeSvg = signal<SafeHtml>('');

  tools: ToolLink[] = [
    {
      name: 'Three.js',
      description:
        'The most popular 3D library for the web. Scenes, cameras, geometries, and PBR materials out of the box.',
      url: 'https://threejs.org',
      tags: ['3D', 'WebGL', 'Scenes'],
    },
    {
      name: 'Babylon.js',
      description:
        'Complete game engine in the browser. Physics, audio, GUI, and advanced rendering pipeline.',
      url: 'https://babylonjs.com',
      tags: ['Game Engine', 'WebGL', 'Physics'],
    },
    {
      name: 'PixiJS',
      description:
        'Ultra-fast 2D rendering for games and data visualization. Filters, sprites, and batching.',
      url: 'https://pixijs.com',
      tags: ['2D', 'WebGL', 'Sprites'],
    },
    {
      name: 'WebGPU',
      description:
        'The next-generation GPU API for the web. Compute shaders, bind groups, and modern pipeline.',
      url: 'https://webgpu.github.io/webgpu-samples/?sample=texturedCube',
      tags: ['GPU API', 'Compute', 'Future'],
    },
    {
      name: 'Zdog',
      description:
        'Pseudo-3D engine with a flat design aesthetic. Simple, declarative, and canvas/SVG agnostic.',
      url: 'https://zzz.dog',
      tags: ['Pseudo-3D', 'Flat', 'Simple'],
    },
    {
      name: 'Regl',
      description:
        'Functional WebGL framework. Minimal stateful API, excellent for custom shaders and data viz.',
      url: 'https://regl.neocities.org/',
      tags: ['WebGL', 'Functional', 'Shaders'],
    },
  ];

  constructor() {
    effect(() => {
      this.safeSvg.set(this.sanitizer.bypassSecurityTrustHtml(ANIMATION_SVG));
    });
  }
}
