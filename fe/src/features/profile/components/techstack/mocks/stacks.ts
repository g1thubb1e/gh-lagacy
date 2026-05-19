import type { Stack, StackColor } from '../types/techStackTypes';

const COLORS: Record<string, StackColor> = {
  green:   { fg: "#5DCAA5", border: "#1D9E75" },
  blue:    { fg: "#85B7EB", border: "#185FA5" },
  purple:  { fg: "#AFA9EC", border: "#534AB7" },
  orange:  { fg: "#EF9F27", border: "#BA7517" },
  pink:    { fg: "#ED93B1", border: "#A8456C" },
  yellow:  { fg: "#F2D479", border: "#A88726" },
  cyan:    { fg: "#7BD8E0", border: "#2C8C95" },
  red:     { fg: "#E78A8A", border: "#A93B3B" },
  white:   { fg: "#D8DCEF", border: "#6A6E85" },
};

export const MOCK_STACKS: Stack[] = [
  // languages
  { id: "ts",       name: "TypeScript", category: "language",  color: COLORS.blue },
  { id: "js",       name: "JavaScript", category: "language",  color: COLORS.yellow },
  { id: "py",       name: "Python",     category: "language",  color: COLORS.blue },
  { id: "go",       name: "Go",         category: "language",  color: COLORS.cyan },
  { id: "rust",     name: "Rust",       category: "language",  color: COLORS.orange },
  { id: "kotlin",   name: "Kotlin",     category: "language",  color: COLORS.purple },
  { id: "swift",    name: "Swift",      category: "language",  color: COLORS.orange },
  { id: "java",     name: "Java",       category: "language",  color: COLORS.red },

  // frameworks
  { id: "react",    name: "React",      category: "framework", color: COLORS.green },
  { id: "r3f",      name: "R3F",        category: "framework", color: COLORS.orange },
  { id: "next",     name: "Next.js",    category: "framework", color: COLORS.white },
  { id: "vue",      name: "Vue",        category: "framework", color: COLORS.green },
  { id: "svelte",   name: "Svelte",     category: "framework", color: COLORS.orange },
  { id: "nuxt",     name: "Nuxt",       category: "framework", color: COLORS.green },
  { id: "remix",    name: "Remix",      category: "framework", color: COLORS.blue },
  { id: "nest",     name: "NestJS",     category: "framework", color: COLORS.red },
  { id: "express",  name: "Express",    category: "framework", color: COLORS.white },
  { id: "fastapi",  name: "FastAPI",    category: "framework", color: COLORS.green },

  // tools
  { id: "vite",     name: "Vite",       category: "tool",      color: COLORS.purple },
  { id: "tw",       name: "Tailwind",   category: "tool",      color: COLORS.cyan },
  { id: "three",    name: "Three.js",   category: "tool",      color: COLORS.white },
  { id: "node",     name: "Node.js",    category: "tool",      color: COLORS.green },
  { id: "docker",   name: "Docker",     category: "tool",      color: COLORS.blue },
  { id: "webpack",  name: "Webpack",    category: "tool",      color: COLORS.blue },
  { id: "eslint",   name: "ESLint",     category: "tool",      color: COLORS.purple },
  { id: "prettier", name: "Prettier",   category: "tool",      color: COLORS.orange },
  { id: "gql",      name: "GraphQL",    category: "tool",      color: COLORS.pink },
  { id: "prisma",   name: "Prisma",     category: "tool",      color: COLORS.white },
  { id: "zustand",  name: "Zustand",    category: "tool",      color: COLORS.orange },
  { id: "trpc",     name: "tRPC",       category: "tool",      color: COLORS.blue },
  { id: "storybook",name: "Storybook",  category: "tool",      color: COLORS.pink },

  // databases
  { id: "pg",       name: "PostgreSQL", category: "database",  color: COLORS.blue },
  { id: "mongo",    name: "MongoDB",    category: "database",  color: COLORS.green },
  { id: "redis",    name: "Redis",      category: "database",  color: COLORS.red },
  { id: "mysql",    name: "MySQL",      category: "database",  color: COLORS.blue },
  { id: "supabase", name: "Supabase",   category: "database",  color: COLORS.green },
  { id: "firebase", name: "Firebase",   category: "database",  color: COLORS.orange },
  { id: "sqlite",   name: "SQLite",     category: "database",  color: COLORS.blue },
];
