import { Injectable, inject } from '@angular/core';
import { BantumiGameService } from './bantumi-game.service';

const VERTEX_SHADER = `
  attribute vec2 a_position;
  attribute float a_radius;
  attribute vec3 a_color;
  attribute float a_shapeType; // 0 = pit, 1 = seed, 2 = store
  attribute float a_highlight;

  varying vec3 v_color;
  varying float v_shapeType;
  varying float v_highlight;
  varying float v_aspect;

  uniform vec2 u_resolution;
  uniform float u_seedScale;

  void main() {
    v_color = a_color;
    v_shapeType = a_shapeType;
    v_highlight = a_highlight;

    // Stores are tall ovals (aspect = 1.7), everything else is circular
    v_aspect = (a_shapeType > 1.5) ? 1.7 : 1.0;

    vec2 clipSpace = ((a_position / u_resolution) * 2.0) - 1.0;
    clipSpace.y = -clipSpace.y;

    gl_Position = vec4(clipSpace, 0.0, 1.0);

    // Point sprite must be large enough for the tallest dimension
    float sizeScale = max(1.0, v_aspect);
    gl_PointSize = a_radius * 2.0 * u_seedScale * sizeScale;
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;

  varying vec3 v_color;
  varying float v_shapeType;
  varying float v_highlight;
  varying float v_aspect;

  uniform float u_time;

  void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);

    // Apply aspect ratio to create oval shapes for stores
    float dist = length(vec2(coord.x * v_aspect, coord.y));

    if (dist > 0.5) discard;

    vec3 color = v_color;
    float alpha = 1.0;

    if (v_shapeType > 0.5 && v_shapeType < 1.5) {
      // ===== SEED =====
      // Bright, minimal shading so it pops against dark pits
      float shading = 0.92 - dist * 0.12;
      color *= shading;

      // Small polished highlight
      vec2 lightDir = normalize(vec2(-0.3, -0.3));
      float specular = pow(max(0.0, dot(normalize(vec3(coord, 0.5)), vec3(lightDir, 1.0))), 20.0);
      color += vec3(1.0) * specular * 0.4;

      alpha = 1.0 - smoothstep(0.42, 0.5, dist);
    } else {
      // ===== PIT / STORE =====
      // Dark bowl: deeper in center, subtle rim
      float bowl = 0.65 + dist * 0.55;
      color *= bowl;

      // Soft rim light
      float rim = smoothstep(0.30, 0.48, dist) * 0.12;
      color += vec3(rim);

      // Inner shadow ring for depth
      float innerRing = smoothstep(0.15, 0.30, dist) * smoothstep(0.45, 0.30, dist) * 0.08;
      color -= vec3(innerRing);

      // Hover glow
      if (v_highlight > 0.5) {
        float pulse = sin(u_time * 3.0) * 0.06 + 0.94;
        color *= pulse;
        color += vec3(0.18, 0.14, 0.08) * (1.0 - dist * 2.0);
      }

      alpha = 1.0 - smoothstep(0.44, 0.5, dist);
    }

    gl_FragColor = vec4(color, alpha);
  }
`;

interface FlyingSeed {
  x: number;
  y: number;
  color: [number, number, number];
  radius: number;
}

interface AnimationState {
  preMovePits: number[];
  steps: number[];
  captures: number[];
  startTime: number;
  hopDuration: number;
}

@Injectable({ providedIn: 'root' })
export class WebGLRendererService {
  private game = inject(BantumiGameService);

  private gl!: WebGLRenderingContext;
  private program!: WebGLProgram;
  private positionLoc!: number;
  private radiusLoc!: number;
  private colorLoc!: number;
  private shapeTypeLoc!: number;
  private highlightLoc!: number;
  private resolutionLoc!: WebGLUniformLocation | null;
  private seedScaleLoc!: WebGLUniformLocation | null;
  private timeLoc!: WebGLUniformLocation | null;

  private canvasWidth = 0;
  private canvasHeight = 0;
  private startTime = performance.now();

  private pitPositions: { x: number; y: number; radius: number }[] = [];
  private hoveredPit: number = -1;
  private animation: AnimationState | null = null;
  private onAnimationComplete: (() => void) | null = null;

