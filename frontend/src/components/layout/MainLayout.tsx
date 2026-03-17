'use client';

import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { FileExplorer } from '@/components/file-explorer/FileExplorer';
import { CodeEditor } from '@/components/code-editor/CodeEditor';
import { Terminal } from '@/components/terminal/Terminal';
import { AgentActivity } from '@/components/agent-activity/AgentActivity';
import { WorkflowDiagram } from '@/components/workflow/WorkflowDiagram';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useAgentStore } from '@/store/agentStore';

export function MainLayout() {
  const { sendMessage, sendAction } = useWebSocket();
  const { addMessage, reset } = useAgentStore();

  const handleSend = useCallback((content: string) => {
    // Add user message to local state immediately
    addMessage({ role: 'user', content });
    // Send to backend
    sendMessage(content);
  }, [addMessage, sendMessage]);

  const handleStop = useCallback(() => {
    sendAction('stop');
  }, [sendAction]);

  const handleReset = useCallback(() => {
    sendAction('reset');
    reset();
  }, [sendAction, reset]);

  return (
    <div className="flex h-screen bg-[#0d0d0d] overflow-hidden">
      {/* ===== Left Sidebar: File Explorer ===== */}
      <div className="w-56 flex-shrink-0 flex flex-col border-r border-[#1a1a1a]">
        <FileExplorer />
      </div>

      {/* ===== Main Content Area ===== */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Top row: Chat + Activity */}
        <div className="flex h-[55%] border-b border-[#1a1a1a]">

          {/* Chat Interface */}
          <div className="w-[45%] flex-shrink-0 border-r border-[#1a1a1a]">
            <ChatInterface onSend={handleSend} onStop={handleStop} />
          </div>

          {/* Code Editor */}
          <div className="flex-1 min-w-0">
            <CodeEditor />
          </div>

          {/* Agent Activity Sidebar */}
          <div className="w-56 flex-shrink-0 border-l border-[#1a1a1a]">
            <AgentActivity />
          </div>
        </div>

        {/* Bottom row: Workflow + Terminal */}
        <div className="flex h-[45%]">

          {/* Workflow Diagram */}
          <div className="flex-shrink-0" style={{ width: '45%' }}>
            <WorkflowDiagram />
          </div>

          {/* Terminal */}
          <div className="flex-1 min-w-0 border-l border-[#1a1a1a]">
            <Terminal />
          </div>
        </div>
      </div>
    </div>
  );
}
