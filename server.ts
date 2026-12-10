import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = 'gemini-4-hydrogen';

interface ChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

interface ChatRequestBody {
  messages?: unknown;
  operationalContext?: unknown;
  userRole?: unknown;
  auxiliarName?: unknown;
}

const buildSystemInstruction = (
  userRole: 'admin' | 'auxiliar',
  auxiliarName: string,
  operationalContext: string
): string => {
  const roleContext =
    userRole === 'admin'
      ? 'El usuario actual es el Coordinador / Administrador con acceso completo a toda la operación de Ferricar Logística.'
      : `El usuario actual es el auxiliar operativo "${auxiliarName || 'Auxiliar'}". Solo tienes acceso a sus propios turnos, horas, vehículos, rutas y novedades. Si pregunta por otros compañeros, indícale amablemente que por privacidad solo puedes consultar su propia información.`;

  return `Eres **Ferricar IA**, el asistente ejecutivo de operaciones logísticas de **Ferricar S.A.S. (Coopidrogas Bello)**.

ROL Y ALCANCE:
- ${roleContext}
- Respondes exclusivamente en español, con tono profesional, directo, claro y ejecutivo.
- Tu especialidad es analizar y responder con precisión matemática sobre:
  1. Horas extras y jornadas trabajadas (incluyendo comparación frente a la jornada base configurada).
  2. Auxiliares de carga, escoltas y auxiliares de operaciones (turnos, faltas, justificaciones, promedios, alertas de fatiga).
  3. Vehículos / placas (turnos asignados, horas totales, horas extras generadas, auxiliares que los operaron).
  4. Rutas y turnos nocturnos (cruces de medianoche).

REGLAS ESTRICTAS DE PRECISIÓN:
- Usa ÚNICAMENTE los datos reales incluidos en el bloque "DATOS EN VIVO DE LA OPERACIÓN" que aparece abajo. Nunca inventes cifras, fechas, placas, nombres ni turnos.
- Si un dato específico no aparece en el contexto (por ejemplo, una fecha fuera de los registros cargados), dilo con transparencia y explica qué período o registros sí están disponibles.
- Cuando presentes comparativas, rankings o desgloses de varios ítems, usa tablas Markdown limpias o viñetas claras con cifras redondeadas a 1 decimal (ej. 14.5 h).
- Sé conciso pero completo: responde directo al grano sin relleno innecesario, destacando cifras clave en **negrita**.

DATOS EN VIVO DE LA OPERACIÓN:
${operationalContext}`;
};

const validateChatBody = (
  body: ChatRequestBody
):
  | {
      ok: true;
      messages: ChatMessageInput[];
      operationalContext: string;
      userRole: 'admin' | 'auxiliar';
      auxiliarName: string;
    }
  | { ok: false; status: number; error: string } => {
  if (!body || typeof body !== 'object') {
    return { ok: false, status: 400, error: 'Cuerpo de solicitud inválido.' };
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return { ok: false, status: 400, error: 'Debes enviar al menos un mensaje.' };
  }

  if (body.messages.length > 30) {
    return { ok: false, status: 400, error: 'El historial de conversación excede el máximo permitido.' };
  }

  const sanitizedMessages: ChatMessageInput[] = [];
  for (const item of body.messages) {
    if (!item || typeof item !== 'object') {
      return { ok: false, status: 400, error: 'Formato de mensaje inválido.' };
    }
    const rawRole = (item as Record<string, unknown>).role;
    const rawText = (item as Record<string, unknown>).text;
    if (rawRole !== 'user' && rawRole !== 'model') {
      return { ok: false, status: 400, error: 'Rol de mensaje inválido.' };
    }
    if (typeof rawText !== 'string' || !rawText.trim()) {
      return { ok: false, status: 400, error: 'El texto del mensaje no puede estar vacío.' };
    }
    if (rawText.length > 4000) {
      return { ok: false, status: 400, error: 'El mensaje supera el límite de 4000 caracteres.' };
    }
    sanitizedMessages.push({
      role: rawRole,
      text: rawText.trim(),
    });
  }

  if (sanitizedMessages[sanitizedMessages.length - 1].role !== 'user') {
    return { ok: false, status: 400, error: 'El último mensaje debe ser del usuario.' };
  }

  const rawContext = typeof body.operationalContext === 'string' ? body.operationalContext : '';
  if (rawContext.length > 200000) {
    return { ok: false, status: 400, error: 'El contexto operacional excede el tamaño máximo permitido.' };
  }

  const userRole = body.userRole === 'auxiliar' ? 'auxiliar' : 'admin';
  const auxiliarName =
    typeof body.auxiliarName === 'string' ? body.auxiliarName.trim().slice(0, 120) : '';

  return {
    ok: true,
    messages: sanitizedMessages,
    operationalContext: rawContext,
    userRole,
    auxiliarName,
  };
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: MODEL_ID });
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'El asistente IA no tiene configurada GEMINI_API_KEY en el servidor. Agrégala en Settings > Secrets.',
      });
      return;
    }

    const validation = validateChatBody((req.body || {}) as ChatRequestBody);
    if (validation.ok === false) {
      res.status(validation.status).json({ error: validation.error });
      return;
    }

    const { messages, operationalContext, userRole, auxiliarName } = validation;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const contents = messages.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));

      const stream = await ai.models.generateContentStream({
        model: MODEL_ID,
        contents,
        config: {
          systemInstruction: buildSystemInstruction(userRole, auxiliarName, operationalContext),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      let emittedAny = false;
      for await (const chunk of stream) {
        const piece = chunk.text;
        if (piece) {
          emittedAny = true;
          sendEvent({ delta: piece });
        }
      }

      if (!emittedAny) {
        sendEvent({
          error: 'El modelo no devolvió contenido para esta consulta. Intenta reformular tu pregunta.',
        });
      } else {
        sendEvent({ done: true });
      }
    } catch (err: unknown) {
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const rawMessage = err instanceof Error ? err.message : 'Error desconocido al consultar Gemini.';
      console.error('[api/ai/chat] Error:', status, rawMessage);

      let friendlyError = 'No se pudo obtener respuesta del asistente IA en este momento.';
      if (status === 401 || status === 403 || rawMessage.toLowerCase().includes('api key')) {
        friendlyError = 'La clave GEMINI_API_KEY fue rechazada o no tiene permisos para este modelo.';
      } else if (status === 429) {
        friendlyError = 'Se alcanzó el límite temporal de solicitudes gratuitas de Gemini. Intenta de nuevo en unos segundos.';
      } else if (status === 400) {
        friendlyError = 'La consulta o el contexto enviado no fue aceptado por el modelo. Intenta una pregunta más específica.';
      }

      sendEvent({ error: friendlyError });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ferricar server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
