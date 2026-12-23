import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createFootballFieldTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 1152;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base grass
  ctx.fillStyle = '#5bb450';
  ctx.fillRect(0, 0, w, h);

  // Mowed stripes (running horizontally E-W like real Thai pitches)
  const stripeCount = 12;
  const stripeH = h / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#5ec252' : '#51ad49';
    ctx.fillRect(0, i * stripeH, w, stripeH);
  }

  // Subtle organic wear / sun variation patches
  for (let i = 0; i < 60; i++) {
    const px = ((i * 197) % w);
    const py = ((i * 313) % h);
    const r = 36 + (i % 5) * 22;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(134, 214, 96, 0.12)' : 'rgba(63, 128, 52, 0.1)');
    grad.addColorStop(1, 'rgba(90, 175, 80, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle goal mouth turf wear
  const drawWear = (cx: number, cy: number) => {
    const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, 90);
    g.addColorStop(0, 'rgba(166, 152, 92, 0.28)');
    g.addColorStop(1, 'rgba(90, 175, 80, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 90, 0, Math.PI * 2);
    ctx.fill();
  };
  drawWear(w / 2, 110);
  drawWear(w / 2, h - 110);

  // Crisp white pitch lines
  const padX = 72;
  const padY = 66;
  const fw = w - padX * 2;
  const fh = h - padY * 2;

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.strokeRect(padX, padY, fw, fh);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(padX, h / 2);
  ctx.lineTo(w - padX, h / 2);
  ctx.stroke();

  // Center circle & spot
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 118, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 12, 0, Math.PI * 2);
  ctx.fill();

  // Penalty areas
  const penW = fw * 0.56;
  const penH = 165;
  const goalW = fw * 0.28;
  const goalH = 62;

  // North penalty box
  ctx.strokeRect((w - penW) / 2, padY, penW, penH);
  ctx.strokeRect((w - goalW) / 2, padY, goalW, goalH);
  ctx.beginPath();
  ctx.arc(w / 2, padY + 125, 86, 0.22 * Math.PI, 0.78 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, padY + 125, 9, 0, Math.PI * 2);
  ctx.fill();

  // South penalty box
  ctx.strokeRect((w - penW) / 2, h - padY - penH, penW, penH);
  ctx.strokeRect((w - goalW) / 2, h - padY - goalH, goalW, goalH);
  ctx.beginPath();
  ctx.arc(w / 2, h - padY - 125, 86, 1.22 * Math.PI, 1.78 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, h - padY - 125, 9, 0, Math.PI * 2);
  ctx.fill();

  // Corner arcs
  const cr = 26;
  ctx.beginPath();
  ctx.arc(padX, padY, cr, 0, Math.PI * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w - padX, padY, cr, Math.PI * 0.5, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX, h - padY, cr, -Math.PI * 0.5, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w - padX, h - padY, cr, Math.PI, Math.PI * 1.5);
  ctx.stroke();

  return finalizeColorTexture(canvas, anisotropy);
}

export function createRoadTexture(
  anisotropy: number,
  orientation: 'ns' | 'ew'
): THREE.CanvasTexture {
  const w = orientation === 'ns' ? 256 : 512;
  const h = orientation === 'ns' ? 512 : 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#535b66';
  ctx.fillRect(0, 0, w, h);

  // Fine asphalt grain
  for (let i = 0; i < 1800; i++) {
    const x = (i * 73) % w;
    const y = (i * 139 + Math.floor(i / 5) * 19) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Edge solid white lines
  ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
  if (orientation === 'ns') {
    ctx.fillRect(16, 0, 7, h);
    ctx.fillRect(w - 23, 0, 7, h);
    // Dashed center yellow line
    ctx.fillStyle = '#facc15';
    for (let y = 16; y < h; y += 64) {
      ctx.fillRect(w / 2 - 4, y, 8, 34);
    }
  } else {
    ctx.fillRect(0, 16, w, 7);
    ctx.fillRect(0, h - 23, w, 7);
    ctx.fillStyle = '#facc15';
    for (let x = 16; x < w; x += 64) {
      ctx.fillRect(x, h / 2 - 4, 34, 8);
    }
  }

  return finalizeColorTexture(
    canvas,
    anisotropy,
    orientation === 'ns' ? 1 : 6,
    orientation === 'ns' ? 5 : 1
  );
}

export function createGrassGroundTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7ec868';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = (i * 97) % size;
    const y = (i * 151) % size;
    const r = 10 + (i % 7) * 6;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(148, 214, 108, 0.22)' : 'rgba(92, 166, 78, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas, anisotropy, 16, 16);
}

