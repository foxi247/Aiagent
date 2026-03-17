import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Coding Agent',
  description: 'Intelligent AI-powered development environment with Mistral',
  keywords: ['AI', 'coding agent', 'Mistral', 'code generation'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark h-full">
      <body className="h-full bg-[#0d0d0d] text-[#f0f0f0] overflow-hidden">
        {children}
      </body>
    </html>
  );
}
