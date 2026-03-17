'use client';

import { motion } from 'framer-motion';
import { User, Bot } from 'lucide-react';
import { ChatMessage } from '@/lib/types';
import { formatTime, cn } from '@/lib/utils';

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  if (isSystem) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-center my-2"
      >
        <span className="text-xs text-[#604060] bg-[#1a1520] px-3 py-1 rounded-full border border-[#2a1a2a]">
          {message.content}
        </span>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className={cn('flex gap-3 mb-4', isUser ? 'flex-row-reverse' : 'flex-row')}
    >
      {/* Avatar */}
      <div
        className={cn(
          'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center',
          isUser
            ? 'bg-gradient-to-br from-blue-600 to-blue-700'
            : 'bg-gradient-to-br from-purple-600 to-purple-800'
        )}
      >
        {isUser ? (
          <User size={14} className="text-white" />
        ) : (
          <Bot size={14} className="text-white" />
        )}
      </div>

      {/* Message content */}
      <div className={cn('flex flex-col max-w-[80%]', isUser ? 'items-end' : 'items-start')}>
        <div
          className={cn(
            'rounded-xl px-4 py-3 text-sm leading-relaxed',
            isUser
              ? 'bg-blue-600/20 border border-blue-600/30 text-[#e2e8f0]'
              : 'bg-[#1a1a1a] border border-[#2a2a2a] text-[#e2e8f0]'
          )}
        >
          {/* Render message content with code block support */}
          <MessageContent content={message.content} />

          {/* Typing cursor for streaming messages */}
          {message.isStreaming && (
            <span className="typing-cursor" />
          )}
        </div>

        <span className="text-[10px] text-[#404040] mt-1 px-1">
          {formatTime(message.timestamp)}
        </span>
      </div>
    </motion.div>
  );
}

/**
 * Render message content with basic markdown support (code blocks).
 */
function MessageContent({ content }: { content: string }) {
  // Split on code blocks
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('```')) {
          const lines = part.split('\n');
          const language = lines[0].replace('```', '').trim();
          const code = lines.slice(1, -1).join('\n');

          return (
            <pre
              key={i}
              className="mt-2 mb-2 p-3 rounded-lg bg-[#0d0d0d] border border-[#2a2a2a]
                         text-xs font-mono overflow-x-auto text-[#e2e8f0]"
            >
              {language && (
                <div className="text-[#404040] text-xs mb-2 font-sans">{language}</div>
              )}
              <code>{code}</code>
            </pre>
          );
        }

        // Regular text - handle inline code and **bold**
        return (
          <span key={i}>
            {part.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((chunk, j) => {
              if (chunk.startsWith('`') && chunk.endsWith('`')) {
                return (
                  <code
                    key={j}
                    className="px-1.5 py-0.5 rounded bg-[#252525] text-purple-300 text-xs font-mono"
                  >
                    {chunk.slice(1, -1)}
                  </code>
                );
              }
              if (chunk.startsWith('**') && chunk.endsWith('**')) {
                return <strong key={j}>{chunk.slice(2, -2)}</strong>;
              }
              // Preserve line breaks
              return chunk.split('\n').map((line, k) => (
                <span key={k}>
                  {line}
                  {k < chunk.split('\n').length - 1 && <br />}
                </span>
              ));
            })}
          </span>
        );
      })}
    </>
  );
}
