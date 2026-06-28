export interface VideoUploadResult {
  mediaId: string;
  status: "PROCESSING";
}

export interface UploadOptions {
  /** Called with upload progress as a 0–100 percentage. */
  onProgress?: (percent: number) => void;
  /** Abort the in-flight upload. */
  signal?: AbortSignal;
}

/**
 * Upload a video file to the streaming endpoint with real progress.
 *
 * Uses XMLHttpRequest (not fetch) because the browser fetch API exposes no
 * upload-progress events. The raw file is sent as the request body — the server
 * streams it straight to disk — so percentages reflect actual bytes sent.
 *
 * Rejects with an Error whose message is suitable for display. If aborted via
 * `signal`, rejects with a DOMException of name "AbortError".
 */
export function uploadVideoWithProgress(
  file: File,
  { onProgress, signal }: UploadOptions = {},
): Promise<VideoUploadResult> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Upload otkazan", "AbortError"));
      return;
    }

    const xhr = new XMLHttpRequest();
    const url = `/api/upload/video?filename=${encodeURIComponent(file.name)}`;
    xhr.open("POST", url);
    // file.type may be empty for some pickers (e.g. .mkv) — the server falls
    // back to the extension in that case.
    if (file.type) xhr.setRequestHeader("Content-Type", file.type);

    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) onProgress?.((e.loaded / e.total) * 100);
    });

    const onAbort = () => xhr.abort();
    signal?.addEventListener("abort", onAbort);
    const cleanup = () => signal?.removeEventListener("abort", onAbort);

    xhr.addEventListener("load", () => {
      cleanup();
      let data: { mediaId?: string; status?: string; error?: string } = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        // fall through to the generic error below
      }
      if (xhr.status >= 200 && xhr.status < 300 && data.mediaId) {
        resolve({ mediaId: data.mediaId, status: "PROCESSING" });
      } else {
        reject(new Error(data.error ?? "Greška pri upload-u"));
      }
    });

    xhr.addEventListener("error", () => {
      cleanup();
      reject(new Error("Mrežna greška pri upload-u"));
    });

    xhr.addEventListener("abort", () => {
      cleanup();
      reject(new DOMException("Upload otkazan", "AbortError"));
    });

    xhr.send(file);
  });
}
