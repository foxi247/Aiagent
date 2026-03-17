import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import {
  AgentState,
  ChatMessage,
  ActivityItem,
  FileNode,
  OpenFile,
  TerminalLine,
  WorkflowStep,
  AgentStatus,
} from '@/lib/types';

interface AgentStore extends AgentState {
  // Actions
  setConnected: (connected: boolean) => void;
  setConversationId: (id: string) => void;
  setStatus: (status: AgentStatus, message?: string) => void;

  // Chat
  addMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  appendToLastMessage: (content: string) => void;
  finalizeLastMessage: () => void;

  // Files
  setFiles: (files: FileNode[]) => void;
  openFile: (path: string, content: string, language: string) => void;
  setActiveFile: (path: string) => void;
  updateFileContent: (path: string, content: string) => void;
  closeFile: (path: string) => void;

  // Terminal
  addTerminalLine: (line: Omit<TerminalLine, 'id' | 'timestamp'>) => void;
  clearTerminal: () => void;

  // Activity
  addActivityItem: (item: Omit<ActivityItem, 'id' | 'timestamp'>) => void;
  updateLastActivity: (updates: Partial<ActivityItem>) => void;

  // Workflow
  setWorkflow: (steps: WorkflowStep[], currentStepId: string) => void;

  // Reset
  reset: () => void;
}

const DEFAULT_WORKFLOW_STEPS: WorkflowStep[] = [
  { id: 'analyze', label: 'Analyzing Request', status: 'pending' },
  { id: 'plan', label: 'Planning', status: 'pending' },
  { id: 'scaffold', label: 'Creating Files', status: 'pending' },
  { id: 'install', label: 'Installing Dependencies', status: 'pending' },
  { id: 'run', label: 'Running Project', status: 'pending' },
  { id: 'verify', label: 'Verifying', status: 'pending' },
];

const initialState: AgentState = {
  status: 'idle',
  statusMessage: 'Ready',
  isConnected: false,
  conversationId: null,
  messages: [],
  files: [],
  openFiles: [],
  activeFilePath: null,
  terminalLines: [],
  activityItems: [],
  workflowSteps: DEFAULT_WORKFLOW_STEPS,
  currentWorkflowStep: null,
};

export const useAgentStore = create<AgentStore>((set, get) => ({
  ...initialState,

  setConnected: (connected) => set({ isConnected: connected }),

  setConversationId: (id) => set({ conversationId: id }),

  setStatus: (status, message) =>
    set({ status, statusMessage: message || status }),

  // ========== Chat ==========

  addMessage: (message) =>
    set((state) => ({
      messages: [
        ...state.messages,
        { ...message, id: uuidv4(), timestamp: new Date() },
      ],
    })),

  appendToLastMessage: (content) =>
    set((state) => {
      const messages = [...state.messages];
      const last = messages[messages.length - 1];
      if (last && last.role === 'assistant' && last.isStreaming) {
        messages[messages.length - 1] = {
          ...last,
          content: last.content + content,
        };
      } else {
        // Start a new streaming message
        messages.push({
          id: uuidv4(),
          role: 'assistant',
          content,
          timestamp: new Date(),
          isStreaming: true,
        });
      }
      return { messages };
    }),

  finalizeLastMessage: () =>
    set((state) => {
      const messages = [...state.messages];
      const last = messages[messages.length - 1];
      if (last && last.isStreaming) {
        messages[messages.length - 1] = { ...last, isStreaming: false };
      }
      return { messages };
    }),

  // ========== Files ==========

  setFiles: (files) => set({ files }),

  openFile: (path, content, language) =>
    set((state) => {
      const exists = state.openFiles.find((f) => f.path === path);
      if (exists) {
        // Update content and set active
        return {
          openFiles: state.openFiles.map((f) =>
            f.path === path ? { ...f, content, language } : f
          ),
          activeFilePath: path,
        };
      }
      return {
        openFiles: [...state.openFiles, { path, content, language }],
        activeFilePath: path,
      };
    }),

  setActiveFile: (path) => set({ activeFilePath: path }),

  updateFileContent: (path, content) =>
    set((state) => ({
      openFiles: state.openFiles.map((f) =>
        f.path === path ? { ...f, content, isDirty: true } : f
      ),
    })),

  closeFile: (path) =>
    set((state) => {
      const newOpenFiles = state.openFiles.filter((f) => f.path !== path);
      const newActivePath =
        state.activeFilePath === path
          ? newOpenFiles[newOpenFiles.length - 1]?.path || null
          : state.activeFilePath;
      return { openFiles: newOpenFiles, activeFilePath: newActivePath };
    }),

  // ========== Terminal ==========

  addTerminalLine: (line) =>
    set((state) => ({
      terminalLines: [
        ...state.terminalLines,
        { ...line, id: uuidv4(), timestamp: new Date() },
      ],
    })),

  clearTerminal: () => set({ terminalLines: [] }),

  // ========== Activity ==========

  addActivityItem: (item) =>
    set((state) => ({
      activityItems: [
        ...state.activityItems,
        { ...item, id: uuidv4(), timestamp: new Date() },
      ],
    })),

  updateLastActivity: (updates) =>
    set((state) => {
      const items = [...state.activityItems];
      if (items.length > 0) {
        items[items.length - 1] = { ...items[items.length - 1], ...updates };
      }
      return { activityItems: items };
    }),

  // ========== Workflow ==========

  setWorkflow: (steps, currentStepId) =>
    set({ workflowSteps: steps, currentWorkflowStep: currentStepId }),

  // ========== Reset ==========

  reset: () => set({ ...initialState, workflowSteps: DEFAULT_WORKFLOW_STEPS }),
}));
