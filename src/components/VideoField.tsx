import { useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "./ui/Button";
import { MAX_VIDEO_MB, uploadVideo, videoUrl } from "../lib/data";
import type { ContentItem } from "../lib/types";

/** Reproductor y subida del vídeo de una pieza (botón o arrastrar y soltar). */
export function VideoField({ item, disabled, onChange }: { item: ContentItem; disabled: boolean; onChange: (item: ContentItem) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const video = item.video;
  const path = video?.path;

  useEffect(() => {
    let alive = true;
    setUrl(null);
    if (video) videoUrl(video).then((u) => { if (alive) setUrl(u); }).catch(() => { if (alive) setError("No se pudo cargar el vídeo"); });
    return () => { alive = false; };
    // Solo cambia al subir otro archivo, no en cada edición de la pieza.
  }, [path]);

  async function upload(file: File | undefined) {
    if (!file || busy || disabled) return;
    setBusy(true); setError(null);
    try { onChange(await uploadVideo(item, file)); }
    catch (e) { setError(e instanceof Error ? e.message : "No se pudo subir el vídeo"); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  }

  return (
    <section aria-label="Vídeo"
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); void upload(e.dataTransfer.files[0]); }}
      className={`tile p-4 ${over ? "!border-gold" : ""}`}>
      {video && (url
        ? <video src={url} controls playsInline preload="metadata" className="mx-auto mb-3 max-h-[55vh] rounded-lg bg-black" />
        : !error && <p className="mb-3 text-fog">Cargando el vídeo…</p>)}
      <div className="flex flex-wrap items-center gap-3">
        <input ref={input} type="file" accept="video/mp4,video/quicktime,video/webm" className="sr-only" tabIndex={-1} aria-label="Archivo de vídeo" onChange={(e) => void upload(e.target.files?.[0])} />
        <Button type="button" disabled={busy || disabled} onClick={() => input.current?.click()}><Upload size={16} />{busy ? "Subiendo…" : video ? "Cambiar vídeo" : "Subir vídeo"}</Button>
        <span className="min-w-0 truncate text-fog">{video ? `${video.name} · ${(video.size / 1048576).toFixed(1)} MB` : `O arrástralo aquí. MP4, MOV o WebM, hasta ${MAX_VIDEO_MB} MB.`}</span>
      </div>
      {disabled && <p className="mt-2 text-fog">Guarda los cambios antes de subir el vídeo.</p>}
      {video && item.status !== "in_progress" && !disabled && <p className="mt-2 text-warn">Si cambias el vídeo, la pieza necesitará otra aprobación.</p>}
      {error && <p role="alert" className="mt-2 text-bad">{error}</p>}
    </section>
  );
}
