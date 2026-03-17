// ============================================================
// Frontend Types for AI Coding Agent
// ============================================================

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

// Chat message displayed in the UI
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
}

// Activity log item
export interface ActivityItem {
  id: string;
  type: 'plan' | 'file:create' | 'file:edit' | 'file:delete' | 'command' | 'status' | 'error' | 'done';
  message: string;
  detail?: string;
  timestamp: Date;
  status: 'pending' | 'running' | 'done' | 'error';
}

// File node in the explorer
export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
  language?: string;
  content?: string;
}

// Open file in the editor
export interface OpenFile {
  path: string;
  content: string;
  language: string;
  isDirty?: boolean;
}

// Terminal line entry
export interface TerminalLine {
  id: string;
  text: string;
  type: 'command' | 'output' | 'error' | 'info';
  timestamp: Date;
}

// Workflow step
export interface WorkflowStep {
  id: string;
  label: string;
  status: 'pending' | 'active' | 'completed' | 'error';
}

export type AgentStatus =
  | 'idle'
  | 'thinking'
  | 'planning'
  | 'coding'
  | 'running'
  | 'debugging'
  | 'error'
  | 'done';

// Agent state
export interface AgentState {
  status: AgentStatus;
  statusMessage: string;
  isConnected: boolean;
  conversationId: string | null;
  messages: ChatMessage[];
  files: FileNode[];
  openFiles: OpenFile[];
  activeFilePath: string | null;
  terminalLines: TerminalLine[];
  activityItems: ActivityItem[];
  workflowSteps: WorkflowStep[];
  currentWorkflowStep: string | null;
}
