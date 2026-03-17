'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderTree, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react';
import { FileTree } from './FileTree';
import { useAgentStore } from '@/store/agentStore';
import { FileNode } from '@/lib/types';

export function FileExplorer() {
  const { files, activeFilePath, openFile, activityItems } = useAgentStore();
  const [newlyCreatedPaths, setNewlyCreatedPaths] = useState<Set<string>>(new Set());
  const prevFilesRef = useRef<FileNode[]>([]);

  // Track newly created files for animation
  useEffect(() => {
    const prevPaths = new Set(flattenPaths(prevFilesRef.current));
    const currentPaths = flattenPaths(files);
    const newPaths = currentPaths.filter((p) => !prevPaths.has(p));

    if (newPaths.length > 0) {
      setNewlyCreatedPaths(new Set(newPaths));
      // Clear the "new" markers after a few seconds
      const timer = setTimeout(() => {
        setNewlyCreatedPaths(new Set());
      }, 3000);

      prevFilesRef.current = files;
      return () => clearTimeout(timer);
    }

    prevFilesRef.current = files;
  }, [files]);

  const handleFileClick = async (node: FileNode) => {
    if (node.type !== 'file') return;

    // Find the file content from already opened files
    const { openFiles } = useAgentStore.getState();
    const alreadyOpen = openFiles.find((f) => f.path === node.path);

    if (alreadyOpen) {
      useAgentStore.getState().setActiveFile(node.path);
    } else {
      // File content will be fetched from backend or from activity
      // For now, show a placeholder
      openFile(node.path, '// Loading...', node.language || 'plaintext');
    }
  };

  const totalFiles = flattenPaths(files).length;

  return (
    <div className="flex flex-col h-full bg-[#0d0d0d] border-r border-[#1a1a1a]">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-[#1a1a1a]">
        <div className="flex items-center gap-2">
          <FolderTree size={14} className="text-yellow-400/70" />
          <span className="text-xs font-semibold text-[#a0a0a0] uppercase tracking-wider">
            Explorer
          </span>
        </div>
        {totalFiles > 0 && (
          <span className="text-[10px] text-[#404040] bg-[#1a1a1a] px-1.5 py-0.5 rounded">
            {totalFiles} file{totalFiles !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* File tree */}
      <div className="flex-1 overflow-y-auto py-1">
        {files.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="px-1">
            {/* Project root */}
            <ProjectRoot files={files} />
            <FileTree
              nodes={files}
              activeFilePath={activeFilePath}
              onFileClick={handleFileClick}
              depth={1}
              newlyCreatedPaths={newlyCreatedPaths}
            />
          </div>
        )}
      </div>

      {/* Footer stats */}
      {files.length > 0 && (
        <div className="px-3 py-2 border-t border-[#1a1a1a]">
          <div className="text-[10px] text-[#404040]">
            {totalFiles} files generated
          </div>
        </div>
      )}
    </div>
  );
}

function ProjectRoot({ files }: { files: FileNode[] }) {
  return (
    <div className="flex items-center gap-1.5 px-2 py-1 text-xs text-[#606060]">
      <ChevronDown size={12} />
      <span className="text-[#a0a0a0] font-medium font-mono">project</span>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full py-12 px-4 text-center">
      <motion.div
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ repeat: Infinity, duration: 3 }}
        className="w-12 h-12 rounded-xl bg-[#1a1a1a] border border-[#2a2a2a]
                   flex items-center justify-center mb-3"
      >
        <FolderTree size={20} className="text-[#404040]" />
      </motion.div>
      <p className="text-xs text-[#404040] leading-relaxed">
        Files will appear here as the agent creates them
      </p>
    </div>
  );
}

/**
 * Get all file paths from a file tree (flattened).
 */
function flattenPaths(nodes: FileNode[]): string[] {
  const paths: string[] = [];
  function traverse(nodes: FileNode[]) {
    for (const node of nodes) {
      paths.push(node.path);
      if (node.children) traverse(node.children);
    }
  }
  traverse(nodes);
  return paths;
}
