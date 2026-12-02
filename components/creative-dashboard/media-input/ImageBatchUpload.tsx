"use client";

import React, { useRef } from "react";
import { ImagePlus, X, ArrowUp, ArrowDown } from "lucide-react";
import {
  STUDIO_CARD_CLASS,
  STUDIO_DROPZONE_CLASS,
  STUDIO_SECTION_TITLE,
  STUDIO_SECTION_SUBTITLE,
} from "@/components/dashboard/shared/studioDesignSystem";

export interface UploadedImageItem {
  id: string;
  file?: File;
  previewUrl: string;
  name: string;
}

export interface ImageBatchUploadProps {
  images: UploadedImageItem[];
  onChange: (images: UploadedImageItem[]) => void;
  minImages?: number;
  maxImages?: number;
  title?: string;
  subtitle?: string;
  className?: string;
}

/**
 * Reusable multi-image uploader & reorderable grid for Image-to-Video, Compare Explainer, and Book Summary.
 */
export function ImageBatchUpload({
  images,
  onChange,
  minImages = 1,
  maxImages = 20,
  title = "Upload Scene Images",
  subtitle = "PNG, JPG or WebP • Reorder images to control sequence",
  className = "",
}: ImageBatchUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const remaining = Math.max(0, maxImages - images.length);
    const added: UploadedImageItem[] = Array.from(files)
      .slice(0, remaining)
      .map((file, idx) => ({
        id: `${Date.now()}-${idx}-${file.name}`,
        file,
        previewUrl: URL.createObjectURL(file),
        name: file.name,
      }));
    if (added.length > 0) {
      onChange([...images, ...added]);
    }
  };

  const removeImage = (id: string) => {
    onChange(images.filter((img) => img.id !== id));
  };

  const moveImage = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= images.length) return;
    const copy = [...images];
    [copy[index], copy[nextIdx]] = [copy[nextIdx], copy[index]];
    onChange(copy);
  };

  return (
    <div className={`${STUDIO_CARD_CLASS} space-y-4 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className={STUDIO_SECTION_TITLE}>{title}</h3>
          <p className={STUDIO_SECTION_SUBTITLE}>
            {subtitle} • {images.length}/{maxImages} selected (min {minImages})
          </p>
        </div>
      </div>

      {images.length < maxImages && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
          className={STUDIO_DROPZONE_CLASS}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*,.png,.jpg,.jpeg,.webp"
            multiple={maxImages > 1}
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <ImagePlus size={22} className="text-orange-500" />
          <span className="text-xs font-bold text-slate-800">Click to add images</span>
          <span className="text-[11px] text-slate-500">PNG, JPG, WebP</span>
        </div>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {images.map((img, idx) => (
            <div
              key={img.id}
              className="group relative rounded-xl border border-slate-200 bg-slate-50 overflow-hidden"
            >
              <img src={img.previewUrl} alt={img.name} className="w-full h-28 object-cover" />
              <div className="flex items-center justify-between px-2 py-1.5 bg-white border-t border-slate-200">
                <span className="text-[11px] font-bold text-slate-700 truncate">#{idx + 1}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveImage(idx, -1)}
                    disabled={idx === 0}
                    className="p-1 rounded hover:bg-slate-100 text-slate-600 disabled:opacity-30 cursor-pointer"
                    aria-label="Move up"
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(idx, 1)}
                    disabled={idx === images.length - 1}
                    className="p-1 rounded hover:bg-slate-100 text-slate-600 disabled:opacity-30 cursor-pointer"
                    aria-label="Move down"
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(img.id)}
                    className="p-1 rounded hover:bg-rose-50 text-rose-600 cursor-pointer"
                    aria-label="Remove image"
                  >
                    <X size={12} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ImageBatchUpload;

