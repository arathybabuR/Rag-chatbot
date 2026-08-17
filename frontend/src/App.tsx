import { useEffect, useState } from "react";
import { createSession, getCollections } from "./api/client";
import Header from "./components/Header";
import FileUpload from "./components/FileUpload";
import ChatWindow from "./components/ChatWindow";
import SourcePanel from "./components/SourcePanel";
import type { Source } from "./types";

export default function App() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [collection, setCollection] = useState("default");
  const [collections, setCollections] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [activeSources, setActiveSources] = useState<Source[]>([]);

  useEffect(() => {
    createSession().then(setSessionId);
    getCollections().then(setCollections);
  }, []);

  const refreshCollections = () => getCollections().then(setCollections);

  if (!sessionId) {
    return (
      <div className="flex items-center justify-center h-screen text-gray-400 text-sm">
        Starting session…
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50 font-sans">
      <Header collection={collection} isConnected={isConnected} />

      {/* Collection selector */}
      <div className="flex items-center gap-2 px-4 py-2 bg-white border-b border-gray-200">
        <label className="text-xs text-gray-500 font-medium">Collection:</label>
        <select
          value={collection}
          onChange={(e) => setCollection(e.target.value)}
          className="text-xs border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        >
          {[...new Set(["default", ...collections])].map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <FileUpload collection={collection} onSuccess={refreshCollections} />

      <div className="flex flex-1 min-h-0">
        <ChatWindow
          sessionId={sessionId}
          collection={collection}
          onShowSources={setActiveSources}
          onConnected={setIsConnected}
        />
        {activeSources.length > 0 && (
          <SourcePanel sources={activeSources} onClose={() => setActiveSources([])} />
        )}
      </div>
    </div>
  );
}
