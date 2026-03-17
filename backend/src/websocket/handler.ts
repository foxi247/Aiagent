import WebSocket from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { AgentOrchestrator } from '../services/agentOrchestrator';
import { UserMessage, UserAction } from '../types';

/**
 * Manages a single WebSocket client connection and its associated agent.
 */
export class ConnectionHandler {
  private ws: WebSocket;
  private orchestrators: Map<string, AgentOrchestrator> = new Map();

  constructor(ws: WebSocket) {
    this.ws = ws;
    this.setupHandlers();
  }

  private setupHandlers(): void {
    this.ws.on('message', async (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        await this.handleMessage(message);
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Parse error';
        this.sendError(`Failed to process message: ${msg}`);
      }
    });

    this.ws.on('close', () => {
      // Clean up all orchestrators for this connection
      for (const orchestrator of this.orchestrators.values()) {
        orchestrator.stop();
      }
      this.orchestrators.clear();
    });

    this.ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }

  private async handleMessage(message: { type: string; [key: string]: unknown }): Promise<void> {
    switch (message.type) {
      case 'user:message': {
        const { content, conversationId } = message as UserMessage;

        // Get or create an orchestrator for this conversation
        const convId = conversationId || uuidv4();
        let orchestrator = this.orchestrators.get(convId);

        if (!orchestrator) {
          orchestrator = new AgentOrchestrator(this.ws, convId);
          await orchestrator.initialize();
          this.orchestrators.set(convId, orchestrator);
        }

        // Process the user's message asynchronously
        orchestrator.processMessage(content).catch((error) => {
          console.error('Agent error:', error);
          this.sendError(error instanceof Error ? error.message : 'Agent failed');
        });

        break;
      }

      case 'user:action': {
        const { action, conversationId } = message as UserAction;

        if (action === 'stop' && conversationId) {
          const orchestrator = this.orchestrators.get(conversationId);
          orchestrator?.stop();
        } else if (action === 'clear' || action === 'reset') {
          // Stop and remove all orchestrators
          for (const orchestrator of this.orchestrators.values()) {
            orchestrator.stop();
          }
          this.orchestrators.clear();
        }

        break;
      }

      default:
        console.warn('Unknown message type:', message.type);
    }
  }

  private sendError(message: string): void {
    if (this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'system:error', message }));
    }
  }
}
