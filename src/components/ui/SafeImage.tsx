"use client";

import { useState, useEffect } from "react";
import { ImageOff } from "lucide-react";

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
  fallbackText?: string;
  containerClassName?: string;
}

/**
 * Renders an image with automatic fallback handling so broken URLs never display
 * native broken-image icons.
 */
export default function SafeImage({
  src,
  alt = "",
  fallbackSrc,
  fallbackText,
  className = "",
  containerClassName = "",
  loading = "lazy",
  decoding = "async",
  ...rest
}: SafeImageProps) {
  const [currentSrc, setCurrentSrc] = useState<string | undefined>(
    typeof src === "string" ? src : undefined
  );
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setCurrentSrc(typeof src === "string" ? src : undefined);
    setHasError(false);
  }, [src]);

  if (!currentSrc || hasError) {
    if (fallbackText) {
      return (
        <div
          className={`w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20 text-white font-bold select-none ${containerClassName}`}
          aria-label={alt}
        >
          {fallbackText}
        </div>
      );
    }

    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center bg-white/5 text-slate-400 gap-1.5 p-3 ${containerClassName}`}
        aria-label={alt}
      >
        <ImageOff className="w-6 h-6 opacity-50" />
        {alt && <span className="text-[10px] text-center line-clamp-2 opacity-70">{alt}</span>}
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading={loading}
      decoding={decoding}
      className={className}
      onError={() => {
        if (fallbackSrc && currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        } else {
          setHasError(true);
        }
      }}
      {...rest}
    />
  );
}
