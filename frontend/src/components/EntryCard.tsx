'use client';

import { format, parseISO } from 'date-fns';
import BulletList from './BulletList';
import type { Bullet } from '@/lib/api';

interface EntryCardProps {
  entry: {
    id: string;
    date: string;
    bullets: Bullet[];
  };
  editable?: boolean;
  onBulletAdd?: (type: string, content: string) => void;
  onBulletUpdate?: (bulletId: string, content: string) => void;
  onBulletDelete?: (bulletId: string) => void;
  onBulletsChange?: (bullets: Bullet[]) => void; // For local-only changes
}

export default function EntryCard({
  entry,
  editable = false,
  onBulletAdd,
  onBulletUpdate,
  onBulletDelete,
  onBulletsChange,
}: EntryCardProps) {
  const groupBullets = (bullets: Bullet[]) => ({
    walkthrough: bullets
      .filter((b) => b.type === 'walkthrough')
      .sort((a, b) => a.position - b.position),
    todo: bullets
      .filter((b) => b.type === 'todo')
      .sort((a, b) => a.position - b.position),
    shoutout: bullets
      .filter((b) => b.type === 'shoutout')
      .sort((a, b) => a.position - b.position),
  });

  const grouped = groupBullets(entry.bullets);

  const handleAdd = (type: string) => (content: string) => {
    onBulletAdd?.(type, content);
  };

  const handleLocalChange = (type: string) => (updatedBullets: { id?: string; content: string; position: number }[]) => {
    if (!onBulletsChange) return;

    // Replace bullets of this type with updated ones
    const otherBullets = entry.bullets.filter((b) => b.type !== type);
    const typedBullets = updatedBullets.map((b) => ({
      ...b,
      type: type as 'walkthrough' | 'todo' | 'shoutout',
      id: b.id || '',
    }));
    onBulletsChange([...otherBullets, ...typedBullets]);
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold mb-6">
        {format(parseISO(entry.date), 'EEEE, MMMM d, yyyy')}
      </h2>

      <BulletList
        title="What I did"
        bullets={grouped.walkthrough}
        editable={editable}
        onAdd={onBulletAdd ? handleAdd('walkthrough') : undefined}
        onUpdate={onBulletUpdate}
        onDelete={onBulletDelete}
        onChange={onBulletsChange ? handleLocalChange('walkthrough') : undefined}
      />

      <BulletList
        title="To-dos"
        bullets={grouped.todo}
        editable={editable}
        onAdd={onBulletAdd ? handleAdd('todo') : undefined}
        onUpdate={onBulletUpdate}
        onDelete={onBulletDelete}
        onChange={onBulletsChange ? handleLocalChange('todo') : undefined}
      />

      <BulletList
        title="Highlights"
        bullets={grouped.shoutout}
        editable={editable}
        onAdd={onBulletAdd ? handleAdd('shoutout') : undefined}
        onUpdate={onBulletUpdate}
        onDelete={onBulletDelete}
        onChange={onBulletsChange ? handleLocalChange('shoutout') : undefined}
      />
    </div>
  );
}
