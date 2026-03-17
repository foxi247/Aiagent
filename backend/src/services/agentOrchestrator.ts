import WebSocket from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { MistralClient, AGENT_TOOLS, SYSTEM_PROMPT } from './mistral';
import { FileSystemService } from './fileSystem';
import { CommandRunner } from './commandRunner';
import { config } from '../config';
import {
  MistralMessage,
  MistralToolCall,
  WSMessage,
  WorkflowStep,
} from '../types';

/**
 * Main AI Agent Orchestrator.
 *
 * This class manages the entire lifecycle of an AI coding session:
 * 1. Receives user messages
 * 2. Communicates with the Mistral API (with streaming)
 * 3. Executes tool calls (file operations, commands)
 * 4. Streams all events back to the frontend via WebSocket
 */
export class AgentOrchestrator {
  private ws: WebSocket;
  private conversationId: string;
  private mistral: MistralClient;
  private fs: FileSystemService;
  private runner: CommandRunner;
  private conversationHistory: MistralMessage[] = [];
  private isRunning = false;
  private shouldStop = false;

  // Workflow steps for visualization
  private workflowSteps: WorkflowStep[] = [
    { id: 'analyze', label: 'Analyzing Request', status: 'pending' },
    { id: 'plan', label: 'Planning', status: 'pending' },
    { id: 'scaffold', label: 'Creating Files', status: 'pending' },
    { id: 'install', label: 'Installing Dependencies', status: 'pending' },
    { id: 'run', label: 'Running Project', status: 'pending' },
    { id: 'verify', label: 'Verifying', status: 'pending' },
  ];

  constructor(ws: WebSocket, conversationId: string) {
    this.ws = ws;
    this.conversationId = conversationId;
    this.mistral = new MistralClient();
    this.fs = new FileSystemService(conversationId);
    this.runner = new CommandRunner(this.fs.getSandboxDir());

    // Initialize conversation with system prompt
    this.conversationHistory.push({
      role: 'system',
      content: SYSTEM_PROMPT,
    });
  }

  /**
   * Initialize the sandbox environment.
   */
  async initialize(): Promise<void> {
    await this.fs.initialize();
    this.send({ type: 'system:connected', conversationId: this.conversationId });
  }

