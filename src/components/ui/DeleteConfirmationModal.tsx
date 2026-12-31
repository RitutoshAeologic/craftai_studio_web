"use client";

import React from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

export interface DeleteConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  title?: string;
  subtitle?: string;
  description?: string;
  isDeleting?: boolean;
}

export function DeleteConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Delete Creation?",
  subtitle,
  description,
  isDeleting = false,
}: DeleteConfirmationModalProps) {
  const { colors: S } = useTheme();
  if (!isOpen) return null;

  const displaySubtitle =
    subtitle ||
    description ||
    "This will permanently delete this image from your cloud library and Supabase storage. This action cannot be undone.";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm transition-opacity"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl p-6 shadow-2xl relative overflow-hidden"
        style={{
          background: S.surface,
          border: `1px solid ${S.border}`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          disabled={isDeleting}
          style={{
            background: S.surfaceLight,
            color: S.textMuted,
            border: `1px solid ${S.border}`,
          }}
          className="absolute top-4 right-4 p-1.5 rounded-full transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header with Warning Icon */}
        <div className="flex items-center gap-3.5 mb-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            style={{
              background: `${S.accentError}18`,
              border: `1px solid ${S.accentError}40`,
              color: S.accentError,
            }}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold m-0" style={{ color: S.textPrimary }}>
              {title}
            </h3>
            <p className="text-xs font-medium m-0" style={{ color: S.accentError }}>
              Permanent destructive action
            </p>
          </div>
        </div>

        {/* Subtitle */}
        <p className="text-xs leading-relaxed mb-6 mt-1" style={{ color: S.textSecondary }}>
          {displaySubtitle}
        </p>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            style={{
              background: S.surfaceLight,
              color: S.textPrimary,
              border: `1px solid ${S.border}`,
            }}
            className="px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            style={{
              background: S.accentError,
              color: "#000000",
              border: "none",
            }}
            className="px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            {isDeleting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
