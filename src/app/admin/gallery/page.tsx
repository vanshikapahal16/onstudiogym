"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  Trash2,
  Check,
  Loader2,
  Image as ImageIcon,
  X,
  PlayCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import {
  getGalleryImages,
  addGalleryImage,
  removeGalleryImage,
  updateImageCaption,
  type GalleryImage,
} from "@/app/actions/gallery";
import { compressImageFile, isVideoMediaUrl } from "@/lib/imageUtils";
import SafeImage from "@/components/ui/SafeImage";

export default function AdminGalleryPage() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [newCaption, setNewCaption] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [activeMedia, setActiveMedia] = useState<GalleryImage | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadImages();
  }, []);

  async function loadImages() {
    setLoading(true);
    try {
      const data = await getGalleryImages();
      setImages(data);
    } catch {
      setFeedback({ type: "error", text: "Failed to load gallery items." });
    } finally {
      setLoading(false);
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFeedback(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith("video/") && file.size > 8 * 1024 * 1024) {
      setFeedback({
        type: "error",
        text: "Video file is too large (max 8 MB). Please upload a smaller clip.",
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    try {
      setSelectedFile(file);
      if (file.type.startsWith("image/")) {
        const compressed = await compressImageFile(file, 1400, 0.82);
        setPreviewUrl(compressed);
      } else {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreviewUrl(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    } catch {
      setFeedback({ type: "error", text: "Could not read selected file." });
    }
  };

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!previewUrl) return;

    setAdding(true);
    setFeedback(null);
    try {
      await addGalleryImage(previewUrl, newCaption.trim() || "Gym Media");
      setSelectedFile(null);
      setPreviewUrl(null);
      setNewCaption("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      await loadImages();
      setFeedback({
        type: "success",
        text: "Media uploaded and synced with the public website gallery.",
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err?.message || "Failed to upload file. Please try again.",
      });
    } finally {
      setAdding(false);
    }
  }

  async function handleRemove(id: string) {
    setDeletingId(id);
    setFeedback(null);
    try {
      await removeGalleryImage(id);
      await loadImages();
      setFeedback({
        type: "success",
        text: "Gallery item removed and synced with the public website.",
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err?.message || "Failed to delete media item.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  async function handleUpdateCaption(id: string, caption: string, prevCaption: string) {
    const trimmed = caption.trim();
    if (!trimmed || trimmed === prevCaption) return;
    try {
      await updateImageCaption(id, trimmed);
      setImages((prev) =>
        prev.map((img) => (img.id === id ? { ...img, caption: trimmed } : img))
      );
    } catch {
      setFeedback({ type: "error", text: "Failed to update caption." });
    }
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="glass-panel p-5 sm:p-6 rounded-2xl border border-white/10 relative overflow-hidden">
        <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-5">
          <Upload className="w-5 h-5 text-primary shrink-0" />
          Upload New Photo or Video
        </h3>

        {feedback && (
          <div
            className={`mb-4 rounded-xl p-3.5 text-xs font-semibold flex items-center justify-between gap-3 border ${
              feedback.type === "error"
                ? "bg-red-500/10 border-red-500/30 text-red-400"
                : "bg-primary/10 border-primary/30 text-primary"
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === "error" ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <Check className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="p-1 hover:opacity-75 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <form onSubmit={handleAdd} className="space-y-4 max-w-2xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                Select Photo or Video File
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleFileChange}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary/50 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-black hover:file:bg-primary/90 cursor-pointer text-xs sm:text-sm"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                Caption
              </label>
              <input
                type="text"
                value={newCaption}
                onChange={(e) => setNewCaption(e.target.value)}
                placeholder="e.g. Premium Cardio Zone"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50"
              />
            </div>
          </div>

          {previewUrl && (
            <div className="mt-4">
              <div className="flex items-center justify-between max-w-xs mb-2">
                <p className="text-xs text-muted-foreground">File Preview:</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewUrl(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="text-xs text-red-400 hover:text-red-300 cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <div className="w-full max-w-xs aspect-video rounded-xl overflow-hidden border border-white/20 bg-black">
                {selectedFile?.type.startsWith("video/") || previewUrl.startsWith("data:video/") ? (
                  <video src={previewUrl} controls className="w-full h-full object-cover" />
                ) : (
                  <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={adding || !previewUrl}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-primary text-black font-bold hover:bg-primary/90 transition-all shadow-[0_0_15px_rgba(0,255,178,0.3)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer text-sm"
          >
            {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            {adding ? "Uploading..." : "Upload to Gallery"}
          </button>
        </form>
      </div>

      <div className="glass-panel p-5 sm:p-6 rounded-2xl border border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 border-b border-white/10 pb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-primary shrink-0" />
            Live Gallery
          </h3>
          <div className="flex items-center gap-3">
            <span className="text-xs sm:text-sm text-muted-foreground">
              {images.length} items published
            </span>
            <button
              type="button"
              onClick={loadImages}
              disabled={loading}
              className="p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-white transition-colors cursor-pointer disabled:opacity-50"
              title="Refresh gallery"
              aria-label="Refresh gallery"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 gap-3">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-xs text-muted-foreground">Loading live gallery...</p>
          </div>
        ) : images.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">
            No media items published yet. Upload a photo or video above.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {images.map((img) => {
              const isVideo = isVideoMediaUrl(img.url);
              const isDeleting = deletingId === img.id;
              return (
                <motion.div
                  key={img.id}
                  layoutId={img.id}
                  className="group relative rounded-xl overflow-hidden border border-white/10 bg-white/5 flex flex-col"
                >
                  <div
                    onClick={() => setActiveMedia(img)}
                    className="aspect-video relative bg-black flex items-center justify-center cursor-pointer overflow-hidden"
                  >
                    {isVideo ? (
                      <>
                        <video
                          src={img.url}
                          className="w-full h-full object-cover"
                          muted
                          playsInline
                          preload="metadata"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/35 group-hover:bg-black/15 transition-colors">
                          <PlayCircle className="w-10 h-10 text-primary opacity-90 group-hover:scale-110 transition-all duration-300 drop-shadow-[0_0_10px_rgba(0,255,178,0.5)]" />
                        </div>
                      </>
                    ) : (
                      <SafeImage
                        src={img.url}
                        alt={img.caption}
                        className="w-full h-full object-cover group-hover:scale-105 transition-all duration-500"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                    {/* Visible on touch devices, hover-reveal on desktop */}
                    <div className="absolute top-2.5 right-2.5 flex gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity z-10">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemove(img.id);
                        }}
                        aria-label={`Delete ${img.caption}`}
                        className="p-2 rounded-lg bg-destructive/90 backdrop-blur-sm text-white hover:bg-destructive transition-colors cursor-pointer disabled:opacity-50 shadow-lg"
                      >
                        {isDeleting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="p-3 bg-[#0B0F19]">
                    <input
                      type="text"
                      defaultValue={img.caption}
                      onBlur={(e) => handleUpdateCaption(img.id, e.target.value, img.caption)}
                      aria-label="Image caption"
                      className="w-full bg-white/[0.03] border border-transparent focus:border-primary/40 text-sm text-white focus:outline-none rounded-lg px-2 py-1.5 transition-colors"
                    />
                    <p className="text-[11px] text-muted-foreground mt-1.5 px-1">
                      Tap caption to edit • Auto-synced
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {activeMedia && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/95 p-4 md:p-8 backdrop-blur-md overflow-y-auto"
            onClick={() => setActiveMedia(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative max-w-5xl w-full max-h-[85vh] bg-[#0B0F19] rounded-2xl overflow-hidden border border-white/10 flex flex-col shadow-2xl my-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center px-5 py-3.5 border-b border-white/10 bg-black/40">
                <span className="text-sm font-semibold text-primary uppercase tracking-wider">
                  Media Preview
                </span>
                <button
                  onClick={() => setActiveMedia(null)}
                  className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-hidden bg-black flex items-center justify-center p-4 min-h-[35vh] max-h-[65vh]">
                {isVideoMediaUrl(activeMedia.url) ? (
                  <video
                    src={activeMedia.url}
                    controls
                    autoPlay
                    className="max-w-full max-h-full object-contain rounded-lg"
                  />
                ) : (
                  <SafeImage
                    src={activeMedia.url}
                    alt={activeMedia.caption}
                    loading="eager"
                    className="max-w-full max-h-full object-contain rounded-lg"
                  />
                )}
              </div>

              {activeMedia.caption && (
                <div className="p-4 sm:p-5 border-t border-white/10 bg-black/40 text-center">
                  <p className="text-white text-sm sm:text-base font-medium">{activeMedia.caption}</p>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