export function createDomeCourtTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Vibrant turquoise/teal multi-purpose court floor
  ctx.fillStyle = '#2d8fa3';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#3aa6b8';
  ctx.fillRect(46, 36, w - 92, h - 72);

  // Orange key paint zones
  ctx.fillStyle = '#e07a52';
  ctx.fillRect(46, h / 2 - 72, 140, 144);
  ctx.fillRect(w - 186, h / 2 - 72, 140, 144);

  // White court markings
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 8;
  ctx.strokeRect(46, 36, w - 92, h - 72);

  ctx.beginPath();
  ctx.moveTo(w / 2, 36);
  ctx.lineTo(w / 2, h - 36);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 68, 0, Math.PI * 2);
  ctx.stroke();

  // Three-point arcs
  ctx.beginPath();
  ctx.arc(98, h / 2, 155, -0.46 * Math.PI, 0.46 * Math.PI);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w - 98, h / 2, 155, 0.54 * Math.PI, 1.46 * Math.PI);
  ctx.stroke();

  return finalizeColorTexture(canvas, anisotropy);
}

export function createThaiFlagTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 340;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const stripe = h / 6;
  ctx.fillStyle = '#d42c2c';
  ctx.fillRect(0, 0, w, stripe);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, stripe, w, stripe);
  ctx.fillStyle = '#1f3673';
  ctx.fillRect(0, stripe * 2, w, stripe * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, stripe * 4, w, stripe);
  ctx.fillStyle = '#d42c2c';
  ctx.fillRect(0, stripe * 5, w, stripe);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createSchoolSignTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Elegant pink-blue-cream Thai school signboard
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#fdf2f8');
  bg.addColorStop(0.5, '#ffffff');
  bg.addColorStop(1, '#eff6ff');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Border frame
  ctx.strokeStyle = '#db2777';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 5;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  // Emblem circle on left
  const ex = 128;
  const ey = h / 2;
  ctx.fillStyle = '#1e40af';
  ctx.beginPath();
  ctx.arc(ex, ey, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 44px "Kanit", "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ส.ว.', ex, ey + 2);

  // Thai School Name
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 72px "Kanit", "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('โรงเรียนสามพรานวิทยา', 216, h / 2 - 18);

  // Subtitle
  ctx.fillStyle = '#be185d';
  ctx.font = '600 30px "Kanit", "Noto Sans Thai", sans-serif';
  ctx.fillText('SAMPRAN WITTAYA SCHOOL · นครปฐม', 220, h / 2 + 48);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createGateArchTexture(anisotropy: number, text: string): THREE.CanvasTexture {
  const w = 1024;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#ec4899';
  ctx.fillRect(0, h - 18, w, 18);
  ctx.fillRect(0, 0, w, 12);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 58px "Kanit", "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 2);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createBuildingSignTexture(
  anisotropy: number,
  text: string,
  bgColor = '#1e3a8a',
  borderColor = '#f59e0b',
  textColor = '#ffffff'
): THREE.CanvasTexture {
  const w = 1024;
  const h = 168;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  ctx.fillStyle = textColor;
  ctx.font = '700 72px "Kanit", "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 4);

  return finalizeColorTexture(canvas, anisotropy);
}

export function createGlowPoolTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 222, 138, 0.92)');
  grad.addColorStop(0.38, 'rgba(255, 200, 96, 0.42)');
  grad.addColorStop(0.72, 'rgba(255, 185, 80, 0.1)');
  grad.addColorStop(1, 'rgba(255, 185, 80, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createPavedPlazaTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7dfd3';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(148, 134, 118, 0.25)';
  ctx.lineWidth = 2;
  const step = 32;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      if ((x / step + y / step) % 2 === 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
    }
  }

  return finalizeColorTexture(canvas, anisotropy, 6, 6);
}
