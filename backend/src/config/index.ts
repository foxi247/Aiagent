import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',

  mistral: {
    apiKey: process.env.MISTRAL_API_KEY || '',
    agentId: process.env.MISTRAL_AGENT_ID || '',
    baseUrl: 'https://api.mistral.ai/v1',
    model: 'mistral-large-latest', // Default model for chat completions
  },

  sandbox: {
    // All agent-generated files live inside this directory for security
    dir: path.resolve(process.env.SANDBOX_DIR || './sandbox'),
    commandTimeout: parseInt(process.env.COMMAND_TIMEOUT || '30000', 10),
    // Allowed commands for security (whitelist approach)
    allowedCommands: [
      'npm', 'npx', 'node', 'yarn', 'pnpm', 'bun',
      'python', 'python3', 'pip', 'pip3',
      'ls', 'cat', 'mkdir', 'touch', 'echo',
      'git', 'curl', 'wget',
      'go', 'cargo', 'rustc',
      'javac', 'java', 'mvn', 'gradle',
      'docker', 'docker-compose',
      'pytest', 'jest', 'vitest',
    ],
  },
};

// Validate required configuration
if (!config.mistral.apiKey) {
  console.warn('⚠️  MISTRAL_API_KEY is not set. Set it in your .env file.');
}
