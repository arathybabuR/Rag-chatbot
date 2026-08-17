import { BookOpen } from "lucide-react";
import ReactMarkdown from "react-markdown";
import type { Message, Source } from "../types";

interface MessageBubbleProps {
  message: Message;
  onShowSources: (sources: Source[]) => void;
}

export default function MessageBubble({
  message,
  onShowSources,
}: MessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} mb-4`}>
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-3 shadow-sm ${
          isUser
            ? "bg-indigo-600 text-white rounded-br-sm"
            : "bg-white text-gray-800 border border-gray-200 rounded-bl-sm"
        }`}
      >
        {isUser ? (
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="text-sm prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1">
            <ReactMarkdown>{message.content}</ReactMarkdown>
            {message.isStreaming && (
              <span className="inline-block w-1.5 h-4 bg-gray-400 ml-0.5 animate-pulse rounded" />
            )}
          </div>
        )}

        {!isUser && !message.isStreaming && message.sources && message.sources.length > 0 && (
          <button
            onClick={() => onShowSources(message.sources!)}
            className="mt-2 flex items-center gap-1 text-xs text-indigo-500 hover:text-indigo-700 transition-colors font-medium"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {message.sources.length} source{message.sources.length > 1 ? "s" : ""}
          </button>
        )}
      </div>
    </div>
  );
}
