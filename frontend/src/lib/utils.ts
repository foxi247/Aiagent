import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind CSS classes with conflict resolution.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a date to a human-readable time string.
 */
export function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

/**
 * Get a color class for a file based on its extension.
 */
export function getFileColor(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const colors: Record<string, string> = {
    ts: 'text-blue-400',
    tsx: 'text-blue-300',
    js: 'text-yellow-400',
    jsx: 'text-yellow-300',
    py: 'text-green-400',
    go: 'text-cyan-400',
    rs: 'text-orange-400',
    java: 'text-red-400',
    json: 'text-amber-400',
    css: 'text-pink-400',
    scss: 'text-pink-300',
    html: 'text-orange-300',
    md: 'text-gray-400',
    sh: 'text-purple-400',
    yaml: 'text-teal-400',
    yml: 'text-teal-400',
    sql: 'text-blue-500',
    env: 'text-gray-500',
  };
  return colors[ext] || 'text-gray-400';
}

/**
 * Get a file icon name based on extension (for Lucide icons).
 */
export function getFileIcon(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const icons: Record<string, string> = {
    ts: 'file-code',
    tsx: 'file-code',
    js: 'file-code',
    jsx: 'file-code',
    py: 'file-code',
    go: 'file-code',
    rs: 'file-code',
    json: 'file-json',
    css: 'file-css',
    html: 'file-text',
    md: 'file-text',
    sh: 'terminal',
    env: 'file-lock',
    yaml: 'file-code',
    yml: 'file-code',
    dockerfile: 'container',
  };
  return icons[ext] || 'file';
}

/**
 * Truncate a string to a maximum length.
 */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + '...';
}

/**
 * Generate a simple diff between two strings.
 * Returns an array of diff lines.
 */
export function generateDiff(oldContent: string, newContent: string): Array<{
  type: 'added' | 'removed' | 'unchanged';
  content: string;
  lineNumber: number;
}> {
  const oldLines = oldContent.split('\n');
  const newLines = newContent.split('\n');
  const diff: Array<{ type: 'added' | 'removed' | 'unchanged'; content: string; lineNumber: number }> = [];

  let lineNum = 1;
  const maxLen = Math.max(oldLines.length, newLines.length);

  for (let i = 0; i < maxLen; i++) {
    const oldLine = oldLines[i];
    const newLine = newLines[i];

    if (oldLine === newLine) {
      diff.push({ type: 'unchanged', content: newLine || '', lineNumber: lineNum++ });
    } else {
      if (oldLine !== undefined) {
        diff.push({ type: 'removed', content: oldLine, lineNumber: lineNum });
      }
      if (newLine !== undefined) {
        diff.push({ type: 'added', content: newLine, lineNumber: lineNum++ });
      }
    }
  }

  return diff;
}
