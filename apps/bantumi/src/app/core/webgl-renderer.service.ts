import { Injectable, inject } from '@angular/core';
import { BantumiGameService } from './bantumi-game.service';

// Vertex shader: simple 2D circle using point sprites
const VERTEX_SHADER = `
  attribute vec2 a_position;
  attribute float a_radius;
  attribute vec3 a_color;
  attribute float a_seedOffset; // 0-1 for stacking seeds

  varying vec3 v_color;
  varying float v_radius;
  varying vec2 v_center;

  uniform vec2 u_resolution;
  uniform float u_seedScale;

  void main() {
    v_color = a_color;
    v_radius = a_radius;
    v_center = a_position;

    // Convert to clip space (-1 to 1)
    vec2 clipSpace = ((a_position / u_resolution) * 2.0) - 1.0;
    // Flip Y for WebGL (origin bottom-left)
    clipSpace.y = -clipSpace.y;

    gl_Position = vec4(clipSpace, 0.0, 1.0);
    gl_PointSize = a_radius * 2.0 * u_seedScale;
  }
`;

// Fragment shader: circle with anti-aliasing + highlight
const FRAGMENT_SHADER = `
  precision mediump float;

  varying vec3 v_color;
  varying float v_radius;

  uniform float u_highlight; // 0 = normal, 1 = highlighted
  uniform float u_time;      // for subtle glow animation

  void main() {
    // Convert point coord to centered circle coords
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);

    if (dist > 0.5) discard;

    // Create nice shading
    vec3 color = v_color;

    // Add 3D-like shading (light from top-left)
    float shading = 1.0 - dist * 0.4;
    color *= shading;

    // Add specular highlight
    vec2 lightDir = normalize(vec2(-0.3, -0.3));
    float specular = pow(max(0.0, dot(normalize(vec3(coord, 0.5)), vec3(lightDir, 1.0))), 32.0);
    color += vec3(1.0) * specular * 0.3;

    // Highlight effect for hovered pit
    if (u_highlight > 0.5) {
      float pulse = sin(u_time * 3.0) * 0.1 + 0.9;
      color *= pulse;
      color += vec3(0.2, 0.2, 0.1) * (1.0 - dist * 2.0);
    }

    // Smooth edges
    float alpha = 1.0 - smoothstep(0.4, 0.5, dist);

    gl_FragColor = vec4(color, alpha);
  }
`;

@Injectable({ providedIn: 'root' })
export class WebGLRendererService {
  private game = inject(BantumiGameService);

  private gl!: WebGLRenderingContext;
  private program!: WebGLProgram;
  private positionLoc!: number;
  private radiusLoc!: number;
  private colorLoc!: number;
  private seedOffsetLoc!: number;
  private resolutionLoc!: WebGLUniformLocation | null;
  private seedScaleLoc!: WebGLUniformLocation | null;
  private highlightLoc!: WebGLUniformLocation | null;
  private timeLoc!: WebGLUniformLocation | null;

  private canvasWidth = 0;
  private canvasHeight = 0;
  private startTime = performance.now();

  // Pit layout
  private pitPositions: { x: number; y: number; radius: number }[] = [];
  private hoveredPit: number = -1;

  init(canvas: HTMLCanvasElement): boolean {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) return false;
    this.gl = gl;

    // Compile shaders
    const vs = this.compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = this.compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return false;

