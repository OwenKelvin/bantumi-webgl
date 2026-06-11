import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, signal } from '@angular/core';
import { SlideLayout } from '../../shared/slide-layout/slide-layout';
import { CodeBlock } from '../../shared/code-block/code-block';

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  uniform float u_morph;
  uniform vec2 u_resolution;
  uniform float u_time;

  float circleDist(vec2 p, float r) {
    return length(p) - r;
  }

  float squareDist(vec2 p, float r) {
    return max(abs(p.x), abs(p.y)) - r;
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - u_resolution * 0.5) / min(u_resolution.x, u_resolution.y);

    float t = u_morph;
    float eased = t * t * (3.0 - 2.0 * t);

    float d1 = circleDist(uv, 0.35);
    float d2 = squareDist(uv, 0.32);
    float dist = mix(d1, d2, eased);

    float glow = 0.008;
    float alpha = 1.0 - smoothstep(-glow, glow, dist);
    float border = 1.0 - smoothstep(-glow * 2.0, glow * 2.0, abs(dist));

    vec3 circleColor = vec3(1.0, 0.52, 0.51);
    vec3 squareColor = vec3(0.13, 0.56, 0.54);
    vec3 fillColor = mix(circleColor, squareColor, eased);

    vec3 glowColor = fillColor * 0.6;
    vec3 finalColor = mix(glowColor, fillColor, alpha);
    finalColor += vec3(1.0) * border * 0.3;

    float bgPulse = 0.5 + 0.5 * sin(u_time * 0.5);
    vec3 bgColor = vec3(0.063, 0.063, 0.063) + vec3(0.02) * bgPulse;

    gl_FragColor = vec4(mix(bgColor, finalColor, alpha + border * 0.5), 1.0);
  }
