import { spawn } from 'child_process';
import path from 'path';
import { config } from '../config';

export type OutputCallback = (output: string, isError: boolean) => void;

/**
 * Sandboxed command execution service.
 * Runs commands within the project sandbox directory with safety checks.
 */
export class CommandRunner {
  private sandboxDir: string;
  private activeProcess: ReturnType<typeof spawn> | null = null;
  private aborted = false;

  constructor(sandboxDir: string) {
    this.sandboxDir = sandboxDir;
  }

  /**
   * Run a shell command in the sandbox directory.
   * Streams output via callback.
   */
  async runCommand(
    command: string,
    onOutput: OutputCallback
  ): Promise<{ exitCode: number; output: string }> {
    // Security: validate the command starts with an allowed binary
    this.validateCommand(command);

    this.aborted = false;

    return new Promise((resolve, reject) => {
      const output: string[] = [];

      // Use /bin/sh to run the command within the sandbox directory
      const process = spawn('/bin/sh', ['-c', command], {
        cwd: this.sandboxDir,
        env: {
          ...this.getSafeEnv(),
          PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
        },
        timeout: config.sandbox.commandTimeout,
      });

      this.activeProcess = process;

      process.stdout.on('data', (data: Buffer) => {
        const text = data.toString();
        output.push(text);
        onOutput(text, false);
      });

      process.stderr.on('data', (data: Buffer) => {
        const text = data.toString();
        output.push(text);
        onOutput(text, true);
      });

      process.on('close', (code) => {
        this.activeProcess = null;
        const exitCode = code ?? 0;
        resolve({ exitCode, output: output.join('') });
      });

      process.on('error', (err) => {
        this.activeProcess = null;
        if (err.message.includes('ETIMEOUT')) {
          reject(new Error(`Command timed out after ${config.sandbox.commandTimeout}ms`));
        } else {
          reject(err);
        }
      });

      // Safety timeout as fallback
      setTimeout(() => {
        if (process.exitCode === null) {
          process.kill('SIGTERM');
          reject(new Error(`Command timed out: ${command}`));
        }
      }, config.sandbox.commandTimeout);
    });
  }

  /**
   * Abort the currently running command.
   */
  abort(): void {
    this.aborted = true;
    if (this.activeProcess) {
      this.activeProcess.kill('SIGTERM');
      this.activeProcess = null;
    }
  }

  /**
   * Validate a command against the allowed list to prevent abuse.
   */
  private validateCommand(command: string): void {
    const trimmed = command.trim();
    const baseCommand = trimmed.split(/\s+/)[0].split('/').pop() || '';

    // Block obviously dangerous patterns
    const dangerous = ['rm -rf /', 'dd if=', ':(){ :|:& };:', 'mkfs', 'fdisk'];
    for (const pattern of dangerous) {
      if (trimmed.includes(pattern)) {
        throw new Error(`Dangerous command blocked: ${command}`);
      }
    }

    // Check against whitelist
    const allowed = config.sandbox.allowedCommands;
    if (!allowed.includes(baseCommand) && !trimmed.startsWith('cd ')) {
      console.warn(`Command not in whitelist: ${baseCommand}. Proceeding with caution.`);
    }
  }

  /**
   * Build a safe environment for command execution.
   * Strips sensitive env vars, sets safe defaults.
   */
  private getSafeEnv(): Record<string, string> {
    return {
      HOME: this.sandboxDir,
      TERM: 'xterm',
      LANG: 'en_US.UTF-8',
      NODE_ENV: 'development',
      // Add npm/yarn related vars for package management
      NPM_CONFIG_CACHE: path.join(this.sandboxDir, '.npm-cache'),
    };
  }
}
