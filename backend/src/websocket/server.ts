import { Server } from 'http';
import WebSocket, { WebSocketServer } from 'ws';
import { ConnectionHandler } from './handler';

/**
 * Set up the WebSocket server attached to the HTTP server.
 * Each client connection gets its own ConnectionHandler and AgentOrchestrator.
 */
export function setupWebSocket(server: Server): WebSocketServer {
  const wss = new WebSocketServer({
    server,
    path: '/ws',
  });

  wss.on('connection', (ws: WebSocket, req) => {
    const clientIp = req.socket.remoteAddress;
    console.log(`✅ New WebSocket connection from ${clientIp}`);

    // Create a handler for this connection
    new ConnectionHandler(ws);

    ws.on('close', (code, reason) => {
      console.log(`❌ WebSocket disconnected: ${code} ${reason.toString()}`);
    });
  });

  wss.on('error', (error) => {
    console.error('WebSocket server error:', error);
  });

  console.log(`🔌 WebSocket server ready at /ws`);

  return wss;
}
