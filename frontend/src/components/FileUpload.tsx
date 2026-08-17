import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, Link, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { ingestFiles, ingestUrls } from "../api/client";

interface FileUploadProps {
  collection: string;
  onSuccess: () => void;
}

type Status = { type: "idle" | "loading" | "success" | "error"; message?: string };

export default function FileUpload({ collection, onSuccess }: FileUploadProps) {
  const [status, setStatus] = useState<Status>({ type: "idle" });
  const [urlInput, setUrlInput] = useState("");
  const [tab, setTab] = useState<"file" | "url">("file");

  const onDrop = useCallback(
    async (accepted: File[]) => {
      if (!accepted.length) return;
      setStatus({ type: "loading" });
      try {
        const msg = await ingestFiles(accepted, collection);
        setStatus({ type: "success", message: msg });
        onSuccess();
      } catch (e: unknown) {
        setStatus({ type: "error", message: (e as Error).message });
      }
    },
    [collection, onSuccess]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/plain": [".txt"],
      "text/csv": [".csv"],
      "text/markdown": [".md"],
    },
    multiple: true,
  });

  const handleUrlSubmit = async () => {
    const urls = urlInput
      .split("\n")
      .map((u) => u.trim())
      .filter(Boolean);
    if (!urls.length) return;
    setStatus({ type: "loading" });
    try {
      const msg = await ingestUrls(urls, collection);
      setStatus({ type: "success", message: msg });
      setUrlInput("");
      onSuccess();
    } catch (e: unknown) {
      setStatus({ type: "error", message: (e as Error).message });
    }
  };

  return (
    <div className="p-4 bg-white border-b border-gray-200">
      <div className="flex gap-2 mb-3">
        {(["file", "url"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === t
                ? "bg-indigo-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {t === "file" ? "Upload Files" : "Add URLs"}
          </button>
        ))}
      </div>

      {tab === "file" ? (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
            isDragActive
              ? "border-indigo-400 bg-indigo-50"
              : "border-gray-300 hover:border-indigo-400 hover:bg-gray-50"
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="w-5 h-5 mx-auto mb-1.5 text-gray-400" />
          <p className="text-xs text-gray-500">
            {isDragActive
              ? "Drop files here…"
              : "Drag & drop or click — PDF, DOCX, TXT, CSV, MD"}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <textarea
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="One URL per line&#10;https://example.com/page"
            rows={3}
            className="w-full text-xs border border-gray-300 rounded-lg p-2.5 resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <button
            onClick={handleUrlSubmit}
            disabled={status.type === "loading"}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-md hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            <Link className="w-3.5 h-3.5" />
            Ingest URLs
          </button>
        </div>
      )}

      {status.type !== "idle" && (
        <div
          className={`mt-2 flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md ${
            status.type === "loading"
              ? "bg-gray-100 text-gray-600"
              : status.type === "success"
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {status.type === "loading" && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {status.type === "success" && <CheckCircle className="w-3.5 h-3.5" />}
          {status.type === "error" && <AlertCircle className="w-3.5 h-3.5" />}
          {status.type === "loading" ? "Ingesting…" : status.message}
        </div>
      )}
    </div>
  );
}
