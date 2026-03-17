# AI Coding Agent

A real-time AI-powered development environment — like Replit Agent / Claude Code in the browser. The AI agent plans, creates files, writes code, and runs commands as you watch, streaming everything live.

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Browser (Next.js)                │
│  ┌──────────┐ ┌────────────┐ ┌──────────────────┐  │
│  │  Chat    │ │  Monaco    │ │  Agent Activity  │  │
│  │Interface │ │  Editor    │ │  + Workflow      │  │
│  └──────────┘ └────────────┘ └──────────────────┘  │
│  ┌──────────┐ ┌────────────────────────────────┐    │
│  │ Explorer │ │    Terminal (streamed output)  │    │
│  └──────────┘ └────────────────────────────────┘    │
└──────────────────────┬──────────────────────────────┘
                       │ WebSocket
┌──────────────────────▼──────────────────────────────┐
│               Backend (Node.js + Express)           │
│  ┌─────────────────────────────────────────────┐    │
│  │            Agent Orchestrator               │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  │    │
│  │  │ Mistral  │  │  File    │  │ Command  │  │    │
│  │  │   API    │  │  System  │  │  Runner  │  │    │
│  │  └──────────┘  └──────────┘  └──────────┘  │    │
│  └─────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────┘
```

## Features

- **Real-time Chat** — Claude-style chat with streaming AI responses
- **File Explorer** — Live file tree with creation animations
- **Monaco Editor** — Full VS Code editor experience with syntax highlighting
- **Terminal** — Streaming command output (npm install, builds, tests)
- **Agent Activity** — Step-by-step visualization of what the AI is doing
- **Workflow Diagram** — Visual progress through planning → coding → running
- **Mistral AI Integration** — Uses Mistral's tool calling for structured file/command operations

## Quick Start

### 1. Clone & Install

```bash
git clone <repo-url>
cd ai-agent

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment

**Backend** (`backend/.env`):
```env
MISTRAL_API_KEY=your_mistral_api_key_here

# Optional: use Mistral Agents API
# MISTRAL_AGENT_ID=your_agent_id

PORT=3001
FRONTEND_URL=http://localhost:3000
SANDBOX_DIR=./sandbox
```

**Frontend** (`frontend/.env.local`):
```env
NEXT_PUBLIC_WS_URL=ws://localhost:3001/ws
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 3. Run

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## How It Works

### Agent Flow

```
User: "Build a React todo app with TypeScript"
         │
         ▼
  ┌─────────────┐
  │   Mistral   │  ← System prompt + tools
  │    API      │
  └──────┬──────┘
         │
         ├─ Tool: create_file("package.json", {...})
         ├─ Tool: create_file("src/App.tsx", {...})
         ├─ Tool: create_file("src/components/Todo.tsx", {...})
         ├─ Tool: run_command("npm install")
         ├─ Tool: run_command("npm run build")
         └─ Done!
```

### WebSocket Protocol

**Client → Server:**
```json
{ "type": "user:message", "content": "Build a todo app", "conversationId": "..." }
{ "type": "user:action", "action": "stop" }
```

**Server → Client:**
```json
{ "type": "agent:message:chunk", "content": "I'll create...", "done": false }
{ "type": "agent:file:create", "path": "src/App.tsx", "content": "...", "language": "typescriptreact" }
{ "type": "agent:command:run", "command": "npm install" }
{ "type": "agent:command:output", "output": "added 847 packages", "isError": false }
{ "type": "agent:status", "status": "coding", "message": "Writing components..." }
{ "type": "agent:workflow", "steps": [...], "currentStepId": "scaffold" }
{ "type": "agent:done", "summary": "Project created successfully!" }
```

## Project Structure

```
ai-agent/
├── backend/                    # Node.js + Express + WebSocket
│   ├── src/
│   │   ├── index.ts           # Server entry point
│   │   ├── config/index.ts    # Configuration
│   │   ├── types/index.ts     # Shared TypeScript types
│   │   ├── websocket/
│   │   │   ├── server.ts      # WebSocket server setup
│   │   │   └── handler.ts     # Connection handler
│   │   └── services/
│   │       ├── mistral.ts     # Mistral API client + tools
│   │       ├── fileSystem.ts  # Sandboxed file operations
│   │       ├── commandRunner.ts  # Sandboxed command execution
│   │       └── agentOrchestrator.ts  # Core agent loop
│   └── sandbox/               # Agent-generated projects (gitignored)
│
└── frontend/                   # Next.js 14 + React + TypeScript
    └── src/
        ├── app/               # Next.js App Router
        ├── components/
        │   ├── chat/          # Chat interface
        │   ├── code-editor/   # Monaco editor
        │   ├── file-explorer/ # File tree
        │   ├── terminal/      # Terminal output
        │   ├── agent-activity/ # Activity log
        │   ├── workflow/      # Workflow visualization
        │   └── layout/        # Main layout
        ├── hooks/
        │   └── useWebSocket.ts  # WebSocket client hook
        ├── store/
        │   └── agentStore.ts  # Zustand state management
        └── lib/
            ├── types.ts       # TypeScript types
            └── utils.ts       # Utility functions
```

## Security

- All agent operations run in an isolated sandbox directory
- Path traversal attacks are prevented
- Command execution is validated against an allowlist
- Each conversation gets its own sandbox subdirectory

## Mistral API Configuration

The backend supports two modes:

1. **Chat Completions + Tools** (default): Uses `/v1/chat/completions` with function calling
2. **Agents API**: Set `MISTRAL_AGENT_ID` to use `/v1/conversations` with a pre-configured agent

Get your API key at [console.mistral.ai](https://console.mistral.ai)
