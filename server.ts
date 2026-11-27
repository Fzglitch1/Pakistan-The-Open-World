import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface ServerPlayer {
  id: string;
  name: string;
  gender: 'male' | 'female';
  outfit: 'emerald' | 'sandstone' | 'royal_indigo' | 'saffron';
  x: number;
  y: number;
  z: number;
  rotY: number;
  speed: number;
  inVehicle: 'rickshaw' | 'truck_jeep' | null;
  expression: 'neutral' | 'happy' | 'curious' | 'speaking' | 'focused' | 'surprised';
  isResting: boolean;
}

interface GreetingEntry {
  id: string;
  senderName: string;
  phraseKey: string;
  timestamp: number;
}

interface RoomState {
  roomId: string;
  players: Map<string, ServerPlayer>;
  treesPlanted: number;
  lanternsLit: number;
  greetings: GreetingEntry[];
}

const ALLOWED_PHRASE_KEYS = new Set([
  'salam',
  'welcome',
  'plant_trees',
  'safe_driving',
  'heritage',
  'teamwork',
]);

const rooms = new Map<string, RoomState>();

function getOrCreateRoom(roomId: string): RoomState {
  const safeId = roomId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'pakistan-central';
  let room = rooms.get(safeId);
  if (!room) {
    room = {
      roomId: safeId,
      players: new Map(),
      treesPlanted: 2,
      lanternsLit: 1,
      greetings: [],
    };
    rooms.set(safeId, room);
  }
  return room;
}

function serializeRoom(room: RoomState) {
  return {
    roomId: room.roomId,
    players: Array.from(room.players.values()),
    treesPlanted: room.treesPlanted,
    lanternsLit: room.lanternsLit,
    greetings: room.greetings.slice(-12),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'pakistan-open-world' });
  });

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values()).map((r) => ({
      roomId: r.roomId,
      playerCount: r.players.size,
      treesPlanted: r.treesPlanted,
    }));
    res.json({ rooms: list });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const clientMeta = new Map<WebSocket, { playerId: string; roomId: string }>();

  const broadcastToRoom = (roomId: string, payload: unknown, exclude?: WebSocket) => {
    const msg = JSON.stringify(payload);
    wss.clients.forEach((client) => {
      if (client.readyState !== WebSocket.OPEN) return;
      if (exclude && client === exclude) return;
      const meta = clientMeta.get(client);
      if (meta && meta.roomId === roomId) {
        client.send(msg);
      }
    });
  };

  wss.on('connection', (ws) => {
    const playerId = `explorer_${Math.random().toString(36).slice(2, 9)}`;

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'join') {
        const roomId = String(msg.roomId || 'pakistan-central');
        const room = getOrCreateRoom(roomId);
        const safeName =
          String(msg.name || 'Explorer').replace(/[<>]/g, '').trim().slice(0, 20) ||
          'Explorer';
        const gender = msg.gender === 'female' ? 'female' : 'male';
        const outfitRaw = String(msg.outfit || 'emerald');
        const outfit = (['emerald', 'sandstone', 'royal_indigo', 'saffron'].includes(outfitRaw)
          ? outfitRaw
          : 'emerald') as ServerPlayer['outfit'];

        const player: ServerPlayer = {
          id: playerId,
          name: safeName,
          gender,
          outfit,
          x: 0,
          y: 0.2,
          z: 22,
          rotY: Math.PI,
          speed: 0,
          inVehicle: null,
          expression: 'happy',
          isResting: false,
        };

        room.players.set(playerId, player);
        clientMeta.set(ws, { playerId, roomId: room.roomId });

        ws.send(
          JSON.stringify({
            type: 'room:init',
            selfId: playerId,
            room: serializeRoom(room),
          }),
        );

        broadcastToRoom(
          room.roomId,
          { type: 'player:joined', player },
          ws,
        );
        return;
      }

      const meta = clientMeta.get(ws);
      if (!meta) return;
      const room = rooms.get(meta.roomId);
      if (!room) return;
      const player = room.players.get(meta.playerId);
      if (!player) return;

      if (type === 'player:move') {
        player.x = Number(msg.x) || 0;
        player.y = Number(msg.y) || 0;
        player.z = Number(msg.z) || 0;
        player.rotY = Number(msg.rotY) || 0;
        player.speed = Number(msg.speed) || 0;
        player.inVehicle =
          msg.inVehicle === 'rickshaw' || msg.inVehicle === 'truck_jeep'
            ? msg.inVehicle
            : null;
        if (typeof msg.expression === 'string') {
          player.expression = msg.expression as ServerPlayer['expression'];
        }
        broadcastToRoom(
          room.roomId,
          { type: 'player:updated', player },
          ws,
        );
      } else if (type === 'player:rest_status') {
        player.isResting = Boolean(msg.isResting);
        broadcastToRoom(room.roomId, { type: 'player:updated', player });
      } else if (type === 'player:greeting') {
        const phraseKey = String(msg.phraseKey || '');
        if (!ALLOWED_PHRASE_KEYS.has(phraseKey)) return;
        const entry: GreetingEntry = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderName: player.name,
          phraseKey,
          timestamp: Date.now(),
        };
        room.greetings.push(entry);
        if (room.greetings.length > 20) room.greetings.shift();
        broadcastToRoom(room.roomId, { type: 'room:greeting', entry });
      } else if (type === 'community:plant_tree') {
        room.treesPlanted = Math.min(24, room.treesPlanted + 1);
        broadcastToRoom(room.roomId, {
          type: 'room:community_update',
          treesPlanted: room.treesPlanted,
          lanternsLit: room.lanternsLit,
        });
      } else if (type === 'community:light_lantern') {
        room.lanternsLit += 1;
        broadcastToRoom(room.roomId, {
          type: 'room:community_update',
          treesPlanted: room.treesPlanted,
          lanternsLit: room.lanternsLit,
        });
      }
    });

    ws.on('close', () => {
      const meta = clientMeta.get(ws);
      if (!meta) return;
      const room = rooms.get(meta.roomId);
      if (room) {
        room.players.delete(meta.playerId);
        broadcastToRoom(room.roomId, {
          type: 'player:left',
          playerId: meta.playerId,
        });
      }
      clientMeta.delete(ws);
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Pakistan – The Open World running on http://localhost:${PORT}`);
  });
}

startServer();
