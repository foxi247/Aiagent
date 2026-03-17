// ============================================================
// Shared Types for AI Coding Agent
// ============================================================

// --------------- WebSocket Message Types -------------------

export type WSMessageType =
  | 'user:message'
  | 'user:action'
  | 'agent:message'
  | 'agent:message:chunk'
  | 'agent:plan'
  | 'agent:file:create'
  | 'agent:file:edit'
  | 'agent:file:delete'
  | 'agent:file:read'
  | 'agent:command:run'
  | 'agent:command:output'
  | 'agent:command:done'
  | 'agent:status'
  | 'agent:workflow'
  | 'agent:error'
  | 'agent:done'
  | 'system:connected'
  | 'system:error';

export interface WSMessage {
  type: WSMessageType;
  conversationId?: string;
  [key: string]: unknown;
}

// Client -> Server
export interface UserMessage extends WSMessage {
  type: 'user:message';
  content: string;
  conversationId: string;
}

export interface UserAction extends WSMessage {
  type: 'user:action';
  action: 'stop' | 'clear' | 'reset';
  conversationId?: string;
}

// Server -> Client
export interface AgentMessageChunk extends WSMessage {
  type: 'agent:message:chunk';
  content: string;
  done: boolean;
}

export interface AgentPlan extends WSMessage {
  type: 'agent:plan';
  steps: string[];
}

export interface AgentFileCreate extends WSMessage {
  type: 'agent:file:create';
  path: string;
  content: string;
  language: string;
}

export interface AgentFileEdit extends WSMessage {
  type: 'agent:file:edit';
  path: string;
  content: string;
  language: string;
}

export interface AgentFileDelete extends WSMessage {
  type: 'agent:file:delete';
  path: string;
}

export interface AgentCommandRun extends WSMessage {
  type: 'agent:command:run';
  command: string;
}

export interface AgentCommandOutput extends WSMessage {
  type: 'agent:command:output';
  output: string;
  isError: boolean;
}

export interface AgentCommandDone extends WSMessage {
  type: 'agent:command:done';
  exitCode: number;
}

export type AgentStatusType =
  | 'idle'
  | 'thinking'
  | 'planning'
  | 'coding'
  | 'running'
  | 'debugging'
  | 'error'
  | 'done';

export interface AgentStatus extends WSMessage {
  type: 'agent:status';
  status: AgentStatusType;
  message?: string;
}

export interface WorkflowStep {
  id: string;
  label: string;
  status: 'pending' | 'active' | 'completed' | 'error';
}

export interface AgentWorkflow extends WSMessage {
  type: 'agent:workflow';
  steps: WorkflowStep[];
  currentStepId: string;
}

export interface AgentError extends WSMessage {
  type: 'agent:error';
  message: string;
  code?: string;
}

export interface AgentDone extends WSMessage {
  type: 'agent:done';
  summary: string;
}

// --------------- File System Types -------------------

export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
  language?: string;
  content?: string;
}

// --------------- Mistral API Types -------------------

export interface MistralMessage {
  role: 'user' | 'assistant' | 'tool' | 'system';
  content: string | MistralContentPart[];
  tool_calls?: MistralToolCall[];
  tool_call_id?: string;
  name?: string;
}

export interface MistralContentPart {
  type: 'text';
  text: string;
}

export interface MistralToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface MistralTool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, {
        type: string;
        description?: string;
        enum?: string[];
      }>;
      required: string[];
    };
  };
}

export interface MistralStreamChunk {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    delta: {
      role?: string;
      content?: string | null;
      tool_calls?: Array<{
        index: number;
        id?: string;
        type?: string;
        function?: {
          name?: string;
          arguments?: string;
        };
      }>;
    };
    finish_reason: string | null;
  }>;
}