`;

function createShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Shader error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext, vs: WebGLShader, fs: WebGLShader): WebGLProgram | null {
  const program = gl.createProgram()!;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program error:', gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

@Component({
  selector: 'app-webgl-morph-slide',
  standalone: true,
  imports: [SlideLayout, CodeBlock],
  template: `
    <app-slide-layout title="WebGL Shape Morph" subtitle="GPU-driven interpolation between circle and square" concept="Intermediate">
      <div class="flex-1 grid grid-cols-2 gap-8 min-h-0">
        <!-- Demo Panel -->
        <div class="flex flex-col gap-4">
          <h3 class="text-xl font-semibold text-[#E9EAEA]">Interactive Demo</h3>

          <div class="flex flex-col gap-4 p-4 rounded-xl bg-[#3A3B3C] border border-[#58595B]">
            <div class="flex items-center gap-3">
              <button
                (click)="toggleAutoPlay()"
                class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200"
                [class.bg-[#FF8583]]="autoPlay()"
                [class.text-[#221F1F]]="autoPlay()"
                [class.bg-[#58595B]]="!autoPlay()"
                [class.text-[#E9EAEA]]="!autoPlay()"
              >
                {{ autoPlay() ? 'Pause' : 'Auto Play' }}
              </button>
              <button
                (click)="triggerMorph()"
                class="px-4 py-2 rounded-lg text-sm font-medium bg-[#58595B] text-[#E9EAEA] hover:bg-[#6B6C6D] transition-all duration-200"
              >
                Morph Now
              </button>
            </div>

            <div class="flex items-center gap-2">
              <span class="text-xs text-[#A67B5B]">Morph:</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                [value]="morphValue()"
                (input)="setManualMorph(+($any($event).target).value)"
                class="flex-1"
              >
              <span class="text-xs text-[#757679] w-12">{{ (morphValue() * 100).toFixed(0) }}%</span>
            </div>
          </div>

          <div class="flex-1 flex items-center justify-center rounded-xl border border-[#58595B] bg-[#221F1F] p-4">
            <canvas #morphCanvas width="400" height="400" class="rounded-lg border border-[#58595B]"></canvas>
          </div>

          <p class="text-sm text-[#757679]">
            <span class="text-[#FF8583]">Technique:</span> Signed distance functions (SDF) interpolated on the GPU. The fragment shader mixes circle and square distance fields with smooth easing.
          </p>
        </div>

        <!-- Code Panel -->
        <div class="flex flex-col gap-4 min-h-0">
          <h3 class="text-xl font-semibold text-[#E9EAEA]">Fragment Shader</h3>

          <div class="flex-1 min-h-0 overflow-auto">
            <app-code-block [code]="fragmentCode" language="html"></app-code-block>
          </div>

          <div class="p-4 rounded-lg bg-[#4E2A24] border border-[#FF8583]/30">
            <h4 class="text-sm font-semibold text-[#FF8583] mb-2">Morphing Concepts</h4>
            <ul class="text-sm text-[#E9EAEA] space-y-1 list-disc list-inside">
              <li><code class="text-[#FF8583]">Circle SDF:</code> <code>length(p) - r</code></li>
              <li><code class="text-[#FF8583]">Square SDF:</code> <code>max(abs(p.x), abs(p.y)) - r</code></li>
              <li><code class="text-[#FF8583]">mix(a, b, t)</code> interpolates distances</li>
              <li><code class="text-[#FF8583]">smoothstep</code> anti-aliases the edge</li>
              <li>Color shifts from coral to teal as it morphs</li>
            </ul>
          </div>
        </div>
      </div>
    </app-slide-layout>
  `
})
export class WebglMorphSlide implements AfterViewInit, OnDestroy {
  @ViewChild('morphCanvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  autoPlay = signal(true);
  morphValue = signal(0);

  fragmentCode = `// Signed Distance Functions
float circleDist(vec2 p, float r) {
  return length(p) - r;
}

float squareDist(vec2 p, float r) {
  return max(abs(p.x), abs(p.y)) - r;
}

void main() {
  // Normalized pixel coordinates
  vec2 uv = (gl_FragCoord.xy - u_resolution * 0.5)
            / min(u_resolution.x, u_resolution.y);

  // Eased interpolation factor
  float eased = u_morph * u_morph * (3.0 - 2.0 * u_morph);

  // Interpolate between SDFs
  float d1 = circleDist(uv, 0.35);
  float d2 = squareDist(uv, 0.32);
  float dist = mix(d1, d2, eased);

  // Anti-aliased edge + glow
  float alpha = 1.0 - smoothstep(-0.008, 0.008, dist);

  // Colors shift with morph
  vec3 circleColor = vec3(1.0, 0.52, 0.51);  // coral
  vec3 squareColor = vec3(0.13, 0.56, 0.54); // teal
  vec3 color = mix(circleColor, squareColor, eased);

  gl_FragColor = vec4(color, alpha);
}`;

  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private morphLoc: WebGLUniformLocation | null = null;
  private resolutionLoc: WebGLUniformLocation | null = null;
  private timeLoc: WebGLUniformLocation | null = null;
  private animFrameId = 0;
  private startTime = 0;
  private manualTarget = -1;

  ngAfterViewInit(): void {
    this.initWebGL();
    this.startTime = performance.now();
    this.renderLoop();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animFrameId);
  }

  toggleAutoPlay(): void {
    this.autoPlay.update(v => !v);
    this.manualTarget = -1;
  }

  triggerMorph(): void {
    this.manualTarget = this.morphValue() < 0.5 ? 1 : 0;
    this.autoPlay.set(false);
  }

  setManualMorph(value: number): void {
    this.autoPlay.set(false);
    this.manualTarget = -1;
    this.morphValue.set(value);
  }

  private initWebGL(): void {
    const canvas = this.canvasRef.nativeElement;
    const gl = canvas.getContext('webgl', { antialias: true });
    if (!gl) return;
    this.gl = gl;

    const vs = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = createProgram(gl, vs, fs);
    if (!program) return;
    this.program = program;

    gl.useProgram(program);

    const positionLoc = gl.getAttribLocation(program, 'a_position');
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1,  1, -1,  -1, 1,
      -1,  1,  1, -1,   1, 1
    ]), gl.STATIC_DRAW);

    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

    this.morphLoc = gl.getUniformLocation(program, 'u_morph');
    this.resolutionLoc = gl.getUniformLocation(program, 'u_resolution');
    this.timeLoc = gl.getUniformLocation(program, 'u_time');

    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  private renderLoop = (): void => {
    const gl = this.gl;
    if (!gl || !this.program) return;

    let t = this.morphValue();

    if (this.manualTarget >= 0) {
      const diff = this.manualTarget - t;
      if (Math.abs(diff) < 0.02) {
        t = this.manualTarget;
        this.manualTarget = -1;
      } else {
        t += diff * 0.08;
      }
      this.morphValue.set(t);
    } else if (this.autoPlay()) {
      const elapsed = (performance.now() - this.startTime) / 1000;
      t = (Math.sin(elapsed * 1.5) + 1.0) * 0.5;
      this.morphValue.set(t);
    }

    gl.useProgram(this.program);
    gl.uniform1f(this.morphLoc, t);
    gl.uniform2f(this.resolutionLoc, 400, 400);
    gl.uniform1f(this.timeLoc, (performance.now() - this.startTime) / 1000);

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    this.animFrameId = requestAnimationFrame(this.renderLoop);
  };
}
