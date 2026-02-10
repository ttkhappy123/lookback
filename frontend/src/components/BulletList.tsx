'use client';

import { useState, useRef, useEffect } from 'react';

interface BulletItem {
  id?: string;
  content: string;
  position: number;
}

interface BulletListProps {
  bullets: BulletItem[];
  title: string;
  editable?: boolean;
  onAdd?: (content: string) => void;
  onUpdate?: (id: string, content: string) => void;
  onDelete?: (id: string) => void;
  onChange?: (bullets: BulletItem[]) => void; // For local-only changes
}

export default function BulletList({
  bullets,
  title,
  editable = false,
  onAdd,
  onUpdate,
  onDelete,
  onChange,
}: BulletListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [newBullet, setNewBullet] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const newInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
    }
  }, [editingId]);

  const sortedBullets = [...bullets].sort((a, b) => a.position - b.position);

  const handleStartEdit = (bullet: BulletItem) => {
    if (!editable) return;
    setEditingId(bullet.id || `temp-${bullet.position}`);
    setEditValue(bullet.content);
  };

  const handleSaveEdit = () => {
    if (!editingId || !editValue.trim()) {
      setEditingId(null);
      return;
    }

    const bullet = bullets.find(b => (b.id || `temp-${b.position}`) === editingId);
    if (bullet) {
      if (bullet.id && onUpdate) {
        onUpdate(bullet.id, editValue.trim());
      } else if (onChange) {
        const updated = bullets.map(b =>
          (b.id || `temp-${b.position}`) === editingId
            ? { ...b, content: editValue.trim() }
            : b
        );
        onChange(updated);
      }
    }
    setEditingId(null);
    setEditValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveEdit();
    } else if (e.key === 'Escape') {
      setEditingId(null);
      setEditValue('');
    }
  };

  const handleAddBullet = () => {
    if (!newBullet.trim()) return;

    if (onAdd) {
      onAdd(newBullet.trim());
    } else if (onChange) {
      const maxPosition = Math.max(...bullets.map(b => b.position), -1);
      onChange([...bullets, { content: newBullet.trim(), position: maxPosition + 1 }]);
    }
    setNewBullet('');
    newInputRef.current?.focus();
  };

  const handleDeleteBullet = (bullet: BulletItem) => {
    if (bullet.id && onDelete) {
      onDelete(bullet.id);
    } else if (onChange) {
      onChange(bullets.filter(b => (b.id || `temp-${b.position}`) !== (bullet.id || `temp-${bullet.position}`)));
    }
  };

  return (
    <div className="mb-6">
      <h3 className="text-lg font-semibold text-gray-700 mb-3">{title}</h3>

      <ul className="space-y-2">
        {sortedBullets.map((bullet) => {
          const bulletKey = bullet.id || `temp-${bullet.position}`;
          const isEditing = editingId === bulletKey;

          return (
            <li key={bulletKey} className="flex items-start gap-2 group">
              <span className="text-gray-400 mt-1">•</span>

              {isEditing ? (
                <input
                  ref={inputRef}
                  type="text"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={handleSaveEdit}
                  onKeyDown={handleKeyDown}
                  className="flex-1 px-2 py-1 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <span
                  onClick={() => handleStartEdit(bullet)}
                  className={`flex-1 ${editable ? 'cursor-pointer hover:bg-gray-100 px-2 py-1 rounded -mx-2' : ''}`}
                >
                  {bullet.content}
                </span>
              )}

              {editable && !isEditing && (
                <button
                  onClick={() => handleDeleteBullet(bullet)}
                  className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 p-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {editable && (
        <div className="mt-3 flex gap-2">
          <input
            ref={newInputRef}
            type="text"
            value={newBullet}
            onChange={(e) => setNewBullet(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddBullet()}
            placeholder="Add new bullet..."
            className="flex-1 px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleAddBullet}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Add
          </button>
        </div>
      )}

      {sortedBullets.length === 0 && !editable && (
        <p className="text-gray-400 italic">No items</p>
      )}
    </div>
  );
}
