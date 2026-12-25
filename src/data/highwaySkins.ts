import type { HighwaySkinDef } from '../types/music';

/**
 * 30 estilos oficiais da esteira E-RO TILES (ERROSTUDIOS):
 * - 01 a 05: imagens anexadas diretamente com rolagem vertical contínua (seamless scroll).
 * - 06: Branco Clássico E-RO original.
 * - 07 a 30: texturas ricas ilustradas em alta definição geradas proceduralmente em Canvas.
 */
export const HIGHWAY_SKINS: HighwaySkinDef[] = [
  { id: 'skin-01-lapide', number: 1, name: 'Lápide em Chamas', kind: 'image', isDark: true, imageUrl: '/assets/aistudio/_0004_GH1_PS2-Grim_ece002ef.png', previewBg: 'linear-gradient(180deg,#5b2509,#1f0d05)' },
  { id: 'skin-02-cranios', number: 2, name: 'Crânios Tribais', kind: 'image', isDark: true, imageUrl: '/assets/aistudio/Guitar_Hero_Metallica_Flaming_skulls_068c5efb.png', previewBg: 'linear-gradient(180deg,#3d1a10,#150805)' },
  { id: 'skin-03-espectro', number: 3, name: 'Espectro Sombrio', kind: 'image', isDark: true, imageUrl: '/assets/aistudio/Guitar_Hero_Metallica_Kirk_a9613895.png', previewBg: 'linear-gradient(180deg,#333b22,#14180c)' },
  { id: 'skin-04-boombox', number: 4, name: 'Boombox Street Art', kind: 'image', isDark: true, imageUrl: '/assets/aistudio/_0001_GHA_PS2-Run_79b9c307.png', previewBg: 'linear-gradient(180deg,#8b1b1e,#3f0c0e)' },
  { id: 'skin-05-hotrod', number: 5, name: 'Hot Rod Infernal', kind: 'image', isDark: true, imageUrl: '/assets/aistudio/_0006_GHA_PC-BradW_473ca7b5.png', previewBg: 'linear-gradient(180deg,#643820,#1c0f09)' },
  { id: 'skin-06-classic', number: 6, name: 'Branco Clássico E-RO', kind: 'classic', isDark: false, previewBg: 'linear-gradient(180deg,#f8fafc,#e2e8f0)' },
  { id: 'skin-07-asfalto', number: 7, name: 'Asfalto Noturno Neon', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#0f172a,#020617)' },
  { id: 'skin-08-marmore', number: 8, name: 'Mármore Dourado', kind: 'procedural', isDark: false, previewBg: 'linear-gradient(180deg,#f8fafc,#fef3c7)' },
  { id: 'skin-09-magma', number: 9, name: 'Magma Vulcânico', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#450a0a,#ea580c)' },
  { id: 'skin-10-gelo', number: 10, name: 'Gelo Glacial', kind: 'procedural', isDark: false, previewBg: 'linear-gradient(180deg,#e0f2fe,#7dd3fc)' },
  { id: 'skin-11-circuitos', number: 11, name: 'Circuitos Cyberpunk', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#1e1b4b,#0284c7)' },
  { id: 'skin-12-grafite', number: 12, name: 'Grafite Urbano Azul', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#1e3a8a,#0d9488)' },
  { id: 'skin-13-tigre', number: 13, name: 'Tigre & Relâmpagos', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#f97316,#451a03)' },
  { id: 'skin-14-madeira', number: 14, name: 'Madeira Rock Vintage', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#5c3a21,#2b180a)' },
  { id: 'skin-15-xadrez', number: 15, name: 'Xadrez de Corrida', kind: 'procedural', isDark: false, previewBg: 'linear-gradient(180deg,#ffffff,#cbd5e1)' },
  { id: 'skin-16-galaxia', number: 16, name: 'Galáxia Nebulosa', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#3b0764,#1e3a8a)' },
  { id: 'skin-17-carbono', number: 17, name: 'Fibra de Carbono Gold', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#1f2937,#09090b)' },
  { id: 'skin-18-synthwave', number: 18, name: 'Grade Synthwave Retro', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#4c1d95,#be185d)' },
  { id: 'skin-19-areia', number: 19, name: 'Areia Dourada / Deserto', kind: 'procedural', isDark: false, previewBg: 'linear-gradient(180deg,#fef3c7,#d97706)' },
  { id: 'skin-20-camo', number: 20, name: 'Camuflagem Urbana Tática', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#3f4a3c,#181c17)' },
  { id: 'skin-21-chamas-azuis', number: 21, name: 'Chamas Azuis', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#0c4a6e,#0284c7)' },
  { id: 'skin-22-vidro', number: 22, name: 'Vidro Espelhado Prata', kind: 'procedural', isDark: false, previewBg: 'linear-gradient(180deg,#f1f5f9,#94a3b8)' },
  { id: 'skin-23-toxico', number: 23, name: 'Tóxico Radioativo', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#18181b,#65a30d)' },
  { id: 'skin-24-tempestade', number: 24, name: 'Tempestade Elétrica', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#1e3a5f,#0f172a)' },
  { id: 'skin-25-led', number: 25, name: 'Painel LED de Show', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#090d1e,#1e293b)' },
  { id: 'skin-26-aco', number: 26, name: 'Aço Escovado Industrial', kind: 'procedural', isDark: false, previewBg: 'linear-gradient(180deg,#e2e8f0,#64748b)' },
  { id: 'skin-27-samurai', number: 27, name: 'Samurai Carmesim', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#991b1b,#450a0a)' },
  { id: 'skin-28-prism', number: 28, name: 'Laser Prismático', kind: 'procedural', isDark: false, previewBg: 'linear-gradient(180deg,#f5f3ff,#e0f2fe)' },
  { id: 'skin-29-gotico', number: 29, name: 'Cemitério Gótico Prata', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#64748b,#1e293b)' },
  { id: 'skin-30-ouro-real', number: 30, name: 'Ouro Real E-RO VIP', kind: 'procedural', isDark: true, previewBg: 'linear-gradient(180deg,#1c1917,#78350f)' },
];

export function getHighwaySkinById(id: string): HighwaySkinDef {
  return HIGHWAY_SKINS.find((s) => s.id === id) ?? HIGHWAY_SKINS[5]; // Default: 06 Branco Clássico E-RO
}

const proceduralCache = new Map<string, HTMLCanvasElement>();

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Draw helper wrapping vertically so patterns tile seamlessly across y = 0..H */
function drawWrapped(
  ctx: CanvasRenderingContext2D,
  H: number,
  fn: (offsetY: number) => void
) {
  fn(0);
  fn(-H);
  fn(H);
}

/**
 * Gera uma textura procedural de alta definição (256x512) perfeitamente repetível na vertical
 * para os estilos 07 a 30 da esteira.
 */
export function getProceduralSkinCanvas(skinId: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cached = proceduralCache.get(skinId);
  if (cached) return cached;

  const W = 256;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const rng = seededRand(
    skinId.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)
  );

  switch (skinId) {
    case 'skin-07-asfalto': {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 2400; i++) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.28)';
        ctx.fillRect(rng() * W, rng() * H, 2, 2);
      }
      drawWrapped(ctx, H, (oy) => {
        const g1 = ctx.createLinearGradient(0, oy + 60, W, oy + 200);
        g1.addColorStop(0, 'rgba(6,182,212,0)');
        g1.addColorStop(0.5, 'rgba(34,211,238,0.34)');
        g1.addColorStop(1, 'rgba(6,182,212,0)');
        ctx.fillStyle = g1;
        ctx.fillRect(0, oy + 40, W, 140);

        const g2 = ctx.createLinearGradient(0, oy + 310, W, oy + 440);
        g2.addColorStop(0, 'rgba(236,72,153,0)');
        g2.addColorStop(0.5, 'rgba(236,72,153,0.32)');
        g2.addColorStop(1, 'rgba(236,72,153,0)');
        ctx.fillStyle = g2;
        ctx.fillRect(0, oy + 290, W, 140);
      });
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 4;
      for (let y = 0; y < H; y += 64) {
        ctx.beginPath();
        ctx.moveTo(W * 0.5, y);
        ctx.lineTo(W * 0.5, y + 32);
        ctx.stroke();
      }
      break;
    }

    case 'skin-08-marmore': {
      const bg = ctx.createLinearGradient(0, 0, W, 0);
      bg.addColorStop(0, '#f1f5f9');
      bg.addColorStop(0.5, '#ffffff');
      bg.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      for (let v = 0; v < 14; v++) {
        const startX = rng() * W;
        const startY = rng() * H;
        drawWrapped(ctx, H, (oy) => {
          ctx.beginPath();
          ctx.moveTo(startX, startY + oy);
          let cx = startX;
          let cy = startY + oy;
          for (let s = 0; s < 6; s++) {
            cx += (rng() - 0.5) * 85;
            cy += 42;
            ctx.quadraticCurveTo(cx + (rng() - 0.5) * 30, cy - 20, cx, cy);
          }
          ctx.strokeStyle = v % 2 === 0 ? 'rgba(202,138,4,0.48)' : 'rgba(250,204,21,0.34)';
          ctx.lineWidth = v % 3 === 0 ? 4 : 2;
          ctx.stroke();
        });
      }
      break;
    }

    case 'skin-09-magma': {
      ctx.fillStyle = '#1f0b0b';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 48; i++) {
        const x = rng() * W;
        const y = rng() * H;
        const r = 18 + rng() * 34;
        drawWrapped(ctx, H, (oy) => {
          ctx.fillStyle = '#2b1010';
          ctx.beginPath();
          ctx.arc(x, y + oy, r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      for (let c = 0; c < 18; c++) {
        const x0 = rng() * W;
        const y0 = rng() * H;
        drawWrapped(ctx, H, (oy) => {
          ctx.beginPath();
          ctx.moveTo(x0, y0 + oy);
          let x = x0;
          let y = y0 + oy;
          for (let s = 0; s < 6; s++) {
            x += (rng() - 0.5) * 70;
            y += 38;
            ctx.lineTo(x, y);
          }
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2;
          ctx.stroke();
        });
      }
      break;
    }

    case 'skin-10-gelo': {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#bae6fd');
      bg.addColorStop(0.5, '#e0f2fe');
      bg.addColorStop(1, '#bae6fd');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 24; i++) {
        const x = rng() * W;
        const y = rng() * H;
        const sz = 25 + rng() * 55;
        drawWrapped(ctx, H, (oy) => {
          ctx.fillStyle = `rgba(255,255,255,${0.25 + rng() * 0.25})`;
          ctx.beginPath();
          ctx.moveTo(x, y + oy - sz * 0.5);
          ctx.lineTo(x + sz * 0.6, y + oy + sz * 0.2);
          ctx.lineTo(x - sz * 0.4, y + oy + sz * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.75)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        });
      }
      break;
    }

    case 'skin-11-circuitos': {
      ctx.fillStyle = '#090f29';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 28; i++) {
        const x = Math.floor(rng() * 16) * 16;
        const y = Math.floor(rng() * 32) * 16;
        const len = 48 + Math.floor(rng() * 4) * 32;
        const color = i % 3 === 0 ? '#a855f7' : '#38bdf8';
        drawWrapped(ctx, H, (oy) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(x, y + oy);
          ctx.lineTo(x, y + oy + len * 0.5);
          ctx.lineTo(x + (i % 2 === 0 ? 16 : -16), y + oy + len * 0.5 + 16);
          ctx.lineTo(x + (i % 2 === 0 ? 16 : -16), y + oy + len);
          ctx.stroke();
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.arc(x, y + oy, 3.5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      break;
    }

    case 'skin-12-grafite': {
      ctx.fillStyle = '#0f2557';
      ctx.fillRect(0, 0, W, H);
      const colors = ['#0284c7', '#14b8a6', '#38bdf8', '#f8fafc', '#1e3a8a'];
      for (let i = 0; i < 42; i++) {
        const x = rng() * W;
        const y = rng() * H;
        const r = 18 + rng() * 52;
        const col = colors[i % colors.length];
        drawWrapped(ctx, H, (oy) => {
          ctx.fillStyle = col;
          ctx.globalAlpha = col === '#f8fafc' ? 0.25 : 0.45;
          ctx.beginPath();
          ctx.ellipse(x, y + oy, r, r * 0.55, rng() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'skin-13-tigre': {
      const bg = ctx.createLinearGradient(0, 0, W, 0);
      bg.addColorStop(0, '#c2410c');
      bg.addColorStop(0.5, '#f97316');
      bg.addColorStop(1, '#ea580c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 64) {
        drawWrapped(ctx, H, (oy) => {
          ctx.fillStyle = '#1c0f06';
          ctx.beginPath();
          ctx.moveTo(0, y + oy);
          ctx.quadraticCurveTo(W * 0.45, y + oy + 26, W * 0.72, y + oy + 8);
          ctx.lineTo(W * 0.72, y + oy + 24);
          ctx.quadraticCurveTo(W * 0.4, y + oy + 44, 0, y + oy + 22);
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(W, y + oy + 32);
          ctx.quadraticCurveTo(W * 0.55, y + oy + 52, W * 0.28, y + oy + 38);
          ctx.lineTo(W * 0.28, y + oy + 54);
          ctx.quadraticCurveTo(W * 0.58, y + oy + 68, W, y + oy + 50);
          ctx.closePath();
          ctx.fill();
        });
      }
      // White lightning streaks
      drawWrapped(ctx, H, (oy) => {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#fef08a';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(W * 0.5, oy + 10);
        ctx.lineTo(W * 0.38, oy + 130);
        ctx.lineTo(W * 0.62, oy + 240);
        ctx.lineTo(W * 0.42, oy + 370);
        ctx.lineTo(W * 0.5, oy + 522);
        ctx.stroke();
        ctx.shadowBlur = 0;
      });
      break;
    }

    case 'skin-14-madeira': {
      ctx.fillStyle = '#3b2414';
      ctx.fillRect(0, 0, W, H);
      for (let p = 0; p < 4; p++) {
        const px = p * (W / 4);
        const shade = p % 2 === 0 ? '#4a2e19' : '#3d2514';
        ctx.fillStyle = shade;
        ctx.fillRect(px + 2, 0, W / 4 - 4, H);
        // Wood grain lines
        ctx.strokeStyle = 'rgba(20,10,4,0.35)';
        ctx.lineWidth = 1.2;
        for (let g = 0; g < 8; g++) {
          const gx = px + 6 + g * 7;
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.bezierCurveTo(gx + 5, H * 0.33, gx - 5, H * 0.66, gx, H);
          ctx.stroke();
        }
        // Metallic rivets
        ctx.fillStyle = '#94a3b8';
        for (let ry = 32; ry < H; ry += 128) {
          ctx.beginPath();
          ctx.arc(px + 10, ry, 3.2, 0, Math.PI * 2);
          ctx.arc(px + W / 4 - 10, ry, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'skin-15-xadrez': {
      const sq = 32;
      for (let y = 0; y < H; y += sq) {
        for (let x = 0; x < W; x += sq) {
          const isLight = ((x / sq + y / sq) % 2) === 0;
          ctx.fillStyle = isLight ? '#ffffff' : '#94a3b8';
          ctx.fillRect(x, y, sq, sq);
        }
      }
      // Metallic speed stripes
      ctx.fillStyle = 'rgba(239,68,68,0.28)';
      ctx.fillRect(0, 0, 14, H);
      ctx.fillRect(W - 14, 0, 14, H);
      break;
    }

    case 'skin-16-galaxia': {
      ctx.fillStyle = '#0f0728';
      ctx.fillRect(0, 0, W, H);
      const nebulae = [
        { x: 60, y: 120, r: 120, c: 'rgba(147,51,234,0.42)' },
        { x: 200, y: 310, r: 130, c: 'rgba(37,99,235,0.42)' },
        { x: 90, y: 440, r: 100, c: 'rgba(234,179,8,0.26)' },
      ];
      for (const n of nebulae) {
        drawWrapped(ctx, H, (oy) => {
          const g = ctx.createRadialGradient(n.x, n.y + oy, 10, n.x, n.y + oy, n.r);
          g.addColorStop(0, n.c);
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
        });
      }
      for (let s = 0; s < 140; s++) {
        ctx.fillStyle = rng() > 0.8 ? '#fef08a' : '#ffffff';
        ctx.globalAlpha = 0.4 + rng() * 0.6;
        const sr = rng() > 0.9 ? 2.4 : 1.2;
        ctx.beginPath();
        ctx.arc(rng() * W, rng() * H, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'skin-17-carbono': {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, W, H);
      const sz = 16;
      for (let y = 0; y < H; y += sz) {
        for (let x = 0; x < W; x += sz) {
          ctx.fillStyle = ((x / sz + y / sz) % 2) === 0 ? '#1f2937' : '#0b0f17';
          ctx.fillRect(x, y, sz, sz);
          ctx.fillStyle = 'rgba(255,255,255,0.05)';
          ctx.fillRect(x, y, sz, 4);
        }
      }
      ctx.fillStyle = '#facc15';
      ctx.fillRect(8, 0, 4, H);
      ctx.fillRect(W - 12, 0, 4, H);
      break;
    }

    case 'skin-18-synthwave': {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#2e1065');
      bg.addColorStop(0.5, '#581c87');
      bg.addColorStop(1, '#2e1065');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#ec4899';
      ctx.shadowBlur = 8;
      for (let y = 0; y < H; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      for (let x = 0; x <= W; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      break;
    }

    case 'skin-19-areia': {
      ctx.fillStyle = '#f5d08a';
      ctx.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 48) {
        drawWrapped(ctx, H, (oy) => {
          const g = ctx.createLinearGradient(0, y + oy, 0, y + oy + 48);
          g.addColorStop(0, '#fef3c7');
          g.addColorStop(0.5, '#f59e0b');
          g.addColorStop(1, '#fde68a');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, y + oy);
          ctx.bezierCurveTo(W * 0.35, y + oy - 18, W * 0.65, y + oy + 22, W, y + oy);
          ctx.lineTo(W, y + oy + 48);
          ctx.lineTo(0, y + oy + 48);
          ctx.closePath();
          ctx.fill();
        });
      }
      break;
    }

    case 'skin-20-camo': {
      ctx.fillStyle = '#3f4a3c';
      ctx.fillRect(0, 0, W, H);
      const colors = ['#262e24', '#6b7280', '#181c17', '#54614f'];
      for (let i = 0; i < 40; i++) {
        const x = rng() * W;
        const y = rng() * H;
        const rx = 20 + rng() * 38;
        const ry = 14 + rng() * 26;
        ctx.fillStyle = colors[i % colors.length];
        drawWrapped(ctx, H, (oy) => {
          ctx.beginPath();
          ctx.ellipse(x, y + oy, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      break;
    }

    case 'skin-21-chamas-azuis': {
      ctx.fillStyle = '#082f49';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 24; i++) {
        const x = rng() * W;
        const y = rng() * H;
        const w = 24 + rng() * 36;
        const h = 65 + rng() * 75;
        drawWrapped(ctx, H, (oy) => {
          const g = ctx.createLinearGradient(x, y + oy, x, y + oy + h);
          g.addColorStop(0, 'rgba(224,242,254,0.0)');
          g.addColorStop(0.5, 'rgba(56,189,248,0.68)');
          g.addColorStop(1, 'rgba(255,255,255,0.82)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(x, y + oy + h * 0.5, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      break;
    }

    case 'skin-22-vidro': {
      const bg = ctx.createLinearGradient(0, 0, W, 0);
      bg.addColorStop(0, '#cbd5e1');
      bg.addColorStop(0.45, '#f8fafc');
      bg.addColorStop(0.55, '#e2e8f0');
      bg.addColorStop(1, '#94a3b8');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      for (let y = -128; y < H + 128; y += 96) {
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y + 64);
        ctx.lineTo(W, y + 92);
        ctx.lineTo(0, y + 28);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'skin-23-toxico': {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 36; i++) {
        const x = rng() * W;
        const y = rng() * H;
        const r = 6 + rng() * 24;
        drawWrapped(ctx, H, (oy) => {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(132,204,22,0.85)' : 'rgba(163,230,53,0.55)';
          ctx.beginPath();
          ctx.arc(x, y + oy, r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      break;
    }

    case 'skin-24-tempestade': {
      ctx.fillStyle = '#0f253d';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 20; i++) {
        const x = rng() * W;
        const y = rng() * H;
        drawWrapped(ctx, H, (oy) => {
          ctx.fillStyle = 'rgba(100,116,139,0.28)';
          ctx.beginPath();
          ctx.arc(x, y + oy, 55, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      for (let b = 0; b < 4; b++) {
        let bx = (b + 0.5) * (W / 4);
        drawWrapped(ctx, H, (oy) => {
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2.5;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(bx, oy);
          let curX = bx;
          for (let y = 32; y <= H; y += 48) {
            curX += (rng() - 0.5) * 34;
            ctx.lineTo(curX, oy + y);
          }
          ctx.stroke();
          ctx.shadowBlur = 0;
        });
      }
      break;
    }

    case 'skin-25-led': {
      ctx.fillStyle = '#060a17';
      ctx.fillRect(0, 0, W, H);
      const colors = ['#38bdf8', '#a855f7', '#ec4899', '#22c55e'];
      for (let y = 8; y < H; y += 16) {
        for (let x = 8; x < W; x += 16) {
          const lit = rng() > 0.35;
          ctx.fillStyle = lit ? colors[(Math.floor(y / 32) + Math.floor(x / 64)) % colors.length] : '#1e293b';
          ctx.globalAlpha = lit ? 0.68 : 0.45;
          ctx.beginPath();
          ctx.arc(x, y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'skin-26-aco': {
      const bg = ctx.createLinearGradient(0, 0, W, 0);
      bg.addColorStop(0, '#94a3b8');
      bg.addColorStop(0.5, '#e2e8f0');
      bg.addColorStop(1, '#94a3b8');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 3) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.08)';
        ctx.fillRect(0, y, W, 1);
      }
      ctx.fillStyle = '#475569';
      for (let y = 24; y < H; y += 64) {
        ctx.beginPath();
        ctx.arc(14, y, 4.5, 0, Math.PI * 2);
        ctx.arc(W - 14, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'skin-27-samurai': {
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(0, 0, W, H);
      // Oriental clouds/waves in cream & ink
      for (let y = 0; y < H; y += 64) {
        drawWrapped(ctx, H, (oy) => {
          ctx.strokeStyle = '#fef3c7';
          ctx.lineWidth = 4;
          for (let x = 0; x <= W; x += 64) {
            ctx.beginPath();
            ctx.arc(x, y + oy + 32, 32, Math.PI, 0);
            ctx.stroke();
            ctx.strokeStyle = '#18181b';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y + oy + 32, 22, Math.PI, 0);
            ctx.stroke();
            ctx.strokeStyle = '#fef3c7';
            ctx.lineWidth = 4;
          }
        });
      }
      break;
    }

    case 'skin-28-prism': {
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#f5f3ff');
      bg.addColorStop(0.33, '#e0f2fe');
      bg.addColorStop(0.66, '#fce7f3');
      bg.addColorStop(1, '#f5f3ff');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 6; i++) {
        const y = i * 86;
        const lg = ctx.createLinearGradient(0, y, W, y + 60);
        lg.addColorStop(0, 'rgba(56,189,248,0.34)');
        lg.addColorStop(0.5, 'rgba(232,121,249,0.34)');
        lg.addColorStop(1, 'rgba(250,204,21,0.30)');
        ctx.fillStyle = lg;
        ctx.fillRect(0, y, W, 38);
      }
      break;
    }

    case 'skin-29-gotico': {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#334155');
      bg.addColorStop(0.5, '#64748b');
      bg.addColorStop(1, '#334155');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      // Soft moonlight fog
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = 'rgba(241,245,249,0.16)';
        ctx.beginPath();
        ctx.ellipse(rng() * W, rng() * H, 80, 32, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Iron gate vertical bars & ornate crossbars
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      for (let x = 24; x < W; x += 34) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 64; y < H; y += 128) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      break;
    }

    case 'skin-30-ouro-real': {
      ctx.fillStyle = '#0c0a09';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      for (let y = 0; y < H; y += 64) {
        drawWrapped(ctx, H, (oy) => {
          ctx.beginPath();
          ctx.moveTo(W * 0.5, y + oy + 8);
          ctx.lineTo(W * 0.85, y + oy + 32);
          ctx.lineTo(W * 0.5, y + oy + 56);
          ctx.lineTo(W * 0.15, y + oy + 32);
          ctx.closePath();
          ctx.stroke();

          ctx.strokeStyle = 'rgba(250,204,21,0.5)';
          ctx.beginPath();
          ctx.arc(W * 0.5, y + oy + 32, 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#facc15';
        });
      }
      ctx.fillStyle = '#eab308';
      ctx.fillRect(6, 0, 5, H);
      ctx.fillRect(W - 11, 0, 5, H);
      break;
    }

    default:
      return null;
  }

  proceduralCache.set(skinId, canvas);
  return canvas;
}
