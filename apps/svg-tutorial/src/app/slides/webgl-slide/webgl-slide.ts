import { Component, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { SlideLayout } from '../../shared/slide-layout/slide-layout';
import { CodeBlock } from '../../shared/code-block/code-block';

const CIRCLE_VERTEX = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
    gl_PointSize = 120.0;
  }
`;

const CIRCLE_FRAGMENT = `
  precision mediump float;
  void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    if (dist > 0.5) discard;
    float shade = 1.0 - dist * 0.6;
    gl_FragColor = vec4(1.0, 0.52, 0.51, 1.0) * shade;
  }
`;

const SQUARE_VERTEX = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const SQUARE_FRAGMENT = `
  precision mediump float;
  void main() {
    gl_FragColor = vec4(0.2, 0.6, 0.9, 1.0);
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
  selector: 'app-webgl-slide',
  standalone: true,
  imports: [SlideLayout, CodeBlock],
  template: `
    <app-slide-layout title="Getting Started with WebGL" subtitle="Drawing basic shapes on the GPU" concept="Intermediate">
      <div class="flex-1 grid grid-cols-2 gap-8 min-h-0">
        <!-- Demo Panel -->
        <div class="flex flex-col gap-4">
          <h3 class="text-xl font-semibold text-[#E9EAEA]">Interactive Demo</h3>

          <div class="flex-1 flex flex-col gap-4 rounded-xl border border-[#58595B] bg-[#221F1F] p-6">
            <!-- Circle Demo -->
            <div class="flex-1 flex flex-col items-center justify-center gap-2">
              <span class="text-sm text-[#D3D4D5]">Circle (Point Sprite)</span>
              <canvas #circleCanvas width="200" height="200" class="rounded-lg border border-[#58595B] bg-[#1A1A1A]"></canvas>
            </div>

            <!-- Square Demo -->
            <div class="flex-1 flex flex-col items-center justify-center gap-2">
              <span class="text-sm text-[#D3D4D5]">Square (Triangle Strip)</span>
              <canvas #squareCanvas width="200" height="200" class="rounded-lg border border-[#58595B] bg-[#1A1A1A]"></canvas>
            </div>
          </div>

          <!-- Bantumi mention -->
          <div class="p-3 rounded-lg bg-[#3A3B3C] border border-[#58595B]">
            <p class="text-sm text-[#D3D4D5]">
              <span class="text-[#FF8583] font-semibold">Real-world example:</span>
              The Bantumi game in this repo uses these same WebGL primitives to render an entire animated game board with procedural shading and GPU-driven animations.
            </p>
          </div>
        </div>

        <!-- Code Panel -->
        <div class="flex flex-col gap-4 min-h-0">
          <h3 class="text-xl font-semibold text-[#E9EAEA]">Shader Code</h3>

          <div class="flex-1 min-h-0 overflow-auto">
            <app-code-block [code]="circleCode" language="html" title="Circle Fragment Shader"></app-code-block>
          </div>

          <div class="flex-1 min-h-0 overflow-auto">
            <app-code-block [code]="squareCode" language="html" title="Square Vertex Shader"></app-code-block>
          </div>

          <div class="p-4 rounded-lg bg-[#4E2A24] border border-[#FF8583]/30">
            <h4 class="text-sm font-semibold text-[#FF8583] mb-2">Key Points</h4>
            <ul class="text-sm text-[#E9EAEA] space-y-1 list-disc list-inside">
              <li><code class="text-[#FF8583]">canvas.getContext('webgl')</code> to get the GPU context</li>
              <li>Shaders are compiled with <code class="text-[#FF8583]">gl.createShader</code> + <code class="text-[#FF8583]">gl.shaderSource</code></li>
              <li>A <code class="text-[#FF8583]">WebGLProgram</code> links vertex and fragment shaders</li>
              <li><code class="text-[#FF8583]">gl_PointCoord</code> clips a circle from a square point sprite</li>
              <li><code class="text-[#FF8583]">TRIANGLE_STRIP</code> builds a quad from 4 vertices</li>
            </ul>
          </div>
        </div>
      </div>
    </app-slide-layout>
  `
})
export class WebglSlide implements AfterViewInit {
  @ViewChild('circleCanvas', { static: true }) circleCanvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('squareCanvas', { static: true }) squareCanvasRef!: ElementRef<HTMLCanvasElement>;

  circleCode = `// Fragment shader — clips a perfect circle
// from a square point sprite
precision mediump float;

void main() {
  vec2 coord = gl_PointCoord - vec2(0.5);
  float dist = length(coord);

  // Discard pixels outside the circle radius
  if (dist > 0.5) discard;

  // Simple shading: darker at edges
  float shade = 1.0 - dist * 0.6;
  gl_FragColor = vec4(1.0, 0.52, 0.51, 1.0) * shade;
}`;

  squareCode = `// Vertex shader — passes clip-space coords
attribute vec2 a_position;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}

// Fragment shader — solid fill
precision mediump float;

void main() {
  gl_FragColor = vec4(0.2, 0.6, 0.9, 1.0);
}`;

  ngAfterViewInit(): void {
    this.initCircle();
    this.initSquare();
  }

  private initCircle(): void {
    const canvas = this.circleCanvasRef.nativeElement;
    const gl = canvas.getContext('webgl', { antialias: true });
    if (!gl) return;

    const vs = createShader(gl, gl.VERTEX_SHADER, CIRCLE_VERTEX);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, CIRCLE_FRAGMENT);
    if (!vs || !fs) return;

    const program = createProgram(gl, vs, fs);
    if (!program) return;

    gl.useProgram(program);

    const positionLoc = gl.getAttribLocation(program, 'a_position');
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0]), gl.STATIC_DRAW);

    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.102, 0.102, 0.102, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.drawArrays(gl.POINTS, 0, 1);
  }

  private initSquare(): void {
    const canvas = this.squareCanvasRef.nativeElement;
    const gl = canvas.getContext('webgl', { antialias: true });
    if (!gl) return;

    const vs = createShader(gl, gl.VERTEX_SHADER, SQUARE_VERTEX);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, SQUARE_FRAGMENT);
    if (!vs || !fs) return;

    const program = createProgram(gl, vs, fs);
    if (!program) return;

    gl.useProgram(program);

    const positionLoc = gl.getAttribLocation(program, 'a_position');
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    // Triangle strip: top-left, top-right, bottom-left, bottom-right
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -0.5, 0.5,
      0.5, 0.5,
      -0.5, -0.5,
      0.5, -0.5
    ]), gl.STATIC_DRAW);

    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.102, 0.102, 0.102, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
