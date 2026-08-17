import { BotMessageSquare } from "lucide-react";

interface HeaderProps {
  collection: string;
  isConnected: boolean;
}

export default function Header({ collection, isConnected }: HeaderProps) {
  return (
    <header className="flex items-center gap-3 px-6 py-4 bg-white border-b border-gray-200 shadow-sm">
      <BotMessageSquare className="w-7 h-7 text-indigo-600" />
      <div className="flex-1">
        <h1 className="text-lg font-semibold text-gray-900">RAG Chatbot</h1>
        <p className="text-xs text-gray-500">Collection: {collection}</p>
      </div>
      <span
        className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
          isConnected
            ? "bg-green-100 text-green-700"
            : "bg-gray-100 text-gray-500"
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isConnected ? "bg-green-500" : "bg-gray-400"
          }`}
        />
        {isConnected ? "Connected" : "Disconnected"}
      </span>
    </header>
  );
}