  // Dice-like cluster patterns for seed counts 1-12
  private static readonly SEED_PATTERNS: Record<number, [number, number][]> = {
    1: [[0, 0]],
    2: [[-0.6, -0.6], [0.6, 0.6]],
    3: [[-0.6, -0.6], [0, 0], [0.6, 0.6]],
    4: [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]],
    5: [[-0.6, -0.6], [0.6, -0.6], [0, 0], [-0.6, 0.6], [0.6, 0.6]],
    6: [[-0.6, -0.55], [0.6, -0.55], [-0.6, 0.55], [0.6, 0.55], [-0.6, 0], [0.6, 0]],
    7: [[-0.6, -0.6], [0.6, -0.6], [0, 0], [-0.6, 0.6], [0.6, 0.6], [0, -0.6], [0, 0.6]],
    8: [[-0.6, -0.6], [0.6, -0.6], [0, -0.35], [-0.6, 0.6], [0.6, 0.6], [0, 0.35], [-0.35, 0], [0.35, 0]],
    9: [[-0.6, -0.6], [0.6, -0.6], [0, -0.6], [-0.6, 0.6], [0.6, 0.6], [0, 0.6], [-0.6, 0], [0.6, 0], [0, 0]],
    10: [[-0.6, -0.6], [0.6, -0.6], [-0.3, -0.6], [0.3, -0.6], [-0.6, 0.6], [0.6, 0.6], [-0.3, 0.6], [0.3, 0.6], [-0.6, 0], [0.6, 0]],
    11: [[-0.6, -0.6], [0.6, -0.6], [-0.3, -0.6], [0.3, -0.6], [0, -0.3], [-0.6, 0.6], [0.6, 0.6], [-0.3, 0.6], [0.3, 0.6], [0, 0.3], [0, 0]],
    12: [[-0.6, -0.6], [0.6, -0.6], [-0.3, -0.6], [0.3, -0.6], [-0.6, 0], [0.6, 0], [-0.6, 0.6], [0.6, 0.6], [-0.3, 0.6], [0.3, 0.6], [-0.3, 0], [0.3, 0]],
  };

  init(canvas: HTMLCanvasElement): boolean {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) return false;
    this.gl = gl;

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

    this.positionLoc = gl.getAttribLocation(this.program, 'a_position');
    this.radiusLoc = gl.getAttribLocation(this.program, 'a_radius');
    this.colorLoc = gl.getAttribLocation(this.program, 'a_color');
    this.shapeTypeLoc = gl.getAttribLocation(this.program, 'a_shapeType');
    this.highlightLoc = gl.getAttribLocation(this.program, 'a_highlight');
    this.resolutionLoc = gl.getUniformLocation(this.program, 'u_resolution');
    this.seedScaleLoc = gl.getUniformLocation(this.program, 'u_seedScale');
    this.timeLoc = gl.getUniformLocation(this.program, 'u_time');

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    this.resize(canvas);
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

  startSowAnimation(preMovePits: number[], steps: number[], captures: number[], onComplete?: () => void): void {
    this.animation = {
      preMovePits,
      steps,
      captures,
      startTime: performance.now(),
      hopDuration: 350
    };
    this.onAnimationComplete = onComplete || null;
  }

  private easeInOut(t: number): number {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  private getSeedClusterOffset(index: number, total: number, radius: number): { x: number; y: number } {
    if (total === 0) return { x: 0, y: 0 };

    const pattern = WebGLRendererService.SEED_PATTERNS[total];
    if (pattern && index < pattern.length) {
      const [px, py] = pattern[index];
      const jitter = 0.08;
      const jx = Math.sin(index * 17.7 + total * 3.1) * jitter;
      const jy = Math.cos(index * 23.3 + total * 5.7) * jitter;
      return {
        x: (px + jx) * radius * 2.0,
        y: (py + jy) * radius * 2.0
      };
    }

    const rings = [6, 12, 18, 24, 30];
    let ring = 0;
    let seedsSoFar = 1;
    while (ring < rings.length && index >= seedsSoFar + rings[ring]) {
      seedsSoFar += rings[ring];
      ring++;
    }

    const idxInRing = index - seedsSoFar;
    const goldenAngle = 2.39996;
    const angle = idxInRing * goldenAngle;
    const ringRadius = (ring + 1) * radius * 1.5;

    return {
      x: Math.cos(angle) * ringRadius,
      y: Math.sin(angle) * ringRadius
    };
  }

  private computeVisualState(): { pits: number[]; flying: FlyingSeed[] } {
    const gameState = this.game.state();
    if (!this.animation) {
      return { pits: gameState.pits, flying: [] };
    }

    const { preMovePits, steps, captures, startTime, hopDuration } = this.animation;
    const numSeeds = steps.length - 1;
    const sowDuration = numSeeds * hopDuration;
    const elapsed = performance.now() - startTime;
    const isP1 = steps[0] <= 6;
    const baseColor: [number, number, number] = isP1 ? [0.98, 0.88, 0.18] : [0.92, 0.92, 0.96];

    if (elapsed < sowDuration) {
      // ===== SOW PHASE: seeds travel as a cluster, dropping one per pit =====
      const H = Math.floor(elapsed / hopDuration);
      const progress = (elapsed % hopDuration) / hopDuration;

      const visualPits = [...preMovePits];
      visualPits[steps[0]] = 0; // source emptied

      for (let h = 1; h <= H; h++) {
        visualPits[steps[h]]++;
      }

      const flying: FlyingSeed[] = [];
      const carrying = numSeeds - H;

      if (carrying > 0 && H < steps.length - 1) {
        const fromPos = this.pitPositions[steps[H]];
        const toPos = this.pitPositions[steps[H + 1]];

        if (fromPos && toPos) {
          const eased = this.easeInOut(progress);
          const handX = fromPos.x + (toPos.x - fromPos.x) * eased;
          const handY = fromPos.y + (toPos.y - fromPos.y) * eased;

          const seedRadius = fromPos.radius * 0.14;
          const clusterSpread = seedRadius * 2.8;

          for (let i = 0; i < carrying; i++) {
            const angle = i * 2.39996 + H * 1.7;
            const dist = Math.sqrt(i / Math.max(carrying, 1)) * clusterSpread;
            flying.push({
              x: handX + Math.cos(angle) * dist,
              y: handY + Math.sin(angle) * dist,
              color: baseColor,
              radius: seedRadius * 1.1
            });
          }
        }
      }

      return { pits: visualPits, flying };
    }

    // ===== CAPTURE PHASE (optional) =====
    const captureDuration = 500;
    if (elapsed < sowDuration + captureDuration && captures.length > 0) {
      const capElapsed = elapsed - sowDuration;
      const capProgress = Math.min(capElapsed / captureDuration, 1.0);
      const eased = this.easeInOut(capProgress);

      // Build post-sow state
      const visualPits = [...preMovePits];
      visualPits[steps[0]] = 0;
      for (let h = 1; h < steps.length; h++) {
        visualPits[steps[h]]++;
      }

      const lastPit = captures[0];
      const oppositePit = captures[1];
      const storeIndex = isP1 ? 6 : 13;

      // Remember how many seeds we're capturing before zeroing
      const seedsFromOpposite = visualPits[oppositePit];
      const totalCaptures = 1 + seedsFromOpposite;

      // Update visual counts (seeds are in transit)
      visualPits[lastPit]--;
      visualPits[oppositePit] = 0;

      const flying: FlyingSeed[] = [];
      const fromLast = this.pitPositions[lastPit];
      const fromOpp = this.pitPositions[oppositePit];
      const toStore = this.pitPositions[storeIndex];

      if (fromLast && fromOpp && toStore) {
        const seedRadius = fromLast.radius * 0.14;

        // Seed from lastPit
        flying.push({
          x: fromLast.x + (toStore.x - fromLast.x) * eased,
          y: fromLast.y + (toStore.y - fromLast.y) * eased,
          color: baseColor,
          radius: seedRadius * 1.1
        });

        // Seeds from oppositePit (spread out for visual clarity)
        for (let i = 0; i < seedsFromOpposite; i++) {
          const angle = i * 2.39996 + 4.0;
          const spread = seedRadius * 1.8;
          const startX = fromOpp.x + Math.cos(angle) * spread;
          const startY = fromOpp.y + Math.sin(angle) * spread;
          flying.push({
            x: startX + (toStore.x - startX) * eased,
            y: startY + (toStore.y - startY) * eased,
            color: baseColor,
            radius: seedRadius * 1.1
          });
        }
      }

      return { pits: visualPits, flying };
    }

    // Animation complete
    this.animation = null;
    this.game.setAnimating(false);
    if (this.onAnimationComplete) {
      this.onAnimationComplete();
      this.onAnimationComplete = null;
    }
    return { pits: gameState.pits, flying: [] };
  }

  render(): void {
    const gl = this.gl;
    const { pits: visualPits, flying } = this.computeVisualState();

    // Dark background
    gl.clearColor(0.102, 0.071, 0.043, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this.program);

    gl.uniform2f(this.resolutionLoc, this.canvasWidth, this.canvasHeight);
    gl.uniform1f(this.seedScaleLoc, Math.min(window.devicePixelRatio, 2));
    gl.uniform1f(this.timeLoc, (performance.now() - this.startTime) / 1000);

    const instances: number[] = [];

    // === PIT BACKGROUNDS ===
    visualPits.forEach((seedCount, pitIndex) => {
      const pos = this.pitPositions[pitIndex];
      if (!pos) return;

      const isStore = pitIndex === 6 || pitIndex === 13;
      const isHighlighted = this.hoveredPit === pitIndex && this.game.canPlay(pitIndex);

      const r = isStore ? 0.28 : 0.22;
      const g = isStore ? 0.18 : 0.14;
      const b = isStore ? 0.11 : 0.09;

      instances.push(
        pos.x, pos.y,
        pos.radius,
        r, g, b,
        isStore ? 2.0 : 0.0,
        isHighlighted ? 1.0 : 0.0
      );
    });

    // === STATIC SEEDS ===
    visualPits.forEach((seedCount, pitIndex) => {
      const pos = this.pitPositions[pitIndex];
      if (!pos || seedCount === 0) return;

      const isP1 = pitIndex <= 6;
      const baseColor = isP1 ? [0.98, 0.88, 0.18] : [0.92, 0.92, 0.96];
      const seedRadius = pos.radius * 0.14;

      for (let i = 0; i < seedCount; i++) {
        const offset = this.getSeedClusterOffset(i, seedCount, seedRadius);
        instances.push(
          pos.x + offset.x,
          pos.y + offset.y,
          seedRadius,
          baseColor[0], baseColor[1], baseColor[2],
          1.0,
          0.0
        );
      }
    });

    // === FLYING SEEDS (animation) ===
    for (const seed of flying) {
      instances.push(
        seed.x, seed.y,
        seed.radius,
        seed.color[0], seed.color[1], seed.color[2],
        1.0,
        0.0
      );
    }

    if (instances.length === 0) return;

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(instances), gl.DYNAMIC_DRAW);

    const stride = 8 * Float32Array.BYTES_PER_ELEMENT;

    gl.enableVertexAttribArray(this.positionLoc);
    gl.vertexAttribPointer(this.positionLoc, 2, gl.FLOAT, false, stride, 0);

    gl.enableVertexAttribArray(this.radiusLoc);
    gl.vertexAttribPointer(this.radiusLoc, 1, gl.FLOAT, false, stride, 2 * Float32Array.BYTES_PER_ELEMENT);

    gl.enableVertexAttribArray(this.colorLoc);
    gl.vertexAttribPointer(this.colorLoc, 3, gl.FLOAT, false, stride, 3 * Float32Array.BYTES_PER_ELEMENT);

    gl.enableVertexAttribArray(this.shapeTypeLoc);
    gl.vertexAttribPointer(this.shapeTypeLoc, 1, gl.FLOAT, false, stride, 6 * Float32Array.BYTES_PER_ELEMENT);

    gl.enableVertexAttribArray(this.highlightLoc);
    gl.vertexAttribPointer(this.highlightLoc, 1, gl.FLOAT, false, stride, 7 * Float32Array.BYTES_PER_ELEMENT);

    gl.drawArrays(gl.POINTS, 0, instances.length / 8);
  }

  screenToPit(screenX: number, screenY: number): number {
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
    const margin = Math.min(w, h) * 0.12;
    const availableW = w - margin * 2;
    const boardH = h * 0.55;

    // Store width relative to pit radius (smaller than before to prevent clipping)
    const storeWRatio = 2.8;
    // pitRadius must leave room for stores + 6 evenly-spaced pits
    // Constraint: margin >= storeW/2 * 0.7  (point sprite overshoot on high-DPI)
    // So: pitRadius <= margin / (storeWRatio * 0.35) = margin / 0.98
    const pitRadius = Math.min(availableW / 10, boardH / 3.8) * 0.42;

    const storeW = pitRadius * storeWRatio;
    const storeRadius = storeW * 0.5;

    // 6 equal segments between the inner edges of the two stores
    const regularPitAreaW = availableW - storeW * 2;
    const spacing = regularPitAreaW / 6;
    const startX = margin + storeW + spacing / 2;
    const centerY = h / 2;

    this.pitPositions = [];

    // P1 regular pits (bottom row): indices 0-5
    for (let i = 0; i < 6; i++) {
      this.pitPositions.push({
        x: startX + i * spacing,
        y: centerY + pitRadius * 1.15,
        radius: pitRadius
      });
    }

    // P1 store (right): index 6
    this.pitPositions.push({
      x: w - margin - storeW / 2,
      y: centerY,
      radius: storeRadius
    });

    // P2 regular pits (top row, right to left): indices 7-12
    for (let i = 0; i < 6; i++) {
      this.pitPositions.push({
        x: startX + (5 - i) * spacing,
        y: centerY - pitRadius * 1.15,
        radius: pitRadius
      });
    }

    // P2 store (left): index 13
    this.pitPositions.push({
      x: margin + storeW / 2,
      y: centerY,
      radius: storeRadius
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
