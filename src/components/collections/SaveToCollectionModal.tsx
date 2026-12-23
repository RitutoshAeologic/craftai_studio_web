'use client';

import React, { useEffect, useState } from 'react';
import { X, FolderPlus, FolderHeart, Check, Loader2 } from 'lucide-react';
import {
  fetchCollections,
  createCollection,
  savePrivateArtwork,
  type CollectionFolder,
} from '@/lib/supabase/db';
import { useTheme } from '@/context/ThemeContext';
import { ThemeLoader } from '@/components/ui/ThemeLoader';

interface SaveToCollectionModalProps {
  artwork: {
    id: string;
    prompt: string;
    image_url: string;
    model?: string;
    aspect_ratio?: string;
  };
  onSaved: (collectionName: string) => void;
  onClose: () => void;
}

export function SaveToCollectionModal({
  artwork,
  onSaved,
  onClose,
}: SaveToCollectionModalProps) {
  const { colors: S } = useTheme();
  const [collections, setCollections] = useState<CollectionFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchCollections()
      .then((cols) => {
        if (active) setCollections(cols);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveToFolder = async (col?: CollectionFolder) => {
    setSavingId(col?.id || 'default');
    try {
      await savePrivateArtwork({
        id: artwork.id,
        prompt: artwork.prompt,
        image_url: artwork.image_url,
        model: artwork.model,
        aspect_ratio: artwork.aspect_ratio || '1:1',
        collectionId: col?.id,
      });
      onSaved(col?.name || 'All Saved');
      onClose();
    } finally {
      setSavingId(null);
    }
  };

  const handleCreateAndSave = async () => {
    const clean = newName.trim();
    if (!clean || creating) return;
    setCreating(true);
    try {
      const created = await createCollection(clean);
      if (created) {
        setCollections((prev) => [...prev, created]);
        setNewName('');
        await handleSaveToFolder(created);
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 95,
        background: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          borderRadius: '20px',
          background: S.surface,
          border: `1px solid ${S.border}`,
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FolderHeart size={18} style={{ color: S.primary }} />
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: S.textPrimary }}>
              Save to Collection
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              background: S.surfaceLight,
              border: `1px solid ${S.border}`,
              color: S.textPrimary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={14} />
          </button>
        </div>

        {/* Create New Collection Row */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleCreateAndSave();
            }}
            placeholder="New collection name..."
            style={{
              flex: 1,
              height: '38px',
              padding: '0 12px',
              borderRadius: '10px',
              background: S.surfaceLight,
              border: `1px solid ${S.border}`,
              color: S.textPrimary,
              fontSize: '13px',
              outline: 'none',
            }}
          />
          <button
            type="button"
            disabled={!newName.trim() || creating}
            onClick={handleCreateAndSave}
            style={{
              height: '38px',
              padding: '0 14px',
              borderRadius: '10px',
              border: 'none',
              background: newName.trim()
                ? 'linear-gradient(90deg, #946DF0 0%, #E87DB3 53.6%, #F3B178 100%)'
                : S.surfaceLight,
              color: newName.trim() ? '#000000' : S.textMuted,
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: newName.trim() ? 'pointer' : 'not-allowed',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {creating ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <FolderPlus size={14} />}
            <span>Create</span>
          </button>
        </div>

        {/* Collection List */}
        {loading ? (
          <ThemeLoader size="md" label="Loading collections..." />
        ) : collections.length === 0 ? (
          <button
            type="button"
            disabled={savingId !== null}
            onClick={() => handleSaveToFolder(undefined)}
            style={{
              padding: '12px 14px',
              borderRadius: '12px',
              background: S.surfaceLight,
              border: `1px solid ${S.border}`,
              color: S.textPrimary,
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span>All Saved (Default)</span>
            <Check size={15} style={{ color: S.primary }} />
          </button>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '260px', overflowY: 'auto' }}>
            {collections.map((col) => (
              <button
                key={col.id}
                type="button"
                disabled={savingId !== null}
                onClick={() => handleSaveToFolder(col)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '12px',
                  background: S.surfaceLight,
                  border: `1px solid ${S.border}`,
                  color: S.textPrimary,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '8px',
                      background: S.surface,
                      overflow: 'hidden',
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {col.cover_image_url ? (
                      <img src={col.cover_image_url} alt={col.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <FolderHeart size={16} style={{ color: S.textMuted }} />
                    )}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: S.textPrimary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {col.name}
                    </div>
                    <div style={{ fontSize: '11px', color: S.textSecondary }}>
                      {col.items.length} {col.items.length === 1 ? 'item' : 'items'}
                    </div>
                  </div>
                </div>
                {savingId === col.id ? (
                  <Loader2 size={15} style={{ color: S.primary, animation: 'spin 1s linear infinite' }} />
                ) : (
                  <Check size={15} style={{ color: S.textMuted }} />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
