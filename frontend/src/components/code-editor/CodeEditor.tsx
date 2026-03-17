'use client';

import { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import dynamic from 'next/dynamic';
import { X, Code2, GitCompare, Copy, Check } from 'lucide-react';
import { useAgentStore } from '@/store/agentStore';
import { cn, getFileColor } from '@/lib/utils';

// Dynamically import Monaco Editor (SSR incompatible)
const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

export function CodeEditor() {
  const { openFiles, activeFilePath, setActiveFile, closeFile } = useAgentStore();
  const [copied, setCopied] = useState(false);
  const activeFile = openFiles.find((f) => f.path === activeFilePath);
  const prevContent = useRef<string>('');
  const [showDiff, setShowDiff] = useState(false);

  // Track content changes for diff view
  useEffect(() => {
    if (activeFile && activeFile.content !== prevContent.current) {
      if (prevContent.current && activeFile.content !== prevContent.current) {
        // Content changed - briefly show diff indicator
        setShowDiff(true);
        const timer = setTimeout(() => setShowDiff(false), 3000);
        return () => clearTimeout(timer);
      }
      prevContent.current = activeFile.content;
    }
  }, [activeFile?.content]);

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e]">
      {/* Tab bar */}
      <div className="flex items-center bg-[#111111] border-b border-[#1a1a1a] overflow-x-auto">
        {openFiles.map((file) => {
          const filename = file.path.split('/').pop() || file.path;
          const isActive = file.path === activeFilePath;

          return (
            <motion.button
              key={file.path}
              onClick={() => setActiveFile(file.path)}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 text-xs border-r border-[#1a1a1a]',
                'whitespace-nowrap transition-all duration-150 group min-w-[120px]',
                isActive
                  ? 'bg-[#1e1e1e] text-[#e2e8f0] border-t border-t-purple-600'
                  : 'text-[#606060] hover:bg-[#161616] hover:text-[#a0a0a0]'
              )}
            >
              <span className={cn('truncate max-w-[100px] font-mono', getFileColor(filename))}>
                {filename}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeFile(file.path);
                }}
                className="opacity-0 group-hover:opacity-100 text-[#404040]
                           hover:text-[#f0f0f0] transition-all p-0.5 rounded"
              >
                <X size={10} />
              </button>
            </motion.button>
          );
        })}
      </div>

      {/* Editor area */}
      {activeFile ? (
        <div className="flex-1 relative overflow-hidden">
          {/* Toolbar */}
          <div className="absolute top-2 right-3 z-10 flex items-center gap-2">
            <AnimatePresence>
              {showDiff && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="flex items-center gap-1 text-[10px] text-yellow-400
                             bg-yellow-950/40 border border-yellow-800/30 px-2 py-1 rounded-full"
                >
                  <GitCompare size={10} />
                  File updated
                </motion.div>
              )}
            </AnimatePresence>

            <button
              onClick={handleCopy}
              className="flex items-center gap-1 text-[10px] text-[#606060]
                         hover:text-[#a0a0a0] bg-[#1a1a1a] border border-[#2a2a2a]
                         px-2 py-1 rounded transition-all"
            >
              {copied ? (
                <><Check size={10} className="text-green-400" /> Copied</>
              ) : (
                <><Copy size={10} /> Copy</>
              )}
            </button>
          </div>

          {/* Monaco Editor */}
          <MonacoEditor
            height="100%"
            language={activeFile.language}
            value={activeFile.content}
            theme="vs-dark"
            options={{
              readOnly: false,
              minimap: { enabled: true },
              fontSize: 13,
              fontFamily: 'JetBrains Mono, Fira Code, monospace',
              lineNumbers: 'on',
              scrollBeyondLastLine: false,
              automaticLayout: true,
              padding: { top: 12, bottom: 12 },
              smoothScrolling: true,
              cursorBlinking: 'smooth',
              cursorSmoothCaretAnimation: 'on',
              renderLineHighlight: 'gutter',
              bracketPairColorization: { enabled: true },
              formatOnPaste: true,
              wordWrap: 'on',
            }}
            onChange={(value) => {
              if (value !== undefined) {
                useAgentStore.getState().updateFileContent(activeFile.path, value);
              }
            }}
            onMount={(editor, monaco) => {
              // Custom dark theme
              monaco.editor.defineTheme('agent-dark', {
                base: 'vs-dark',
                inherit: true,
                rules: [
                  { token: '', foreground: 'e2e8f0', background: '1e1e1e' },
                  { token: 'comment', foreground: '4a5568', fontStyle: 'italic' },
                  { token: 'keyword', foreground: 'b794f4' },
                  { token: 'string', foreground: '68d391' },
                  { token: 'number', foreground: 'f6ad55' },
                  { token: 'type', foreground: '63b3ed' },
                ],
                colors: {
                  'editor.background': '#1e1e1e',
                  'editor.foreground': '#e2e8f0',
                  'editor.lineHighlightBackground': '#252525',
                  'editorLineNumber.foreground': '#3a3a3a',
                  'editorLineNumber.activeForeground': '#606060',
                  'editor.selectionBackground': '#7c3aed40',
                  'editor.findMatchBackground': '#7c3aed60',
                  'editorCursor.foreground': '#7c3aed',
                  'editorWidget.background': '#1a1a1a',
                  'editorWidget.border': '#2a2a2a',
                },
              });
              monaco.editor.setTheme('agent-dark');
            }}
          />
        </div>
      ) : (
        <EmptyEditor />
      )}
    </div>
  );
}

function EmptyEditor() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center">
      <motion.div
        animate={{ opacity: [0.4, 0.7, 0.4] }}
        transition={{ repeat: Infinity, duration: 3 }}
        className="w-16 h-16 rounded-2xl bg-[#1a1a1a] border border-[#2a2a2a]
                   flex items-center justify-center mb-4"
      >
        <Code2 size={28} className="text-[#303030]" />
      </motion.div>
      <p className="text-sm text-[#404040]">
        Select a file to view its contents
      </p>
      <p className="text-xs text-[#303030] mt-1">
        Files will appear as the agent creates them
      </p>
    </div>
  );
}