    this.program = gl.createProgram()!;
    gl.attachShader(this.program, vs);
    gl.attachShader(this.program, fs);
    gl.linkProgram(this.program);

    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(this.program));
      return false;
    }

    gl.useProgram(this.program);

    // Get attribute/uniform locations
    this.positionLoc = gl.getAttribLocation(this.program, 'a_position');
    this.radiusLoc = gl.getAttribLocation(this.program, 'a_radius');
    this.colorLoc = gl.getAttribLocation(this.program, 'a_color');
    this.seedOffsetLoc = gl.getAttribLocation(this.program, 'a_seedOffset');
    this.resolutionLoc = gl.getUniformLocation(this.program, 'u_resolution');
    this.seedScaleLoc = gl.getUniformLocation(this.program, 'u_seedScale');
    this.highlightLoc = gl.getUniformLocation(this.program, 'u_highlight');
    this.timeLoc = gl.getUniformLocation(this.program, 'u_time');

    // Enable blending
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // Set viewport
    this.resize(canvas);

    // Calculate pit positions
    this.calculatePitPositions();

    return true;
  }

  resize(canvas: HTMLCanvasElement): void {
    const dpr = Math.min(window.devicePixelRatio, 2);
    const displayWidth = canvas.clientWidth;
    const displayHeight = canvas.clientHeight;
    canvas.width = displayWidth * dpr;
    canvas.height = displayHeight * dpr;
    this.canvasWidth = displayWidth;
    this.canvasHeight = displayHeight;
    this.gl.viewport(0, 0, canvas.width, canvas.height);
    this.calculatePitPositions();
  }

  setHoveredPit(index: number): void {
    this.hoveredPit = index;
  }

  render(): void {
    const gl = this.gl;
    const state = this.game.state();

    // Clear
    gl.clearColor(0.102, 0.071, 0.043, 1.0); // #1A120B
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this.program);

    // Set uniforms
    gl.uniform2f(this.resolutionLoc, this.canvasWidth, this.canvasHeight);
    gl.uniform1f(this.seedScaleLoc, Math.min(window.devicePixelRatio, 2));
    gl.uniform1f(this.timeLoc, (performance.now() - this.startTime) / 1000);

    // Build instance data
    const instances: number[] = [];

    // Render pits (background circles)
    state.pits.forEach((seedCount, pitIndex) => {
      const pos = this.pitPositions[pitIndex];
      if (!pos) return;

      const isStore = pitIndex === 6 || pitIndex === 13;
      const isHighlighted = this.hoveredPit === pitIndex && this.game.canPlay(pitIndex);

      // Pit background
      instances.push(
        pos.x, pos.y,
        pos.radius,
        isStore ? 0.42 : 0.29, isStore ? 0.26 : 0.17, isStore ? 0.15 : 0.10, // board colors
        0.0, // not a seed
        isHighlighted ? 1.0 : 0.0
      );
    });

    // Render seeds
    state.pits.forEach((seedCount, pitIndex) => {
      const pos = this.pitPositions[pitIndex];
      if (!pos || seedCount === 0) return;

      const isP1 = pitIndex <= 6;
      const baseColor = isP1 ? [0.8, 0.65, 0.1] : [0.55, 0.55, 0.55];
      const isStore = pitIndex === 6 || pitIndex === 13;
      const maxSeedsPerRow = isStore ? 8 : 4;
      const seedRadius = pos.radius * 0.12;

      for (let i = 0; i < seedCount; i++) {
        // Arrange seeds in a grid within the pit
        const row = Math.floor(i / maxSeedsPerRow);
        const col = i % maxSeedsPerRow;
        const offsetX = (col - (maxSeedsPerRow - 1) / 2) * seedRadius * 2.5;
        const offsetY = (row - Math.floor((seedCount - 1) / maxSeedsPerRow) / 2) * seedRadius * 2.5;

        // Add slight random variation for natural look
        const randomX = Math.sin(i * 13.7 + pitIndex) * seedRadius * 0.3;
        const randomY = Math.cos(i * 17.3 + pitIndex) * seedRadius * 0.3;

        instances.push(
          pos.x + offsetX + randomX,
          pos.y + offsetY + randomY,
          seedRadius,
          baseColor[0], baseColor[1], baseColor[2],
          i / seedCount,
          0.0
        );
      }
    });

    if (instances.length === 0) return;

    // Create buffer
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(instances), gl.DYNAMIC_DRAW);

    const stride = 8 * Float32Array.BYTES_PER_ELEMENT;

    // Setup attributes
    gl.enableVertexAttribArray(this.positionLoc);
    gl.vertexAttribPointer(this.positionLoc, 2, gl.FLOAT, false, stride, 0);

    gl.enableVertexAttribArray(this.radiusLoc);
    gl.vertexAttribPointer(this.radiusLoc, 1, gl.FLOAT, false, stride, 2 * Float32Array.BYTES_PER_ELEMENT);

    gl.enableVertexAttribArray(this.colorLoc);
    gl.vertexAttribPointer(this.colorLoc, 3, gl.FLOAT, false, stride, 3 * Float32Array.BYTES_PER_ELEMENT);

    gl.enableVertexAttribArray(this.seedOffsetLoc);
    gl.vertexAttribPointer(this.seedOffsetLoc, 1, gl.FLOAT, false, stride, 6 * Float32Array.BYTES_PER_ELEMENT);

    // Extra attribute for highlight (packed into the last float)
    // Actually we'll use the seedOffset for highlight info when radius is large (pit)
    // Simplified: we'll just draw pits first, then seeds

    gl.drawArrays(gl.POINTS, 0, instances.length / 8);
  }

  /** Convert screen coordinates to pit index, or -1 */
  screenToPit(screenX: number, screenY: number): number {
    // screenY is from top, but our positions are from top too
    for (let i = 0; i < this.pitPositions.length; i++) {
      const p = this.pitPositions[i];
      const dx = screenX - p.x;
      const dy = screenY - p.y;
      if (dx * dx + dy * dy < p.radius * p.radius) {
        return i;
      }
    }
    return -1;
  }

  private calculatePitPositions(): void {
    const w = this.canvasWidth;
    const h = this.canvasHeight;
    const margin = Math.min(w, h) * 0.08;
    const boardW = w - margin * 2;
    const boardH = h * 0.6;
    const pitRadius = Math.min(boardW / 8, boardH / 4) * 0.38;
    const storeW = pitRadius * 2.2;
    const storeH = boardH * 0.8;

    const startX = margin + storeW + (boardW - storeW * 2) / 7;
    const spacing = (boardW - storeW * 2) / 6;
    const centerY = h / 2;

    this.pitPositions = [];

    // P1 regular pits (bottom row): indices 0-5
    for (let i = 0; i < 6; i++) {
      this.pitPositions.push({
        x: startX + i * spacing,
        y: centerY + pitRadius * 1.2,
        radius: pitRadius
      });
    }

    // P1 store (right): index 6
    this.pitPositions.push({
      x: w - margin - storeW / 2,
      y: centerY,
      radius: storeW * 0.45
    });

    // P2 regular pits (top row, right to left): indices 7-12
    for (let i = 0; i < 6; i++) {
      this.pitPositions.push({
        x: startX + (5 - i) * spacing,
        y: centerY - pitRadius * 1.2,
        radius: pitRadius
      });
    }

    // P2 store (left): index 13
    this.pitPositions.push({
      x: margin + storeW / 2,
      y: centerY,
      radius: storeW * 0.45
    });
  }

  private compileShader(type: number, source: string): WebGLShader | null {
    const shader = this.gl.createShader(type);
    if (!shader) return null;
    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);
    if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
      console.error('Shader compile error:', this.gl.getShaderInfoLog(shader));
      this.gl.deleteShader(shader);
      return null;
    }
    return shader;
  }
}
