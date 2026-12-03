import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  appendChatTurn,
  clearUserChatHistory,
  createOutdoorRoute,
  deleteOutdoorRouteById,
  getUserChatHistory,
  getUserOutdoorRoutes,
  getUserPlayerState,
  saveUserPlayerState,
} from './src/db/queries.ts';
import {
  generateAiFitnessCoachPlan,
  runSystemChat,
  type AllowedChatModel,
  type ChatHistoryTurn,
  type ChatPersona,
} from './src/lib/gemini.ts';
import { optionalAuth, requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const ALLOWED_PERSONAS: ChatPersona[] = [
  'tactical-coach',
  'quest-strategist',
  'endurance-advisor',
];
const ALLOWED_MODELS: AllowedChatModel[] = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Player state sync routes (Cloud SQL PostgreSQL + Firebase Auth)
  app.get('/api/player/state', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@hunter.local`;
      const savedState = await getUserPlayerState(uid, email);
      res.json({ state: savedState });
    } catch (error) {
      console.error('GET /api/player/state failed:', error);
      res.status(500).json({ error: 'Unable to load player state.' });
    }
  });

  app.put('/api/player/state', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@hunter.local`;
      const bodyState = req.body?.state;
      if (!bodyState || typeof bodyState !== 'object') {
        res.status(400).json({ error: 'Invalid player state payload.' });
        return;
      }
      await saveUserPlayerState(uid, email, bodyState);
      res.json({ ok: true });
    } catch (error) {
      console.error('PUT /api/player/state failed:', error);
      res.status(500).json({ error: 'Unable to save player state.' });
    }
  });

  // Multi-turn Gemini Chat history (authenticated Cloud SQL persistence)
  app.get('/api/chat/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@hunter.local`;
      const rows = await getUserChatHistory(uid, email);
      res.json({
        messages: rows.map((r) => ({
          id: String(r.id),
          role: r.role === 'model' ? 'model' : 'user',
          content: r.content,
          persona: r.persona,
          modelUsed: r.modelUsed,
          createdAt: r.createdAt.toISOString(),
        })),
      });
    } catch (error) {
      console.error('GET /api/chat/history failed:', error);
      res.status(500).json({ error: 'Unable to load chat history.' });
    }
  });

  app.delete('/api/chat/history', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@hunter.local`;
      await clearUserChatHistory(uid, email);
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/chat/history failed:', error);
      res.status(500).json({ error: 'Unable to clear chat history.' });
    }
  });

  // Multi-turn Gemini Chat endpoint
  app.post('/api/chat', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      if (!rawMessage) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }
      if (rawMessage.length > 4000) {
        res.status(400).json({ error: 'Message exceeds maximum length.' });
        return;
      }

      const persona: ChatPersona = ALLOWED_PERSONAS.includes(req.body?.persona)
        ? req.body.persona
        : 'tactical-coach';
      const model: AllowedChatModel = ALLOWED_MODELS.includes(req.body?.model)
        ? req.body.model
        : 'gemini-4-hydrogen';

      const history: ChatHistoryTurn[] = Array.isArray(req.body?.history)
        ? req.body.history
            .filter(
              (item: unknown): item is ChatHistoryTurn =>
                Boolean(item) &&
                typeof item === 'object' &&
                ((item as ChatHistoryTurn).role === 'user' ||
                  (item as ChatHistoryTurn).role === 'model') &&
                typeof (item as ChatHistoryTurn).content === 'string'
            )
            .slice(-24)
        : [];

      const result = await runSystemChat({
        message: rawMessage,
        history,
        persona,
        model,
        playerContext: req.body?.playerContext,
      });

      // Persist turn to Cloud SQL when user is signed in
      if (req.user?.uid) {
        const email = req.user.email || `${req.user.uid}@hunter.local`;
        try {
          await appendChatTurn(
            req.user.uid,
            email,
            rawMessage,
            result.reply,
            persona,
            result.model
          );
        } catch (dbErr) {
          console.error('Failed to persist chat turn:', dbErr);
        }
      }

      res.json({
        reply: result.reply,
        model: result.model,
        persona,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Chat request failed.';
      console.error('POST /api/chat failed:', error);
      res.status(502).json({ error: errMsg });
    }
  });

  // Fitness Coach endpoint (powered by Gemini; client gracefully falls back to Offline Coach Mode on failure)
  app.post('/api/systemFitnessCoach', async (req, res) => {
    try {
      const payload = req.body;
      if (!payload || !payload.profile || !payload.attributes) {
        res.status(400).json({ error: 'Invalid player payload.' });
        return;
      }
      const plan = await generateAiFitnessCoachPlan(payload);
      res.json({
        ...plan,
        id: `plan-${Date.now()}`,
        generatedAt: new Date().toISOString(),
        isOffline: false,
      });
    } catch (error) {
      console.error('POST /api/systemFitnessCoach failed:', error);
      res.status(503).json({ error: 'Coach service temporarily unavailable.' });
    }
  });

  // Outdoor Map Routes CRUD (Cloud SQL PostgreSQL + Firebase Auth)
  app.get('/api/outdoor/routes', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@hunter.local`;
      const routes = await getUserOutdoorRoutes(uid, email);
      res.json({ routes });
    } catch (error) {
      console.error('GET /api/outdoor/routes failed:', error);
      res.status(500).json({ error: 'Unable to load outdoor routes.' });
    }
  });

  app.post('/api/outdoor/routes', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@hunter.local`;
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const activity = typeof req.body?.activity === 'string' ? req.body.activity : 'running';
      const distanceKm = Number(req.body?.distanceKm) || 0;
      const waypoints = Array.isArray(req.body?.waypoints) ? req.body.waypoints : [];

      if (!title || waypoints.length < 2) {
        res.status(400).json({ error: 'Route title and at least 2 waypoints are required.' });
        return;
      }

      const route = await createOutdoorRoute(uid, email, {
        title,
        activity,
        distanceKm,
        waypoints,
      });
      res.status(201).json({ route });
    } catch (error) {
      console.error('POST /api/outdoor/routes failed:', error);
      res.status(500).json({ error: 'Unable to save outdoor route.' });
    }
  });

  app.delete('/api/outdoor/routes/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@hunter.local`;
      const routeId = Number(req.params.id);
      if (!Number.isInteger(routeId) || routeId <= 0) {
        res.status(400).json({ error: 'Invalid route ID.' });
        return;
      }
      await deleteOutdoorRouteById(uid, email, routeId);
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/outdoor/routes failed:', error);
      res.status(500).json({ error: 'Unable to delete route.' });
    }
  });

  // Vite middleware in development, static bundle in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SYSTEM 9904 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
