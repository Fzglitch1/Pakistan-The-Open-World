import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createTruckArtTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Rich emerald base
  ctx.fillStyle = '#065f46';
  ctx.fillRect(0, 0, 512, 256);

  // Warm marigold & crimson borders
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillRect(0, 234, 512, 22);

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 22, 512, 12);
  ctx.fillRect(0, 222, 512, 12);

  // Scalloped arches & floral medallions (Phool Patti motifs)
  const colors = ['#fbbf24', '#ef4444', '#38bdf8', '#f472b6', '#ffffff'];
  for (let i = 0; i < 6; i++) {
    const cx = 44 + i * 84;
    const cy = 128;

    // Outer lotus petals
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      ctx.fillStyle = colors[(i + p) % colors.length];
      ctx.beginPath();
      ctx.ellipse(
        cx + Math.cos(a) * 26,
        cy + Math.sin(a) * 26,
        14,
        7,
        a,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    // Center medallion
    ctx.fillStyle = '#047857';
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Border diamond dots
  for (let x = 16; x < 512; x += 24) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, 11, 4, 0, Math.PI * 2);
    ctx.arc(x, 245, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas, 1, 1, maxAnisotropy);
}

export function createAjrakTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Deep crimson & indigo Sindhi Ajrak palette
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(0, 0, 256, 256);

  const step = 64;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const cx = x + step / 2;
      const cy = y + step / 2;

      // Indigo diamond
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      ctx.moveTo(cx, y + 4);
      ctx.lineTo(x + step - 4, cy);
      ctx.lineTo(cx, y + step - 4);
      ctx.lineTo(x + 4, cy);
      ctx.closePath();
      ctx.fill();

      // White block-print star
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeColorTexture(canvas, 3, 3, maxAnisotropy);
}

export function createSandstoneTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9a4332';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle brick courses + white marble inlay trim
  ctx.strokeStyle = 'rgba(255, 240, 225, 0.28)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();

    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }

  // Subtle grain
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(40,12,6,0.08)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }

  return finalizeColorTexture(canvas, 2, 2, maxAnisotropy);
}

export function createAsphaltTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2d3136';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  // Edge white lines
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(8, 0, 6, 256);
  ctx.fillRect(242, 0, 6, 256);

  // Center dashed yellow highway line
  ctx.fillStyle = '#facc15';
  for (let y = 12; y < 256; y += 64) {
    ctx.fillRect(125, y, 6, 34);
  }

  return finalizeColorTexture(canvas, 1, 24, maxAnisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
