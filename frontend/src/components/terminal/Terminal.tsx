'use client';

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal as TerminalIcon, Trash2, ChevronRight } from 'lucide-react';
import { useAgentStore } from '@/store/agentStore';
import { TerminalLine } from '@/lib/types';
import { cn } from '@/lib/utils';

export function Terminal() {
  const { terminalLines, clearTerminal, status } = useAgentStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const isRunning = status === 'running';

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [terminalLines]);

  return (
    <div className="flex flex-col h-full bg-[#0a0a0a]">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-[#1a1a1a] flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className={cn(
            'w-2 h-2 rounded-full transition-colors',
            isRunning ? 'bg-green-400 status-dot-active' : 'bg-[#303030]'
          )} />
          <TerminalIcon size={13} className="text-[#606060]" />
          <span className="text-xs font-medium text-[#606060] uppercase tracking-wider">
            Terminal
          </span>
          {isRunning && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-[10px] text-green-400 bg-green-950/30 px-2 py-0.5 rounded-full"
            >
              Running
            </motion.span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] text-[#404040]">
            {terminalLines.length} lines
          </span>
          <button
            onClick={clearTerminal}
            className="text-[#404040] hover:text-[#a0a0a0] transition-colors"
            title="Clear terminal"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Terminal output */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-3 font-mono text-xs leading-5"
      >
        {terminalLines.length === 0 ? (
          <div className="flex items-center gap-2 text-[#303030]">
            <ChevronRight size={12} />
            <span>Terminal output will appear here...</span>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {terminalLines.map((line) => (
              <TerminalLineComponent key={line.id} line={line} />
            ))}
          </AnimatePresence>
        )}

        {/* Running cursor */}
        {isRunning && (
          <motion.div
            animate={{ opacity: [1, 0] }}
            transition={{ repeat: Infinity, duration: 0.8 }}
            className="inline-block w-2 h-3 bg-green-400 ml-1"
          />
        )}
      </div>
    </div>
  );
}

function TerminalLineComponent({ line }: { line: TerminalLine }) {
  const styleMap: Record<string, string> = {
    command: 'terminal-command',
    output: 'terminal-text',
    error: 'terminal-error',
    info: 'terminal-info',
  };

  const prefixMap: Record<string, string> = {
    command: '$ ',
    info: '  ',
    error: '  ',
    output: '  ',
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -5 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.1 }}
      className={cn('whitespace-pre-wrap break-all', styleMap[line.type] || 'terminal-text')}
    >
      <span className="select-none opacity-50">{prefixMap[line.type] || '  '}</span>
      {line.text}
    </motion.div>
  );
}
