import { useCallback, useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { createChatSocket } from "../api/client";
import MessageBubble from "./MessageBubble";
import type { Message, Source } from "../types";

// simple id without uuid dependency
const genId = () => Math.random().toString(36).slice(2);

interface ChatWindowProps {
  sessionId: string;
  collection: string;
  onShowSources: (sources: Source[]) => void;
  onConnected: (connected: boolean) => void;
}

export default function ChatWindow({
  sessionId,
  collection,
  onShowSources,
  onConnected,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const streamingIdRef = useRef<string | null>(null);

  const connect = useCallback(() => {
    const ws = createChatSocket();

    ws.onopen = () => onConnected(true);
    ws.onclose = () => {
      onConnected(false);
      setTimeout(connect, 2000);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "token") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === streamingIdRef.current
              ? { ...m, content: m.content + data.content }
              : m
          )
        );
      } else if (data.type === "done") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === streamingIdRef.current
              ? { ...m, isStreaming: false, sources: data.sources }
              : m
          )
        );
        streamingIdRef.current = null;
        setIsLoading(false);
      } else if (data.type === "error") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === streamingIdRef.current
              ? { ...m, content: `Error: ${data.content}`, isStreaming: false }
              : m
          )
        );
        streamingIdRef.current = null;
        setIsLoading(false);
      }
    };

    socketRef.current = ws;
  }, [onConnected]);

  useEffect(() => {
    connect();
    return () => socketRef.current?.close();
  }, [connect]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = () => {
    const text = input.trim();
    if (!text || isLoading || !socketRef.current) return;

    const userMsg: Message = { id: genId(), role: "user", content: text };
    const assistantId = genId();
    const assistantMsg: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    streamingIdRef.current = assistantId;
    setInput("");
    setIsLoading(true);

    socketRef.current.send(
      JSON.stringify({ session_id: sessionId, message: text, collection_name: collection })
    );
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 bg-gray-50">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            Upload documents, then start asking questions.
          </div>
        )}
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} onShowSources={onShowSources} />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 bg-white border-t border-gray-200">
        <div className="flex items-end gap-2 bg-gray-100 rounded-xl px-3 py-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask a question about your documents…"
            rows={1}
            disabled={isLoading}
            className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-400 resize-none focus:outline-none max-h-32 disabled:opacity-50"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            className="p-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 transition-colors flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-1 text-center">
          Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
