'use client';

import { useEffect, useRef, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useAgentStore } from '@/store/agentStore';
import { FileNode } from '@/lib/types';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001/ws';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyMessage = Record<string, any>;

/**
 * WebSocket hook that manages the connection to the backend agent server.
 * Handles all incoming message types and updates the Zustand store accordingly.
 */
export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<NodeJS.Timeout>();
  const conversationIdRef = useRef<string>(uuidv4());

  const {
    setConnected,
    setConversationId,
    setStatus,
    addMessage,
    appendToLastMessage,
    finalizeLastMessage,
    setFiles,
    openFile,
    addTerminalLine,
    addActivityItem,
    setWorkflow,
  } = useAgentStore();

  const handleMessage = useCallback((event: MessageEvent) => {
    let message: AnyMessage;
    try {
      message = JSON.parse(event.data);
    } catch {
      console.error('Failed to parse WebSocket message:', event.data);
      return;
    }

    switch (message.type) {
      case 'system:connected':
        setStatus('idle', 'Connected to agent');
        setConversationId(conversationIdRef.current);
        break;

      case 'agent:message:chunk': {
        const content = message.content as string;
        const done = message.done as boolean;
        if (content) {
          appendToLastMessage(content);
        }
        if (done) {
          finalizeLastMessage();
        }
        break;
      }

      case 'agent:file:create': {
        const { path, content, language, files } = message as {
          path: string; content: string; language: string; files?: FileNode[];
        };
        if (files) setFiles(files);
        openFile(path, content, language);
        addActivityItem({
          type: 'file:create',
          message: `Created ${path}`,
          detail: `${content.split('\n').length} lines`,
          status: 'done',
        });
        addTerminalLine({ text: `✅ Created: ${path}`, type: 'info' });
        break;
      }

      case 'agent:file:edit': {
        const { path, content, language, files } = message as {
          path: string; content: string; language: string; files?: FileNode[];
        };
        if (files) setFiles(files);
        openFile(path, content, language);
        addActivityItem({
          type: 'file:edit',
          message: `Edited ${path}`,
          status: 'done',
        });
        addTerminalLine({ text: `✏️  Edited: ${path}`, type: 'info' });
        break;
      }

      case 'agent:file:delete': {
        const { path, files } = message as { path: string; files?: FileNode[] };
        if (files) setFiles(files);
        addActivityItem({
          type: 'file:delete',
          message: `Deleted ${path}`,
          status: 'done',
        });
        break;
      }

      case 'agent:command:run': {
        const command = message.command as string;
        addActivityItem({
          type: 'command',
          message: `$ ${command}`,
          status: 'running',
        });
        addTerminalLine({ text: `$ ${command}`, type: 'command' });
        break;
      }

      case 'agent:command:output': {
        const output = message.output as string;
        const isError = message.isError as boolean;
        const lines = output.split('\n');
        for (const line of lines) {
          if (line) {
            addTerminalLine({ text: line, type: isError ? 'error' : 'output' });
          }
        }
        break;
      }

      case 'agent:command:done': {
        const exitCode = message.exitCode as number;
        const success = exitCode === 0;
        addTerminalLine({
          text: `Process exited with code ${exitCode}`,
          type: success ? 'info' : 'error',
        });
        useAgentStore.getState().updateLastActivity({
          status: success ? 'done' : 'error',
        });
        break;
      }

      case 'agent:status': {
        const agentStatus = message.status as string;
        const statusMsg = message.message as string | undefined;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        setStatus(agentStatus as any, statusMsg);
        break;
      }

      case 'agent:workflow': {
        const steps = message.steps as AnyMessage[];
        const currentStepId = message.currentStepId as string;
        setWorkflow(steps as any, currentStepId);
        break;
      }

      case 'agent:done': {
        const summary = message.summary as string;
        addActivityItem({
          type: 'done',
          message: 'Task completed!',
          detail: summary,
          status: 'done',
        });
        setStatus('done', 'All done!');
        break;
      }

      case 'agent:error': {
        const errorMsg = message.message as string;
        addMessage({
          role: 'system',
          content: `⚠️ Error: ${errorMsg}`,
        });
        addActivityItem({
          type: 'error',
          message: errorMsg,
          status: 'error',
        });
        setStatus('error', errorMsg);
        break;
      }

      case 'system:error': {
        const errorMsg = message.message as string;
        console.error('System error:', errorMsg);
        setStatus('error', errorMsg);
        break;
      }
    }
  }, [
    setConnected, setConversationId, setStatus, addMessage,
    appendToLastMessage, finalizeLastMessage, setFiles, openFile,
    addTerminalLine, addActivityItem, setWorkflow,
  ]);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        console.log('✅ WebSocket connected');
      };

      ws.onmessage = handleMessage;

      ws.onclose = () => {
        setConnected(false);
        setStatus('idle', 'Disconnected - reconnecting...');
        console.log('❌ WebSocket disconnected, reconnecting in 3s...');
        reconnectTimerRef.current = setTimeout(connect, 3000);
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setStatus('error', 'Connection error');
      };
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      reconnectTimerRef.current = setTimeout(connect, 5000);
    }
  }, [handleMessage, setConnected, setStatus]);

  useEffect(() => {
    connect();

    return () => {
      clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  /**
   * Send a user message to the agent.
   */
  const sendMessage = useCallback((content: string) => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) {
      console.error('WebSocket is not connected');
      return;
    }

    wsRef.current.send(JSON.stringify({
      type: 'user:message',
      content,
      conversationId: conversationIdRef.current,
    }));
  }, []);

  /**
   * Send a control action to the agent.
   */
  const sendAction = useCallback((action: 'stop' | 'clear' | 'reset') => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return;

    wsRef.current.send(JSON.stringify({
      type: 'user:action',
      action,
      conversationId: conversationIdRef.current,
    }));

    if (action === 'reset') {
      conversationIdRef.current = uuidv4();
    }
  }, []);

  return { sendMessage, sendAction };
}
