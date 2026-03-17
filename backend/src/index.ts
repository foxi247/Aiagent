import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import { setupWebSocket } from './websocket/server';
import { config } from './config';
import path from 'path';
import fs from 'fs';

// Ensure sandbox directory exists
if (!fs.existsSync(config.sandbox.dir)) {
  fs.mkdirSync(config.sandbox.dir, { recursive: true });
}

const app = express();

// Middleware
app.use(cors({
  origin: config.frontendUrl,
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

// Health check endpoint
app.get('/health', (_, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    config: {
      mistralConfigured: !!config.mistral.apiKey,
      agentMode: config.mistral.agentId ? 'conversations' : 'chat-completions',
      sandboxDir: config.sandbox.dir,
    },
  });
});

// API info endpoint
app.get('/api/info', (_, res) => {
  res.json({
    version: '1.0.0',
    websocket: `ws://localhost:${config.port}/ws`,
    features: ['streaming', 'file-operations', 'command-execution', 'tool-use'],
  });
});

// Create HTTP server (WebSocket shares the same port)
const server = createServer(app);

// Attach WebSocket server
setupWebSocket(server);

// Start listening
server.listen(config.port, () => {
  console.log(`
  ╔══════════════════════════════════════╗
  ║     AI Coding Agent Backend          ║
  ╠══════════════════════════════════════╣
  ║  HTTP:  http://localhost:${config.port}       ║
  ║  WS:    ws://localhost:${config.port}/ws      ║
  ║  Mistral: ${config.mistral.agentId ? 'Agents API' : 'Chat Completions'}             ║
  ╚══════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Shutting down gracefully...');
  server.close(() => process.exit(0));
});
