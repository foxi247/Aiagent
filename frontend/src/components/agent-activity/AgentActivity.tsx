'use client';

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Zap } from 'lucide-react';
import { ActivityStep } from './ActivityStep';
import { useAgentStore } from '@/store/agentStore';

export function AgentActivity() {
  const { activityItems, status, statusMessage } = useAgentStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to latest activity
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activityItems]);

  const isActive = ['thinking', 'planning', 'coding', 'running', 'debugging'].includes(status);

  return (
    <div className="flex flex-col h-full bg-[#0d0d0d]">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-[#1a1a1a] flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full transition-colors ${
            isActive ? 'bg-purple-400 status-dot-active' : 'bg-[#303030]'
          }`} />
          <Activity size={13} className="text-[#606060]" />
          <span className="text-xs font-medium text-[#606060] uppercase tracking-wider">
            Activity
          </span>
        </div>
        <span className="text-[10px] text-[#404040]">
          {activityItems.length} actions
        </span>
      </div>

      {/* Current status banner */}
      <AnimatePresence>
        {isActive && statusMessage && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-b border-purple-800/20 overflow-hidden"
          >
            <div className="flex items-center gap-2 px-3 py-2 bg-purple-950/20">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
              >
                <Zap size={11} className="text-purple-400" />
              </motion.div>
              <span className="text-[11px] text-purple-300 truncate">
                {statusMessage}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Activity list */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2">
        {activityItems.length === 0 ? (
          <EmptyActivity />
        ) : (
          <AnimatePresence>
            {activityItems.map((item, index) => (
              <ActivityStep key={item.id} item={item} index={index} />
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function EmptyActivity() {
  return (
    <div className="flex flex-col items-center justify-center h-full py-8 text-center">
      <motion.div
        animate={{ opacity: [0.3, 0.6, 0.3] }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="w-10 h-10 rounded-xl bg-[#1a1a1a] border border-[#2a2a2a]
                   flex items-center justify-center mb-3"
      >
        <Activity size={16} className="text-[#303030]" />
      </motion.div>
      <p className="text-xs text-[#404040]">
        Agent actions will appear here
      </p>
    </div>
  );
}
