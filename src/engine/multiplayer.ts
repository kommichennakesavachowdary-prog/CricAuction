import Peer, { DataConnection } from 'peerjs';

export type SyncMessage =
  | { type: 'STATE_SYNC'; payload: unknown }
  | { type: 'JOIN_REQUEST'; managerName: string; teamCode: string; senderId: string }
  | { type: 'BID'; teamCode: string; managerName: string; amount: number }
  | { type: 'PASS'; teamCode: string; managerName: string }
  | { type: 'KICK'; teamCode: string };

const PEER_PREFIX = 'crickauction-pro-room-';

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export class RoomSyncClient {
  private roomCode: string;
  private isHost: boolean;
  private peer: Peer | null = null;
  private hostConn: DataConnection | null = null;
  private clientConns: DataConnection[] = [];
  private bc: BroadcastChannel | null = null;
  private onMessage: (msg: SyncMessage) => void;
  private onStatus?: (status: string) => void;

  constructor(
    roomCode: string,
    isHost: boolean,
    onMessage: (msg: SyncMessage) => void,
    onStatus?: (status: string) => void
  ) {
    this.roomCode = roomCode.toUpperCase();
    this.isHost = isHost;
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    this.init();
  }

  private init() {
    // 1. BroadcastChannel for instant same-browser multi-tab sync
    if (typeof BroadcastChannel !== 'undefined') {
      this.bc = new BroadcastChannel(`${PEER_PREFIX}${this.roomCode}`);
      this.bc.onmessage = (ev) => {
        if (ev.data) this.onMessage(ev.data as SyncMessage);
      };
    }

    // 2. PeerJS WebRTC for cross-device multiplayer
    try {
      const peerId = this.isHost ? `${PEER_PREFIX}${this.roomCode}` : undefined;
      this.peer = peerId ? new Peer(peerId) : new Peer();

      this.peer.on('open', () => {
        if (this.isHost) {
          this.onStatus?.('Cloud Room Live (WebRTC)');
        } else {
          const conn = this.peer!.connect(`${PEER_PREFIX}${this.roomCode}`, { reliable: true });
          this.hostConn = conn;
          conn.on('open', () => this.onStatus?.('Connected to Host'));
          conn.on('data', (data) => this.onMessage(data as SyncMessage));
          conn.on('error', () => this.onStatus?.('Local tab sync active'));
        }
      });

      if (this.isHost) {
        this.peer.on('connection', (conn) => {
          this.clientConns.push(conn);
          conn.on('data', (data) => this.onMessage(data as SyncMessage));
          conn.on('close', () => {
            this.clientConns = this.clientConns.filter((c) => c !== conn);
          });
        });
      }

      this.peer.on('error', () => {
        this.onStatus?.('Local tab sync active');
      });
    } catch {
      this.onStatus?.('Local tab sync active');
    }
  }

  send(msg: SyncMessage) {
    try {
      this.bc?.postMessage(msg);
    } catch {
      // Ignore
    }

    if (this.isHost) {
      this.clientConns.forEach((conn) => {
        if (conn.open) conn.send(msg);
      });
    } else if (this.hostConn?.open) {
      this.hostConn.send(msg);
    }
  }

  destroy() {
    try {
      this.bc?.close();
      this.hostConn?.close();
      this.clientConns.forEach((c) => c.close());
      this.peer?.destroy();
    } catch {
      // Ignore
    }
  }
}
