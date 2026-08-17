import { FileText, X } from "lucide-react";
import type { Source } from "../types";

interface SourcePanelProps {
  sources: Source[];
  onClose: () => void;
}

export default function SourcePanel({ sources, onClose }: SourcePanelProps) {
  if (sources.length === 0) return null;

  return (
    <div className="w-80 flex-shrink-0 border-l border-gray-200 bg-gray-50 flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-white">
        <h2 className="text-sm font-semibold text-gray-700">
          Sources ({sources.length})
        </h2>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="overflow-y-auto flex-1 p-3 space-y-3">
        {sources.map((src, i) => (
          <div
            key={i}
            className="bg-white rounded-lg border border-gray-200 p-3 text-xs shadow-sm"
          >
            <div className="flex items-center gap-1.5 mb-2 text-indigo-600 font-medium">
              <FileText className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{src.source}</span>
              {src.page != null && (
                <span className="ml-auto text-gray-400 flex-shrink-0">
                  p.{src.page + 1}
                </span>
              )}
            </div>
            <p className="text-gray-600 leading-relaxed line-clamp-6">
              {src.content}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
