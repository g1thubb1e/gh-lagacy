export type ChatRole = "ai" | "user";

export type MessagePart =
  | { type: "text"; value: string }
  | { type: "em"; value: string }
  | { type: "dim"; value: string }
  | { type: "br" }
  | { type: "code"; value: string; node?: string };

export interface Message {
  id: string;
  role: ChatRole;
  time: string;
  parts: MessagePart[];
}

export interface AiChatRequest {
  repoId: string;
  query: string;
}

export interface AiChatResponse {
  parts: MessagePart[];
}
