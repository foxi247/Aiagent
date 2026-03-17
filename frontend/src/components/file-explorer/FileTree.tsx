'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight, ChevronDown, Folder, FolderOpen,
  FileCode, FileJson, FileText, File
} from 'lucide-react';
import { FileNode } from '@/lib/types';
import { cn, getFileColor } from '@/lib/utils';

interface FileTreeProps {
  nodes: FileNode[];
  activeFilePath: string | null;
  onFileClick: (node: FileNode) => void;
  depth?: number;
  newlyCreatedPaths?: Set<string>;
}

export function FileTree({
  nodes,
  activeFilePath,
  onFileClick,
  depth = 0,
  newlyCreatedPaths = new Set(),
}: FileTreeProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggleDir = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  return (
    <div>
      {nodes.map((node) => (
        <FileTreeNode
          key={node.path}
          node={node}
          activeFilePath={activeFilePath}
          onFileClick={onFileClick}
          expanded={expanded}
          onToggleDir={toggleDir}
          depth={depth}
          newlyCreatedPaths={newlyCreatedPaths}
        />
      ))}
    </div>
  );
}

interface FileTreeNodeProps {
  node: FileNode;
  activeFilePath: string | null;
  onFileClick: (node: FileNode) => void;
  expanded: Set<string>;
  onToggleDir: (path: string) => void;
  depth: number;
  newlyCreatedPaths: Set<string>;
}

function FileTreeNode({
  node,
  activeFilePath,
  onFileClick,
  expanded,
  onToggleDir,
  depth,
  newlyCreatedPaths,
}: FileTreeNodeProps) {
  const isExpanded = expanded.has(node.path);
  const isActive = activeFilePath === node.path;
  const isNewlyCreated = newlyCreatedPaths.has(node.path);
  const isDir = node.type === 'directory';

  const handleClick = () => {
    if (isDir) {
      onToggleDir(node.path);
    } else {
      onFileClick(node);
    }
  };

  return (
    <motion.div
      initial={isNewlyCreated ? { opacity: 0, x: -10 } : false}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2 }}
    >
      <button
        onClick={handleClick}
        className={cn(
          'w-full flex items-center gap-1.5 px-2 py-1 text-xs transition-all duration-150',
          'hover:bg-[#1a1a1a] rounded-md group text-left',
          isActive && 'bg-purple-600/10 text-purple-300',
          !isActive && 'text-[#a0a0a0]',
          isNewlyCreated && 'file-created'
        )}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {/* Directory chevron */}
        {isDir ? (
          <span className="flex-shrink-0 text-[#404040] group-hover:text-[#606060]">
            {isExpanded ? (
              <ChevronDown size={12} />
            ) : (
              <ChevronRight size={12} />
            )}
          </span>
        ) : (
          <span className="w-3 flex-shrink-0" />
        )}

        {/* Icon */}
        <span className="flex-shrink-0">
          {isDir ? (
            isExpanded ? (
              <FolderOpen size={14} className="text-yellow-400/70" />
            ) : (
              <Folder size={14} className="text-yellow-400/70" />
            )
          ) : (
            <FileIcon filename={node.name} />
          )}
        </span>

        {/* Name */}
        <span
          className={cn(
            'truncate text-xs font-mono',
            isDir ? 'text-[#c0c0c0]' : getFileColor(node.name),
            isActive && 'text-purple-300 font-medium'
          )}
        >
          {node.name}
        </span>

        {/* New badge */}
        {isNewlyCreated && (
          <motion.span
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ delay: 2, duration: 0.5 }}
            className="ml-auto flex-shrink-0 text-[9px] px-1 py-0.5 rounded bg-purple-600/30
                       text-purple-400 font-sans"
          >
            new
          </motion.span>
        )}
      </button>

      {/* Children */}
      {isDir && node.children && (
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <FileTree
                nodes={node.children}
                activeFilePath={activeFilePath}
                onFileClick={onFileClick}
                depth={depth + 1}
                newlyCreatedPaths={newlyCreatedPaths}
              />
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </motion.div>
  );
}

function FileIcon({ filename }: { filename: string }) {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const colorClass = getFileColor(filename);

  if (['ts', 'tsx', 'js', 'jsx', 'py', 'go', 'rs', 'java', 'cs', 'cpp', 'c', 'sh'].includes(ext)) {
    return <FileCode size={13} className={colorClass} />;
  }
  if (ext === 'json') {
    return <FileJson size={13} className={colorClass} />;
  }
  if (['md', 'txt', 'html', 'css', 'scss'].includes(ext)) {
    return <FileText size={13} className={colorClass} />;
  }
  return <File size={13} className={colorClass} />;
}
