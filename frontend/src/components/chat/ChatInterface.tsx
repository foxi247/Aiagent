'use client';

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Sparkles } from 'lucide-react';
import { MessageBubble } from './MessageBubble';
import { ChatInput } from './ChatInput';
import { useAgentStore } from '@/store/agentStore';

interface ChatInterfaceProps {
  onSend: (message: string) => void;
  onStop: () => void;
}

export function ChatInterface({ onSend, onStop }: ChatInterfaceProps) {
  const { messages, status, isConnected } = useAgentStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className="flex flex-col h-full bg-[#0d0d0d]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#1a1a1a]">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-600 to-purple-900
                          flex items-center justify-center">
            <Bot size={14} className="text-purple-200" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#e2e8f0]">AI Coding Agent</h2>
            <div className="flex items-center gap-1.5">
              <div
                className={`w-1.5 h-1.5 rounded-full ${
                  isConnected ? 'bg-green-400 status-dot-active' : 'bg-red-400'
                }`}
              />
              <span className="text-[10px] text-[#606060]">
                {isConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
          </div>
        </div>

        {/* Status badge */}
        <StatusBadge status={status} />
      </div>

      {/* Messages area */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-1"
      >
        {/* Empty state */}
        {messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center h-full text-center py-12"
          >
            <motion.div
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
              className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600/20 to-purple-900/20
                         border border-purple-600/20 flex items-center justify-center mb-4"
            >
              <Sparkles size={28} className="text-purple-400" />
            </motion.div>
            <h3 className="text-lg font-semibold text-[#e2e8f0] mb-2">
              Ready to Build
            </h3>
            <p className="text-sm text-[#606060] max-w-xs leading-relaxed">
              Describe your project and the AI agent will plan, create files,
              write code, and run commands in real time.
            </p>
          </motion.div>
        )}

        {/* Message list */}
        <AnimatePresence>
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}
        </AnimatePresence>

        {/* Thinking indicator */}
        <AnimatePresence>
          {status === 'thinking' && messages.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex items-center gap-2 py-2"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-600 to-purple-800
                              flex items-center justify-center flex-shrink-0">
                <Bot size={14} className="text-white" />
              </div>
              <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl px-4 py-3">
                <ThinkingDots />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input area */}
      <ChatInput onSend={onSend} onStop={onStop} />
    </div>
  );
}

function ThinkingDots() {
  return (
    <div className="flex items-center gap-1">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="w-2 h-2 rounded-full bg-purple-500"
          animate={{ scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }}
          transition={{
            repeat: Infinity,
            duration: 1.2,
            delay: i * 0.2,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const configs: Record<string, { label: string; color: string; dot: string }> = {
    idle: { label: 'Idle', color: 'text-[#606060] bg-[#1a1a1a]', dot: 'bg-[#404040]' },
    thinking: { label: 'Thinking', color: 'text-purple-400 bg-purple-950/30', dot: 'bg-purple-400 status-dot-active' },
    planning: { label: 'Planning', color: 'text-blue-400 bg-blue-950/30', dot: 'bg-blue-400 status-dot-active' },
    coding: { label: 'Coding', color: 'text-yellow-400 bg-yellow-950/30', dot: 'bg-yellow-400 status-dot-active' },
    running: { label: 'Running', color: 'text-green-400 bg-green-950/30', dot: 'bg-green-400 status-dot-active' },
    debugging: { label: 'Debugging', color: 'text-orange-400 bg-orange-950/30', dot: 'bg-orange-400 status-dot-active' },
    error: { label: 'Error', color: 'text-red-400 bg-red-950/30', dot: 'bg-red-400' },
    done: { label: 'Done', color: 'text-green-400 bg-green-950/30', dot: 'bg-green-400' },
  };

  const config = configs[status] || configs.idle;

  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.color}`}>
      <div className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </div>
  );
}
