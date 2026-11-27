import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FacialExpression,
  Gender,
  OutfitTheme,
  RoomSharedState,
  VehicleType,
} from './types';

interface JoinPayload {
  name: string;
  gender: Gender;
  outfit: OutfitTheme;
  roomId: string;
}

export function useMultiplayer(
  enabled: boolean,
  joinInfo: JoinPayload,
) {
  const [connected, setConnected] = useState(false);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [roomState, setRoomState] = useState<RoomSharedState>({
    roomId: joinInfo.roomId,
    players: [],
    treesPlanted: 2,
    lanternsLit: 1,
    greetings: [],
  });

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<number | null>(null);

  const connect = useCallback(() => {
    if (!enabled) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      ws.send(
        JSON.stringify({
          type: 'join',
          name: joinInfo.name,
          gender: joinInfo.gender,
          outfit: joinInfo.outfit,
          roomId: joinInfo.roomId,
        }),
      );
    };

    ws.onmessage = (event) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(event.data) as Record<string, unknown>;
      } catch {
        return;
      }

      if (data.type === 'room:init') {
        setSelfId(String(data.selfId || ''));
        setRoomState(data.room as RoomSharedState);
      } else if (data.type === 'player:joined') {
        const incoming = data.player as RoomSharedState['players'][number];
        setRoomState((prev) => {
          if (prev.players.some((p) => p.id === incoming.id)) return prev;
          return { ...prev, players: [...prev.players, incoming] };
        });
      } else if (data.type === 'player:updated') {
        const updated = data.player as RoomSharedState['players'][number];
        setRoomState((prev) => ({
          ...prev,
          players: prev.players.some((p) => p.id === updated.id)
            ? prev.players.map((p) => (p.id === updated.id ? updated : p))
            : [...prev.players, updated],
        }));
      } else if (data.type === 'player:left') {
        const leftId = String(data.playerId || '');
        setRoomState((prev) => ({
          ...prev,
          players: prev.players.filter((p) => p.id !== leftId),
        }));
      } else if (data.type === 'room:greeting') {
        const entry = data.entry as RoomSharedState['greetings'][number];
        setRoomState((prev) => {
          if (prev.greetings.some((g) => g.id === entry.id)) return prev;
          return {
            ...prev,
            greetings: [...prev.greetings, entry].slice(-12),
          };
        });
      } else if (data.type === 'room:community_update') {
        setRoomState((prev) => ({
          ...prev,
          treesPlanted: Number(data.treesPlanted ?? prev.treesPlanted),
          lanternsLit: Number(data.lanternsLit ?? prev.lanternsLit),
        }));
      }
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
      if (enabled) {
        reconnectTimer.current = window.setTimeout(connect, 2500);
      }
    };
  }, [enabled, joinInfo.gender, joinInfo.name, joinInfo.outfit, joinInfo.roomId]);

  useEffect(() => {
    if (!enabled) {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
      wsRef.current = null;
      setConnected(false);
      setSelfId(null);
      return;
    }

    connect();
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [enabled, connect]);

  const sendMove = useCallback(
    (payload: {
      x: number;
      y: number;
      z: number;
      rotY: number;
      speed: number;
      inVehicle: VehicleType | null;
      expression: FacialExpression;
    }) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'player:move', ...payload }));
      }
    },
    [],
  );

  const sendGreeting = useCallback((phraseKey: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'player:greeting', phraseKey }));
    }
  }, []);

  const sendPlantTree = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'community:plant_tree' }));
    }
  }, []);

  const sendLightLantern = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'community:light_lantern' }));
    }
  }, []);

  const sendRestStatus = useCallback((isResting: boolean) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'player:rest_status', isResting }));
    }
  }, []);

  return {
    connected,
    selfId,
    roomState,
    sendMove,
    sendGreeting,
    sendPlantTree,
    sendLightLantern,
    sendRestStatus,
  };
}
