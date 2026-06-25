import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy } from '@angular/core';
import { SlideLayout } from '../../shared/slide-layout/slide-layout';

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  uniform sampler2D u_texture;
  uniform float u_time;
  uniform vec2 u_resolution;
  varying vec2 v_uv;

  void main() {
    vec2 uv = v_uv;

    float wave = sin(uv.y * 10.0 + u_time * 2.0) * 0.008;
    wave += sin(uv.x * 8.0 + u_time * 1.5) * 0.005;
    uv.x += wave;

    float waveY = cos(uv.x * 12.0 + u_time * 1.8) * 0.006;
    uv.y += waveY;

    vec4 tex = texture2D(u_texture, uv);

    float pulse = 0.5 + 0.5 * sin(u_time * 2.0);
    vec3 coral = vec3(1.0, 0.52, 0.51);
    vec3 teal = vec3(0.13, 0.56, 0.54);
    vec3 color = mix(coral, teal, pulse);

    float glow = tex.a * (0.8 + 0.4 * pulse);
    float scanline = 0.9 + 0.1 * sin(uv.y * u_resolution.y * 1.5 + u_time * 3.0);

    vec3 finalColor = color * glow * scanline;
    float finalAlpha = tex.a * (0.7 + 0.3 * pulse);

    gl_FragColor = vec4(finalColor, finalAlpha);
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

function createTextTexture(gl: WebGLRenderingContext, text: string): WebGLTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.font = 'bold 80px "JetBrains Mono", "Fira Code", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'white';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  const texture = gl.createTexture();
  if (!texture) return null;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  return texture;
}

@Component({
  selector: 'app-questions-slide',
  standalone: true,
  imports: [SlideLayout],
  template: `
    <app-slide-layout title="Questions?" subtitle="Thanks for exploring SVG & WebGL" concept="Beginner">
      <div class="flex-1 flex flex-col items-center justify-center gap-12">
        <div class="relative">
          <canvas #textCanvas width="600" height="200" class="rounded-xl border border-[#58595B] bg-[#221F1F]"></canvas>
        </div>

        <div class="flex flex-col items-center gap-4">
          <p class="text-lg text-[#A67B5B]">Built with Angular + WebGL + SVG</p>
          <div class="flex gap-4">
            <a
              href="https://angular.dev"
              target="_blank"
              rel="noopener noreferrer"
              class="px-4 py-2 rounded-lg bg-[#3A3B3C] border border-[#58595B] text-sm text-[#E9EAEA] hover:border-[#FF8583] hover:text-[#FF8583] transition-all duration-200"
            >
              Angular Docs
            </a>
            <a
              href="https://developer.mozilla.org/en-US/docs/Web/SVG"
              target="_blank"
              rel="noopener noreferrer"
              class="px-4 py-2 rounded-lg bg-[#3A3B3C] border border-[#58595B] text-sm text-[#E9EAEA] hover:border-[#FF8583] hover:text-[#FF8583] transition-all duration-200"
            >
              SVG Reference
            </a>
            <a
              href="https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API"
              target="_blank"
              rel="noopener noreferrer"
              class="px-4 py-2 rounded-lg bg-[#3A3B3C] border border-[#58595B] text-sm text-[#E9EAEA] hover:border-[#FF8583] hover:text-[#FF8583] transition-all duration-200"
            >
              WebGL Reference
            </a>
          </div>
        </div>
      </div>
    </app-slide-layout>
  `,
})
export class QuestionsSlide implements AfterViewInit, OnDestroy {
  @ViewChild('textCanvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private animFrameId = 0;
  private startTime = 0;
  private timeLoc: WebGLUniformLocation | null = null;
  private resolutionLoc: WebGLUniformLocation | null = null;

  ngAfterViewInit(): void {
    this.initWebGL();
    this.startTime = performance.now();
    this.renderLoop();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animFrameId);
  }

  private initWebGL(): void {
    const canvas = this.canvasRef.nativeElement;
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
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
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

    const texture = createTextTexture(gl, 'Questions?');
    if (!texture) return;

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(gl.getUniformLocation(program, 'u_texture'), 0);

    this.timeLoc = gl.getUniformLocation(program, 'u_time');
    this.resolutionLoc = gl.getUniformLocation(program, 'u_resolution');

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  private renderLoop = (): void => {
    const gl = this.gl;
    if (!gl || !this.program) return;

    const elapsed = (performance.now() - this.startTime) / 1000;

    gl.useProgram(this.program);
    gl.uniform1f(this.timeLoc, elapsed);
    gl.uniform2f(this.resolutionLoc, 600, 200);
    gl.clearColor(0.102, 0.102, 0.102, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    this.animFrameId = requestAnimationFrame(this.renderLoop);
  };
}
