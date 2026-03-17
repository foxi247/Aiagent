'use client';

import { useState, useRef, KeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Square, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAgentStore } from '@/store/agentStore';

interface ChatInputProps {
  onSend: (message: string) => void;
  onStop: () => void;
  disabled?: boolean;
}

const EXAMPLE_PROMPTS = [
  'Build a REST API with Express and TypeScript',
  'Create a React todo app with local storage',
  'Build a Python Flask web scraper',
  'Create a Next.js SaaS landing page',
  'Build a CLI tool in Node.js',
];

export function ChatInput({ onSend, onStop, disabled }: ChatInputProps) {
  const [value, setValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { status } = useAgentStore();

  const isRunning = ['thinking', 'planning', 'coding', 'running', 'debugging'].includes(status);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || isRunning) return;

    onSend(trimmed);
    setValue('');

    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  };

  return (
    <div className="p-4 border-t border-[#2a2a2a]">
      {/* Example prompts - show when empty and not running */}
      <AnimatePresence>
        {!value && !isRunning && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mb-3 flex flex-wrap gap-2"
          >
            {EXAMPLE_PROMPTS.slice(0, 3).map((prompt) => (
              <button
                key={prompt}
                onClick={() => {
                  setValue(prompt);
                  textareaRef.current?.focus();
                }}
                className="text-xs px-3 py-1.5 rounded-full border border-[#2a2a2a] text-[#606060]
                           hover:border-purple-600 hover:text-purple-400 transition-all duration-200
                           bg-[#111] hover:bg-purple-950/20"
              >
                {prompt}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input area */}
      <motion.div
        className={cn(
          'relative flex items-end gap-3 rounded-xl border transition-all duration-200',
          'bg-[#1a1a1a] p-3',
          isFocused
            ? 'border-purple-600 shadow-[0_0_0_1px_rgba(124,58,237,0.3)]'
            : 'border-[#2a2a2a]'
        )}
        animate={isFocused ? { scale: 1 } : { scale: 1 }}
      >
        {/* Sparkles icon */}
        <div className="flex-shrink-0 mb-1">
          <Sparkles
            size={18}
            className={cn(
              'transition-colors duration-200',
              isFocused ? 'text-purple-400' : 'text-[#404040]'
            )}
          />
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder="Describe what you want to build..."
          disabled={disabled}
          rows={1}
          className={cn(
            'flex-1 bg-transparent resize-none outline-none text-sm',
            'text-[#f0f0f0] placeholder-[#404040]',
            'leading-relaxed min-h-[24px] max-h-[200px]',
            'font-mono'
          )}
          style={{ height: 'auto' }}
        />

        {/* Action button */}
        <div className="flex-shrink-0 mb-0.5">
          {isRunning ? (
            <motion.button
              onClick={onStop}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/20
                         border border-red-500/30 text-red-400 hover:bg-red-500/30
                         transition-all text-xs font-medium"
            >
              <Square size={12} />
              Stop
            </motion.button>
          ) : (
            <motion.button
              onClick={handleSend}
              disabled={!value.trim() || disabled}
              whileHover={value.trim() ? { scale: 1.05 } : {}}
              whileTap={value.trim() ? { scale: 0.95 } : {}}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium',
                'transition-all duration-200',
                value.trim()
                  ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-[0_0_10px_rgba(124,58,237,0.3)]'
                  : 'bg-[#252525] text-[#404040] cursor-not-allowed'
              )}
            >
              <Send size={12} />
              Send
            </motion.button>
          )}
        </div>
      </motion.div>

      {/* Hint text */}
      <p className="mt-2 text-xs text-[#404040] text-center">
        Press <kbd className="px-1 py-0.5 rounded bg-[#252525] text-[#606060] text-xs">Enter</kbd> to send,{' '}
        <kbd className="px-1 py-0.5 rounded bg-[#252525] text-[#606060] text-xs">Shift+Enter</kbd> for new line
      </p>
    </div>
  );
}
