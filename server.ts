import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini client initialized server-side with required User-Agent telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface CoachTipBody {
  songTitle?: string;
  cycle?: number;
  speedMultiplier?: number;
  accuracy?: number;
  maxCombo?: number;
  avgTimingErrorMs?: number;
  missedReason?: string;
  clearedAllCycles?: boolean;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '128kb' }));

  // Low-latency coaching endpoint powered by gemini-3.5-flash-lite
  app.post('/api/coach-tip', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'Análise rápida indisponível no momento (chave de API não configurada).',
        });
        return;
      }

      const body = (req.body ?? {}) as CoachTipBody;
      const songTitle = String(body.songTitle ?? 'Faixa').slice(0, 80);
      const cycle = Number(body.cycle ?? 1);
      const speedMultiplier = Number(body.speedMultiplier ?? 1);
      const accuracy = Number(body.accuracy ?? 0);
      const maxCombo = Number(body.maxCombo ?? 0);
      const avgTimingErrorMs = Number(body.avgTimingErrorMs ?? 0);
      const missedReason = String(body.missedReason ?? 'none');
      const clearedAllCycles = Boolean(body.clearedAllCycles);

      const prompt = [
        `Música: ${songTitle}`,
        `Ciclo alcançado: ${cycle} (${speedMultiplier.toFixed(2)}x)`,
        `Precisão: ${accuracy.toFixed(1)}%`,
        `Combo máximo: ${maxCombo}`,
        `Desvio médio de tempo: ${avgTimingErrorMs > 0 ? '+' : ''}${avgTimingErrorMs} ms (positivo = atrasado, negativo = adiantado)`,
        `Motivo do fim: ${clearedAllCycles ? 'Completou Ciclo Mestre!' : missedReason === 'empty_lane' ? 'toque em pista vazia' : 'nota perdida'}`,
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: prompt,
        system_instruction:
          'Você é um técnico objetivo de jogos musicais mobile. Responda em português do Brasil com EXATAMENTE 1 frase curta (máximo 18 palavras), prática e direta, dando uma dica de ritmo ou calibração de delay baseada nos números recebidos. Sem emojis, sem saudação.',
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
      });

      const tip = interaction.output_text?.trim() ?? '';
      res.json({ tip });
    } catch (err) {
      console.error('[coach-tip error]', err);
      res.status(500).json({
        error: 'Não foi possível gerar a análise rápida agora.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[ERROSTUDIOS] Servidor ativo em http://localhost:${PORT}`);
  });
}

void startServer();
