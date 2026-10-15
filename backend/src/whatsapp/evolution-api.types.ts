// Evolution API v2.3.7 kaynak kodundan (src/api/types/wa.types.ts,
// src/api/controllers/instance.controller.ts) doğrulanan gerçek şekiller.

export interface EvolutionQrCode {
  count?: number;
  pairingCode?: string | null;
  code?: string;
  base64?: string;
}

export type EvolutionConnectionState = 'open' | 'connecting' | 'close' | 'refused' | undefined;

export interface EvolutionConnectionStateResponse {
  instance: {
    instanceName: string;
    state: EvolutionConnectionState;
  };
}

export interface EvolutionConnectResponse {
  instance?: {
    instanceName: string;
    status: string;
  };
  qrcode?: EvolutionQrCode;
  // "state == open" durumunda connectionState ile aynı şekli döner.
  [key: string]: unknown;
}

export interface EvolutionSendTextResponse {
  key?: {
    id?: string;
    remoteJid?: string;
    fromMe?: boolean;
  };
  message?: Record<string, unknown>;
  messageTimestamp?: number;
}

export interface EvolutionFetchInstanceItem {
  name: string;
  ownerJid?: string | null;
  profileName?: string | null;
  connectionStatus?: string | null;
}
