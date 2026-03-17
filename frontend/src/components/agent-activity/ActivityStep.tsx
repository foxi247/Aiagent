'use client';

import { motion } from 'framer-motion';
import {
  FilePlus, FileEdit, FileX, Terminal, CheckCircle,
  AlertCircle, Loader2, Lightbulb, Zap
} from 'lucide-react';
import { ActivityItem } from '@/lib/types';
import { formatTime, cn } from '@/lib/utils';

interface ActivityStepProps {
  item: ActivityItem;
  index: number;
}

const typeConfig = {
  'file:create': {
    icon: FilePlus,
    color: 'text-green-400',
    bgColor: 'bg-green-950/20',
    borderColor: 'border-green-800/30',
    label: 'Created',
  },
  'file:edit': {
    icon: FileEdit,
    color: 'text-blue-400',
    bgColor: 'bg-blue-950/20',
    borderColor: 'border-blue-800/30',
    label: 'Edited',
  },
  'file:delete': {
    icon: FileX,
    color: 'text-red-400',
    bgColor: 'bg-red-950/20',
    borderColor: 'border-red-800/30',
    label: 'Deleted',
  },
  'command': {
    icon: Terminal,
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-950/20',
    borderColor: 'border-yellow-800/30',
    label: 'Command',
  },
  'plan': {
    icon: Lightbulb,
    color: 'text-purple-400',
    bgColor: 'bg-purple-950/20',
    borderColor: 'border-purple-800/30',
    label: 'Plan',
  },
  'status': {
    icon: Zap,
    color: 'text-cyan-400',
    bgColor: 'bg-cyan-950/20',
    borderColor: 'border-cyan-800/30',
    label: 'Status',
  },
  'error': {
    icon: AlertCircle,
    color: 'text-red-400',
    bgColor: 'bg-red-950/20',
    borderColor: 'border-red-800/30',
    label: 'Error',
  },
  'done': {
    icon: CheckCircle,
    color: 'text-green-400',
    bgColor: 'bg-green-950/20',
    borderColor: 'border-green-800/30',
    label: 'Done',
  },
};

export function ActivityStep({ item, index }: ActivityStepProps) {
  const config = typeConfig[item.type] || typeConfig['status'];
  const Icon = config.icon;
  const isRunning = item.status === 'running';

  return (
    <motion.div
      initial={{ opacity: 0, x: -20, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={{ delay: index * 0.05, type: 'spring', stiffness: 300, damping: 30 }}
      className={cn(
        'flex items-start gap-3 p-3 rounded-lg border transition-all duration-300',
        config.bgColor,
        config.borderColor,
        isRunning && 'activity-running ring-1 ring-purple-600/20'
      )}
    >
      {/* Icon */}
      <div className={cn('flex-shrink-0 mt-0.5', config.color)}>
        {isRunning ? (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          >
            <Loader2 size={14} />
          </motion.div>
        ) : (
          <Icon size={14} />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className={cn('text-xs font-medium truncate', config.color)}>
            {item.message}
          </span>
          <span className="text-[10px] text-[#404040] flex-shrink-0">
            {formatTime(item.timestamp)}
          </span>
        </div>

        {item.detail && (
          <p className="text-[11px] text-[#606060] mt-0.5 truncate">
            {item.detail}
          </p>
        )}

        {/* Running progress bar */}
        {isRunning && (
          <motion.div
            className="mt-2 h-0.5 bg-[#1a1a1a] rounded-full overflow-hidden"
          >
            <motion.div
              className="h-full bg-purple-600 rounded-full"
              animate={{ x: ['-100%', '200%'] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
              style={{ width: '40%' }}
            />
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
