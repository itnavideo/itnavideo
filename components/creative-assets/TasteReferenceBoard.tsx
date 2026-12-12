"use client";

import React, { useEffect, useState } from "react";
import {
  BookmarkPlus,
  ExternalLink,
  Layers,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Zap,
} from "lucide-react";
import type { CanvasTexture } from "@/remotion/creative-assets/backgrounds/backgroundColors";
import type { SceneTransitionStyle } from "@/components/creative-assets/videoscenes";
import {
  PLATFORM_LABELS,
  STARTER_TASTE_REFERENCES,
  loadTasteReferences,
  removeTasteReference,
  saveTasteReference,
  type ReferencePacingStyle,
  type ReferencePlatform,
  type TasteReferenceItem,
} from "@/lib/tasteReferences";

export interface TasteReferenceBoardProps {
  currentThemeId: string;
  currentFontFamily: string;
  currentPacingStyle: ReferencePacingStyle;
  currentTransitionStyle: SceneTransitionStyle;
  currentTexture: CanvasTexture;
  onApplyColors: (paletteThemeId: string) => void;
  onApplyPacingAndTransition: (pacing: ReferencePacingStyle, transition: SceneTransitionStyle) => void;
  onApplyFontAndTexture: (fontFamily: string, texture: CanvasTexture) => void;
}

export function TasteReferenceBoard({
  currentThemeId,
  currentFontFamily,
  currentPacingStyle,
  currentTransitionStyle,
  currentTexture,
  onApplyColors,
  onApplyPacingAndTransition,
  onApplyFontAndTexture,
}: TasteReferenceBoardProps) {
  const [references, setReferences] = useState<TasteReferenceItem[]>(STARTER_TASTE_REFERENCES);
  const [showAddForm, setShowAddForm] = useState(false);

  const [colorSourceTitle, setColorSourceTitle] = useState<string | null>(null);
  const [pacingSourceTitle, setPacingSourceTitle] = useState<string | null>(null);
  const [typeSourceTitle, setTypeSourceTitle] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<ReferencePlatform>("behance");
  const [url, setUrl] = useState("");
  const [whyItWorks, setWhyItWorks] = useState("");

  useEffect(() => {
    const id = window.setTimeout(() => {
      setReferences(loadTasteReferences());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const handleSaveCurrentAsReference = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const next = saveTasteReference({
      title,
      platform,
      url,
      whyItWorks,
      paletteThemeId: currentThemeId,
      fontFamily: currentFontFamily,
      pacingStyle: currentPacingStyle,
      transitionStyle: currentTransitionStyle,
      canvasTexture: currentTexture,
    });
    setReferences(next);
    setTitle("");
    setUrl("");
    setWhyItWorks("");
    setShowAddForm(false);
  };

  const handleDelete = (id: string) => {
    setReferences(removeTasteReference(id));
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-violet-600 to-orange-500 text-white flex items-center justify-center shadow-sm shrink-0">
            <Layers size={20} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-black text-slate-900 tracking-tight">
                Taste &amp; Reference Board
              </h3>
              <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 font-mono">
                Mix &amp; Match Ideas
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Save edits from Instagram, Pinterest, Behance &amp; Dribbble, note why they work, and combine colors from one with pacing or texture from another.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black transition cursor-pointer shrink-0"
        >
          <Plus size={14} />
          <span>{showAddForm ? "Close Form" : "Save Reference"}</span>
        </button>
      </div>

      {/* Active Mix & Match Recipe Strip */}
      {(colorSourceTitle || pacingSourceTitle || typeSourceTitle) && (
        <div className="rounded-2xl border border-violet-200 bg-violet-50/50 px-4 py-2.5 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 font-black text-violet-800">
            <Sparkles size={12} />
            Active Blend:
          </span>
          {colorSourceTitle && (
            <span className="px-2 py-0.5 rounded-full bg-white border border-sky-200 text-sky-800 font-bold">
              Colors: {colorSourceTitle}
            </span>
          )}
          {pacingSourceTitle && (
            <span className="px-2 py-0.5 rounded-full bg-white border border-orange-200 text-orange-800 font-bold">
              Pacing &amp; Cuts: {pacingSourceTitle}
            </span>
          )}
          {typeSourceTitle && (
            <span className="px-2 py-0.5 rounded-full bg-white border border-amber-200 text-amber-800 font-bold">
              Font &amp; Texture: {typeSourceTitle}
            </span>
          )}
        </div>
      )}

      {/* Save Reference Form (captures current studio settings + observation note) */}
      {showAddForm && (
        <form
          onSubmit={handleSaveCurrentAsReference}
          className="rounded-2xl border border-orange-200 bg-orange-50/40 p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-black text-slate-900">
            <BookmarkPlus size={14} className="text-orange-600" />
            <span>Save Admired Reference &amp; Study Why It Works</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Reference title (e.g., Iman Documentary Hook)"
              className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
            />
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as ReferencePlatform)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-orange-500"
            >
              <option value="instagram">Instagram</option>
              <option value="pinterest">Pinterest</option>
              <option value="behance">Behance</option>
              <option value="dribbble">Dribbble</option>
              <option value="youtube">YouTube</option>
              <option value="other">Other</option>
            </select>
          </div>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Optional link (https://instagram.com/... or behance.net/...)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
          />
          <textarea
            rows={2}
            value={whyItWorks}
            onChange={(e) => setWhyItWorks(e.target.value)}
            placeholder="Why does this edit work? (e.g., 60-30-10 warm palette + crisp J-cuts + generous margins)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              Captures current studio traits: <strong>{currentThemeId}</strong> ·{" "}
              <strong>{currentFontFamily}</strong> · <strong>{currentPacingStyle}</strong> ·{" "}
              <strong>{currentTexture}</strong>
            </span>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black cursor-pointer"
            >
              Save to Board
            </button>
          </div>
        </form>
      )}

      {/* Reference Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {references.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between gap-3 hover:border-orange-300 transition"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-900 text-white">
                    {PLATFORM_LABELS[item.platform]}
                  </span>
                  <h4 className="text-xs font-black text-slate-900 truncate">{item.title}</h4>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition"
                      title="Open original reference"
                    >
                      <ExternalLink size={12} />
                    </a>
                  )}
                  {!item.isStarter && (
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      title="Remove reference"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-slate-600 leading-relaxed bg-white rounded-xl border border-slate-200/80 px-3 py-2">
                <strong className="text-slate-800">Why it works: </strong>
                {item.whyItWorks}
              </p>
            </div>

            {/* Selective Mix & Match Controls */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {item.paletteThemeId && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyColors(item.paletteThemeId!);
                    setColorSourceTitle(item.title);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-[10px] font-bold transition cursor-pointer"
                >
                  <Palette size={11} />
                  <span>Use Colors</span>
                </button>
              )}
              {(item.pacingStyle || item.transitionStyle) && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyPacingAndTransition(
                      item.pacingStyle || currentPacingStyle,
                      (item.transitionStyle as SceneTransitionStyle) || currentTransitionStyle
                    );
                    setPacingSourceTitle(item.title);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-800 text-[10px] font-bold transition cursor-pointer"
                >
                  <Zap size={11} />
                  <span>Use Pacing &amp; Cuts</span>
                </button>
              )}
              {(item.fontFamily || item.canvasTexture) && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyFontAndTexture(
                      item.fontFamily || currentFontFamily,
                      item.canvasTexture || currentTexture
                    );
                    setTypeSourceTitle(item.title);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-bold transition cursor-pointer"
                >
                  <Type size={11} />
                  <span>Use Font &amp; Texture</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
