export interface Source {
  content: string;
  source: string;
  page: number | null;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  isStreaming?: boolean;
}

export interface ChatState {
  sessionId: string | null;
  collection: string;
  messages: Message[];
  isConnected: boolean;
  isLoading: boolean;
}
