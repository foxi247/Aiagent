import { promises as fs, Dirent } from 'fs';
import path from 'path';
import { config } from '../config';
import { FileNode } from '../types';

/**
 * Sandboxed file system service.
 * All operations are restricted to the sandbox directory for security.
 */
export class FileSystemService {
  private sandboxDir: string;

  constructor(projectId: string) {
    // Each project gets its own subdirectory in the sandbox
    this.sandboxDir = path.join(config.sandbox.dir, projectId);
  }

  /**
   * Resolve a path within the sandbox, preventing path traversal attacks.
   */
  private resolveSafePath(filePath: string): string {
    // Remove leading slash if present, then resolve within sandbox
    const cleanPath = filePath.replace(/^\/+/, '');
    const resolved = path.resolve(this.sandboxDir, cleanPath);

    // Security check: ensure the resolved path is within the sandbox
    if (!resolved.startsWith(this.sandboxDir)) {
      throw new Error(`Path traversal detected: ${filePath}`);
    }

    return resolved;
  }

  /**
   * Initialize the project sandbox directory.
   */
  async initialize(): Promise<void> {
    await fs.mkdir(this.sandboxDir, { recursive: true });
  }

  /**
   * Create a new file with the given content.
   */
  async createFile(filePath: string, content: string): Promise<void> {
    const safePath = this.resolveSafePath(filePath);
    // Ensure parent directory exists
    await fs.mkdir(path.dirname(safePath), { recursive: true });
    await fs.writeFile(safePath, content, 'utf-8');
  }

  /**
   * Edit (overwrite) an existing file.
   */
  async editFile(filePath: string, content: string): Promise<void> {
    const safePath = this.resolveSafePath(filePath);
    // Ensure parent directory exists (in case it was deleted)
    await fs.mkdir(path.dirname(safePath), { recursive: true });
    await fs.writeFile(safePath, content, 'utf-8');
  }

  /**
   * Delete a file.
   */
  async deleteFile(filePath: string): Promise<void> {
    const safePath = this.resolveSafePath(filePath);
    await fs.unlink(safePath);
  }

  /**
   * Read a file's content.
   */
  async readFile(filePath: string): Promise<string> {
    const safePath = this.resolveSafePath(filePath);
    return fs.readFile(safePath, 'utf-8');
  }

  /**
   * Check if a file exists.
   */
  async fileExists(filePath: string): Promise<boolean> {
    try {
      const safePath = this.resolveSafePath(filePath);
      await fs.access(safePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * List files in a directory as a tree structure.
   */
  async listFiles(dirPath: string = '/'): Promise<FileNode[]> {
    const safePath = this.resolveSafePath(dirPath === '/' ? '' : dirPath);
    return this.buildFileTree(safePath, this.sandboxDir);
  }

  /**
   * Recursively build a file tree structure.
   */
  private async buildFileTree(dirPath: string, basePath: string): Promise<FileNode[]> {
    const nodes: FileNode[] = [];

    let entries: Dirent[];
    try {
      entries = await fs.readdir(dirPath, { withFileTypes: true });
    } catch {
      return nodes;
    }

    // Sort: directories first, then files
    entries.sort((a, b) => {
      if (a.isDirectory() && !b.isDirectory()) return -1;
      if (!a.isDirectory() && b.isDirectory()) return 1;
      return a.name.localeCompare(b.name);
    });

    for (const entry of entries) {
      // Skip hidden files and node_modules for cleanliness
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;

      const fullPath = path.join(dirPath, entry.name);
      const relativePath = '/' + path.relative(basePath, fullPath);

      if (entry.isDirectory()) {
        nodes.push({
          name: entry.name,
          path: relativePath,
          type: 'directory',
          children: await this.buildFileTree(fullPath, basePath),
        });
      } else {
        nodes.push({
          name: entry.name,
          path: relativePath,
          type: 'file',
          language: this.detectLanguage(entry.name),
        });
      }
    }

    return nodes;
  }

  /**
   * Detect programming language from file extension.
   */
  private detectLanguage(filename: string): string {
    const ext = path.extname(filename).toLowerCase();
    const languageMap: Record<string, string> = {
      '.ts': 'typescript',
      '.tsx': 'typescriptreact',
      '.js': 'javascript',
      '.jsx': 'javascriptreact',
      '.py': 'python',
      '.go': 'go',
      '.rs': 'rust',
      '.java': 'java',
      '.cs': 'csharp',
      '.cpp': 'cpp',
      '.c': 'c',
      '.html': 'html',
      '.css': 'css',
      '.scss': 'scss',
      '.json': 'json',
      '.yaml': 'yaml',
      '.yml': 'yaml',
      '.md': 'markdown',
      '.sh': 'shell',
      '.bash': 'shell',
      '.sql': 'sql',
      '.graphql': 'graphql',
      '.env': 'plaintext',
      '.toml': 'toml',
      '.xml': 'xml',
      '.dockerfile': 'dockerfile',
    };

    if (filename.toLowerCase() === 'dockerfile') return 'dockerfile';
    if (filename.toLowerCase() === 'makefile') return 'makefile';

    return languageMap[ext] || 'plaintext';
  }

  /**
   * Get the absolute path to the sandbox directory.
   */
  getSandboxDir(): string {
    return this.sandboxDir;
  }

  /**
   * Clean up the project sandbox.
   */
  async cleanup(): Promise<void> {
    await fs.rm(this.sandboxDir, { recursive: true, force: true });
  }
}
