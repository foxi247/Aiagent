import { config } from '../config';
import { MistralMessage, MistralStreamChunk, MistralTool } from '../types';

/**
 * Mistral API client with streaming support.
 * Supports both Chat Completions (with tool use) and Agents (Conversations) API.
 */
export class MistralClient {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = config.mistral.apiKey;
    this.baseUrl = config.mistral.baseUrl;
  }

  /**
   * Stream chat completion with tool support.
   * Uses /v1/chat/completions endpoint.
   *
   * Yields parsed stream chunks as they arrive.
   */
  async *streamChatCompletion(
    messages: MistralMessage[],
    tools: MistralTool[]
  ): AsyncGenerator<MistralStreamChunk> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
      },
      body: JSON.stringify({
        model: config.mistral.model,
        messages,
        tools: tools.length > 0 ? tools : undefined,
        tool_choice: tools.length > 0 ? 'auto' : undefined,
        stream: true,
        temperature: 0.1, // Low temperature for more predictable code generation
        max_tokens: 4096,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Mistral API error ${response.status}: ${error}`);
    }

    yield* this.parseSSEStream(response);
  }

  /**
   * Stream response from the Mistral Agents (Conversations) API.
   * Uses /v1/conversations endpoint with a pre-configured agent.
   */
  async *streamConversation(
    agentId: string,
    inputs: Array<{ role: string; content: string }>,
    conversationId?: string
  ): AsyncGenerator<MistralStreamChunk> {
    const body: Record<string, unknown> = {
      agent_id: agentId,
      inputs,
      stream: true,
    };

    if (conversationId) {
      body.conversation_id = conversationId;
    }

    const response = await fetch(`${this.baseUrl}/conversations`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Mistral Agents API error ${response.status}: ${error}`);
    }

    yield* this.parseSSEStream(response);
  }

  /**
   * Parse a Server-Sent Events stream and yield JSON chunks.
   */
  private async *parseSSEStream(response: Response): AsyncGenerator<MistralStreamChunk> {
    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');

    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Process complete SSE events (separated by double newline)
        const events = buffer.split('\n\n');
        buffer = events.pop() || ''; // Keep incomplete event in buffer

        for (const event of events) {
          const lines = event.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6).trim();
              if (data === '[DONE]') return;
              if (!data) continue;

              try {
                const chunk = JSON.parse(data) as MistralStreamChunk;
                yield chunk;
              } catch {
                // Skip malformed JSON chunks
                console.warn('Failed to parse SSE chunk:', data);
              }
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }
}

/**
 * Mistral tool definitions for the AI coding agent.
 * The model will call these tools to interact with the file system and run commands.
 */
export const AGENT_TOOLS: MistralTool[] = [
  {
    type: 'function',
    function: {
      name: 'create_file',
      description: 'Create a new file in the project with the given content. Use this to scaffold project files.',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'File path relative to project root (e.g., "src/components/Button.tsx")',
          },
          content: {
            type: 'string',
            description: 'Complete file content to write',
          },
        },
        required: ['path', 'content'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'edit_file',
      description: 'Edit an existing file, replacing its entire content. Use this to modify existing files.',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'File path relative to project root',
          },
          content: {
            type: 'string',
            description: 'New complete file content',
          },
        },
        required: ['path', 'content'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delete_file',
      description: 'Delete a file from the project.',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'File path relative to project root',
          },
        },
        required: ['path'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: 'Read the content of an existing file. Use this to check current file content before editing.',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'File path relative to project root',
          },
        },
        required: ['path'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'run_command',
      description: 'Run a shell command in the project directory. Use for npm install, running tests, build commands, etc.',
      parameters: {
        type: 'object',
        properties: {
          command: {
            type: 'string',
            description: 'Shell command to execute (e.g., "npm install", "npm run build")',
          },
        },
        required: ['command'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_files',
      description: 'List all files in the project directory to understand current structure.',
      parameters: {
        type: 'object',
        properties: {
          directory: {
            type: 'string',
            description: 'Directory path to list (default: "/")',
          },
        },
        required: [],
      },
    },
  },
];

/**
 * System prompt for the AI coding agent.
 * This guides the model's behavior and response format.
 */
export const SYSTEM_PROMPT = `You are an expert AI coding agent that helps users build software projects. You have access to file system and command execution tools.

When given a project description, you will:
1. **Analyze** the requirements carefully
2. **Plan** the project structure and architecture
3. **Create** all necessary files with high-quality, production-ready code
4. **Run** necessary commands (package installation, builds, etc.)
5. **Debug** and fix any issues that arise

## Guidelines:
- Always start by explaining your plan before executing
- Write complete, working code - never use placeholders or TODO comments
- Create all necessary configuration files (package.json, tsconfig.json, etc.)
- Use modern best practices and patterns
- Add proper error handling
- Write clean, well-structured code with good naming conventions
- After creating files, run installation and build commands to verify everything works

## Communication:
- Be concise but informative when explaining what you're doing
- Announce each major step before taking it
- Summarize what was accomplished when done

## Code Quality:
- Use TypeScript when building JS/TS projects
- Include proper types and interfaces
- Follow the conventions of each framework you use
- Make the code actually runnable, not just a skeleton

Start immediately - analyze the request, plan, and begin building.`;
