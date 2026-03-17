'use client';

import { motion } from 'framer-motion';
import {
  Brain, FileCode, Package, Play, CheckCircle2,
  AlertCircle, Clock, Loader2, Search, type LucideIcon
} from 'lucide-react';
import { useAgentStore } from '@/store/agentStore';
import { WorkflowStep } from '@/lib/types';
import { cn } from '@/lib/utils';

const STEP_ICONS: Record<string, LucideIcon> = {
  analyze: Search,
  plan: Brain,
  scaffold: FileCode,
  install: Package,
  run: Play,
  verify: CheckCircle2,
};

export function WorkflowDiagram() {
  const { workflowSteps, currentWorkflowStep } = useAgentStore();

  return (
    <div className="flex flex-col h-full bg-[#0d0d0d] border-t border-[#1a1a1a]">
      {/* Header */}
      <div className="px-3 py-2 border-b border-[#1a1a1a] flex-shrink-0">
        <span className="text-xs font-medium text-[#606060] uppercase tracking-wider">
          Workflow
        </span>
      </div>

      {/* Steps - horizontal layout */}
      <div className="flex-1 flex items-center px-3 overflow-x-auto">
        <div className="flex items-center gap-0 w-full min-w-max">
          {workflowSteps.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <WorkflowNode step={step} />
              {index < workflowSteps.length - 1 && (
                <WorkflowConnector
                  active={step.status === 'completed'}
                  currentActive={step.id === currentWorkflowStep}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function WorkflowNode({ step }: { step: WorkflowStep }) {
  const Icon = STEP_ICONS[step.id] || Clock;
  const isActive = step.status === 'active';
  const isCompleted = step.status === 'completed';
  const isError = step.status === 'error';

  return (
    <div className="flex flex-col items-center gap-1 px-2">
      {/* Node circle */}
      <motion.div
        animate={
          isActive
            ? { scale: [1, 1.1, 1], boxShadow: ['0 0 0px rgba(124,58,237,0)', '0 0 15px rgba(124,58,237,0.6)', '0 0 0px rgba(124,58,237,0)'] }
            : {}
        }
        transition={{ repeat: Infinity, duration: 2 }}
        className={cn(
          'w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300',
          isCompleted && 'bg-green-900/40 border border-green-600/40',
          isActive && 'bg-purple-900/40 border border-purple-500/60 glow-border',
          isError && 'bg-red-900/40 border border-red-600/40',
          step.status === 'pending' && 'bg-[#1a1a1a] border border-[#2a2a2a]'
        )}
      >
        {isCompleted ? (
          <CheckCircle2 size={14} className="text-green-400" />
        ) : isError ? (
          <AlertCircle size={14} className="text-red-400" />
        ) : isActive ? (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
          >
            <Loader2 size={14} className="text-purple-400" />
          </motion.div>
        ) : (
          <Icon size={14} className="text-[#404040]" />
        )}
      </motion.div>

      {/* Label */}
      <span
        className={cn(
          'text-[9px] text-center leading-tight max-w-[60px] transition-colors duration-300',
          isCompleted && 'text-green-500',
          isActive && 'text-purple-400 font-medium',
          isError && 'text-red-400',
          step.status === 'pending' && 'text-[#404040]'
        )}
      >
        {step.label}
      </span>
    </div>
  );
}

function WorkflowConnector({ active, currentActive }: { active: boolean; currentActive: boolean }) {
  return (
    <div className="relative w-8 h-0.5 mx-0.5 flex-shrink-0">
      <div className="absolute inset-0 bg-[#2a2a2a] rounded-full" />
      {active && (
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.5 }}
          className="absolute inset-0 bg-green-600/60 rounded-full origin-left"
        />
      )}
      {currentActive && (
        <motion.div
          className="absolute inset-0 rounded-full overflow-hidden"
        >
          <motion.div
            className="h-full bg-purple-500/80 rounded-full"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ repeat: Infinity, duration: 1, ease: 'easeInOut' }}
            style={{ width: '50%' }}
          />
        </motion.div>
      )}
    </div>
  );
}
