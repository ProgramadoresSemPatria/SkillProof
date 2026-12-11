// Servidor HTTP testado pelo grader (arquivo protegido). Não mude: implemente as etapas.

import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

import { ApiError, NotImplementedError } from './errors.ts';
import { cancelReservation, createReservation, listReservations } from './reservations.ts';
import { store } from './store.ts';
import type { Reservation, Room } from './types.ts';

const MAX_BODY_BYTES = 1_000_000;

function send(res: ServerResponse, status: number, body?: unknown): void {
  if (body === undefined) {
    res.writeHead(status).end();
    return;
  }
  const payload = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json' }).end(payload);
}

function toJson(reservation: Reservation): Record<string, string> {
  return {
    id: reservation.id,
    roomId: reservation.roomId,
    guest: reservation.guest,
    start: reservation.start.toISOString(),
    end: reservation.end.toISOString(),
  };
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new ApiError(413, 'PAYLOAD_TOO_LARGE');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ApiError(400, 'VALIDATION_ERROR', { field: 'body' });
  }
}

function parseRooms(body: unknown): Room[] {
  const rooms = (body as { rooms?: unknown })?.rooms;
  if (!Array.isArray(rooms)) throw new ApiError(400, 'VALIDATION_ERROR', { field: 'rooms' });
  return rooms.map((room: unknown) => {
    if (typeof room !== 'object' || room === null) throw new ApiError(400, 'VALIDATION_ERROR', { field: 'rooms' });
    const { id, name } = room as { id?: unknown; name?: unknown };
    return { id: String(id), name: String(name) };
  });
}

async function route(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname.replace(/\/+$/, '') || '/';

  if (req.method === 'GET' && path === '/health') return send(res, 200, { status: 'ok' });

  if (req.method === 'POST' && path === '/reset') {
    const rooms = parseRooms(await readJson(req));
    store.reset(rooms);
    return send(res, 200, { rooms: rooms.length });
  }

  if (path === '/reservations') {
    if (req.method === 'POST') {
      const body = await readJson(req);
      const header = req.headers['idempotency-key'];
      const key = Array.isArray(header) ? header[0] : header;
      return send(res, 201, toJson(createReservation(body, key)));
    }
    if (req.method === 'GET') {
      const roomId = url.searchParams.get('roomId') ?? undefined;
      return send(res, 200, { reservations: listReservations(roomId).map(toJson) });
    }
  }

  const match = /^\/reservations\/([^/]+)$/.exec(path);
  if (match && req.method === 'DELETE') {
    let id: string;
    try {
      id = decodeURIComponent(match[1] as string);
    } catch {
      throw new ApiError(404, 'NOT_FOUND'); // id com % malformado não existe
    }
    cancelReservation(id);
    return send(res, 204);
  }

  send(res, 404, { error: 'ROUTE_NOT_FOUND' });
}

const server = createServer((req, res) => {
  route(req, res).catch((error: unknown) => {
    if (error instanceof ApiError) {
      send(res, error.status, { error: error.code, ...error.details });
    } else if (error instanceof NotImplementedError) {
      send(res, 501, { error: 'NOT_IMPLEMENTED' });
    } else {
      console.error(error);
      send(res, 500, { error: 'INTERNAL_ERROR' });
    }
  });
});

const port = Number(process.env.PORT ?? 8000);
server.listen(port, '0.0.0.0', () => console.log(`API de reservas na porta ${port}`));