  /**
   * Process a user message and run the agent loop.
   */
  async processMessage(content: string): Promise<void> {
    if (this.isRunning) {
      this.send({
        type: 'agent:error',
        message: 'Agent is already processing a request. Please wait.',
        conversationId: this.conversationId,
      });
      return;
    }

    this.isRunning = true;
    this.shouldStop = false;

    // Add user message to history
    this.conversationHistory.push({ role: 'user', content });

    // Update status
    this.sendStatus('thinking', 'Analyzing your request...');
    this.updateWorkflow('analyze');

    try {
      // Main agent loop - continues until no more tool calls
      await this.agentLoop();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.send({ type: 'agent:error', message, conversationId: this.conversationId });
      this.sendStatus('error', message);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * The core agent loop.
   * Calls Mistral API and handles tool calls recursively until complete.
   */
  private async agentLoop(): Promise<void> {
    if (this.shouldStop) return;

    // Accumulate the streaming response
    let fullContent = '';
    const pendingToolCalls: Map<number, { id: string; name: string; arguments: string }> = new Map();

    // Stream the response from Mistral
    const stream = this.mistral.streamChatCompletion(
      this.conversationHistory,
      AGENT_TOOLS
    );

    for await (const chunk of stream) {
      if (this.shouldStop) break;

      const choice = chunk.choices[0];
      if (!choice) continue;

      const delta = choice.delta;

      // Stream text content to frontend
      if (delta.content) {
        fullContent += delta.content;
        this.send({
          type: 'agent:message:chunk',
          content: delta.content,
          done: false,
          conversationId: this.conversationId,
        });
      }

      // Accumulate tool calls (they may arrive in pieces due to streaming)
      if (delta.tool_calls) {
        for (const toolCallDelta of delta.tool_calls) {
          const idx = toolCallDelta.index;

          if (!pendingToolCalls.has(idx)) {
            pendingToolCalls.set(idx, {
              id: toolCallDelta.id || uuidv4(),
              name: toolCallDelta.function?.name || '',
              arguments: '',
            });
          }

          const existing = pendingToolCalls.get(idx)!;
          if (toolCallDelta.function?.name) {
            existing.name = toolCallDelta.function.name;
          }
          if (toolCallDelta.function?.arguments) {
            existing.arguments += toolCallDelta.function.arguments;
          }
        }
      }

      // Check if this is the final chunk
      if (choice.finish_reason === 'stop' || choice.finish_reason === 'end_turn') {
        // No tool calls - we're done
        this.send({
          type: 'agent:message:chunk',
          content: '',
          done: true,
          conversationId: this.conversationId,
        });

        // Add assistant message to history
        if (fullContent) {
          this.conversationHistory.push({ role: 'assistant', content: fullContent });
        }

        this.sendStatus('done', 'Task completed!');
        this.updateWorkflow('verify', 'completed');
        this.send({
          type: 'agent:done',
          summary: fullContent || 'Task completed successfully.',
          conversationId: this.conversationId,
        });
        return;
      }

      if (choice.finish_reason === 'tool_calls') {
        // Signal text streaming is done
        if (fullContent) {
          this.send({
            type: 'agent:message:chunk',
            content: '',
            done: true,
            conversationId: this.conversationId,
          });
        }
        break;
      }
    }

    // If we have tool calls to execute
    if (pendingToolCalls.size > 0) {
      const toolCallsArray = Array.from(pendingToolCalls.values());

      // Add the assistant's message with tool calls to history
      this.conversationHistory.push({
        role: 'assistant',
        content: fullContent || '',
        tool_calls: toolCallsArray.map(tc => ({
          id: tc.id,
          type: 'function' as const,
          function: {
            name: tc.name,
            arguments: tc.arguments,
          },
        })),
      });

      // Execute each tool call and collect results
      const toolResults: MistralMessage[] = [];

      for (const toolCall of toolCallsArray) {
        if (this.shouldStop) break;

        const result = await this.executeToolCall(toolCall);
        toolResults.push({
          role: 'tool',
          name: toolCall.name,
          content: result,
          tool_call_id: toolCall.id,
        });
      }

      // Add tool results to history
      this.conversationHistory.push(...toolResults);

      // Recurse: continue the agent loop with updated history
      if (!this.shouldStop) {
        await this.agentLoop();
      }
    }
  }

  /**
   * Execute a single tool call and return the result as a string.
   */
  private async executeToolCall(
    toolCall: { id: string; name: string; arguments: string }
  ): Promise<string> {
    let args: Record<string, string> = {};

    try {
      args = JSON.parse(toolCall.arguments);
    } catch {
      return JSON.stringify({ error: 'Invalid tool arguments JSON' });
    }

    try {
      switch (toolCall.name) {
        case 'create_file':
          return await this.handleCreateFile(args.path, args.content);

        case 'edit_file':
          return await this.handleEditFile(args.path, args.content);

        case 'delete_file':
          return await this.handleDeleteFile(args.path);

        case 'read_file':
          return await this.handleReadFile(args.path);

        case 'run_command':
          return await this.handleRunCommand(args.command);

        case 'list_files':
          return await this.handleListFiles(args.directory || '/');

        default:
          return JSON.stringify({ error: `Unknown tool: ${toolCall.name}` });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Tool execution failed';
      return JSON.stringify({ error: message });
    }
  }

  // ================== Tool Handlers ==================

  private async handleCreateFile(filePath: string, content: string): Promise<string> {
    this.sendStatus('coding', `Creating ${filePath}...`);
    this.updateWorkflow('scaffold');

    await this.fs.createFile(filePath, content);

    // Get updated file tree
    const files = await this.fs.listFiles('/');

    this.send({
      type: 'agent:file:create',
      path: filePath,
      content,
      language: this.detectLanguage(filePath),
      files, // Send updated file tree
      conversationId: this.conversationId,
    });

    return JSON.stringify({ success: true, path: filePath });
  }

  private async handleEditFile(filePath: string, content: string): Promise<string> {
    this.sendStatus('coding', `Editing ${filePath}...`);

    await this.fs.editFile(filePath, content);
    const files = await this.fs.listFiles('/');

    this.send({
      type: 'agent:file:edit',
      path: filePath,
      content,
      language: this.detectLanguage(filePath),
      files,
      conversationId: this.conversationId,
    });

    return JSON.stringify({ success: true, path: filePath });
  }

  private async handleDeleteFile(filePath: string): Promise<string> {
    await this.fs.deleteFile(filePath);
    const files = await this.fs.listFiles('/');

    this.send({
      type: 'agent:file:delete',
      path: filePath,
      files,
      conversationId: this.conversationId,
    });

    return JSON.stringify({ success: true, path: filePath });
  }

  private async handleReadFile(filePath: string): Promise<string> {
    const content = await this.fs.readFile(filePath);

    this.send({
      type: 'agent:file:read',
      path: filePath,
      content,
      conversationId: this.conversationId,
    });

    return JSON.stringify({ success: true, content });
  }

  private async handleRunCommand(command: string): Promise<string> {
    this.sendStatus('running', `Running: ${command}`);

    // Detect workflow phase from command
    if (command.includes('install') || command.includes('add ')) {
      this.updateWorkflow('install');
    } else if (command.includes('run dev') || command.includes('start') || command.includes('serve')) {
      this.updateWorkflow('run');
    }

    this.send({
      type: 'agent:command:run',
      command,
      conversationId: this.conversationId,
    });

    try {
      const result = await this.runner.runCommand(command, (output, isError) => {
        this.send({
          type: 'agent:command:output',
          output,
          isError,
          conversationId: this.conversationId,
        });
      });

      this.send({
        type: 'agent:command:done',
        exitCode: result.exitCode,
        conversationId: this.conversationId,
      });

      return JSON.stringify({
        success: result.exitCode === 0,
        exitCode: result.exitCode,
        output: result.output.slice(-2000), // Truncate for context window
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Command failed';
      this.send({
        type: 'agent:command:output',
        output: `\nError: ${message}\n`,
        isError: true,
        conversationId: this.conversationId,
      });

      return JSON.stringify({ success: false, error: message });
    }
  }

  private async handleListFiles(directory: string): Promise<string> {
    const files = await this.fs.listFiles(directory);
    return JSON.stringify({ files });
  }

  // ================== Helpers ==================

  /**
   * Update a workflow step status and broadcast to frontend.
   */
  private updateWorkflow(activeStepId: string, status: 'active' | 'completed' = 'active'): void {
    // Mark all previous steps as completed
    let foundActive = false;
    for (const step of this.workflowSteps) {
      if (step.id === activeStepId) {
        step.status = status;
        foundActive = true;
      } else if (!foundActive) {
        if (step.status !== 'completed') {
          step.status = 'completed';
        }
      }
    }

    this.send({
      type: 'agent:workflow',
      steps: this.workflowSteps,
      currentStepId: activeStepId,
      conversationId: this.conversationId,
    });
  }

  /**
   * Send an agent status update.
   */
  private sendStatus(status: string, message?: string): void {
    this.send({
      type: 'agent:status',
      status,
      message,
      conversationId: this.conversationId,
    });
  }

  /**
   * Send a WebSocket message to the connected client.
   */
  private send(message: WSMessage): void {
    if (this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  /**
   * Stop the currently running agent.
   */
  stop(): void {
    this.shouldStop = true;
    this.runner.abort();
    this.isRunning = false;
    this.sendStatus('idle', 'Stopped by user');
  }

  /**
   * Detect language from file path.
   */
  private detectLanguage(filePath: string): string {
    const ext = filePath.split('.').pop()?.toLowerCase() || '';
    const map: Record<string, string> = {
      ts: 'typescript', tsx: 'typescriptreact',
      js: 'javascript', jsx: 'javascriptreact',
      py: 'python', go: 'go', rs: 'rust',
      java: 'java', cs: 'csharp', cpp: 'cpp',
      html: 'html', css: 'css', scss: 'scss',
      json: 'json', yaml: 'yaml', yml: 'yaml',
      md: 'markdown', sh: 'shell', sql: 'sql',
    };
    return map[ext] || 'plaintext';
  }
}
