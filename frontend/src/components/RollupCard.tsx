'use client';

import BulletList from './BulletList';
import type { RollupBullet } from '@/lib/api';

interface RollupCardProps {
  rollup: {
    id?: string;
    period_type: string;
    period_start: string;
    bullets: RollupBullet[];
  };
  editable?: boolean;
  onBulletAdd?: (type: string, content: string) => void;
  onBulletUpdate?: (bulletId: string, content: string) => void;
  onBulletDelete?: (bulletId: string) => void;
  onBulletsChange?: (bullets: RollupBullet[]) => void;
}

export default function RollupCard({
  rollup,
  editable = false,
  onBulletAdd,
  onBulletUpdate,
  onBulletDelete,
  onBulletsChange,
}: RollupCardProps) {
  const groupBullets = (bullets: RollupBullet[]) => ({
    accomplishment: bullets
      .filter((b) => b.type === 'accomplishment')
      .sort((a, b) => a.position - b.position),
    task: bullets
      .filter((b) => b.type === 'task')
      .sort((a, b) => a.position - b.position),
    highlight: bullets
      .filter((b) => b.type === 'highlight')
      .sort((a, b) => a.position - b.position),
  });

  const grouped = groupBullets(rollup.bullets);

  const handleAdd = (type: string) => (content: string) => {
    onBulletAdd?.(type, content);
  };

  const handleLocalChange = (type: string) => (updatedBullets: { id?: string; content: string; position: number }[]) => {
    if (!onBulletsChange) return;

    const otherBullets = rollup.bullets.filter((b) => b.type !== type);
    const typedBullets = updatedBullets.map((b) => ({
      ...b,
      type: type as 'accomplishment' | 'task' | 'highlight',
      id: b.id || '',
    }));
    onBulletsChange([...otherBullets, ...typedBullets]);
  };

  const formatPeriod = () => {
    if (rollup.period_type === 'weekly') {
      const [year, week] = rollup.period_start.split('-W');
      return `Week ${parseInt(week)}, ${year}`;
    } else {
      const [year, month] = rollup.period_start.split('-');
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
      return `${monthNames[parseInt(month) - 1]} ${year}`;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold mb-6">
        {formatPeriod()}
      </h2>

      <BulletList
        title="Key Accomplishments"
        bullets={grouped.accomplishment}
        editable={editable}
        onAdd={onBulletAdd ? handleAdd('accomplishment') : undefined}
        onUpdate={onBulletUpdate}
        onDelete={onBulletDelete}
        onChange={onBulletsChange ? handleLocalChange('accomplishment') : undefined}
      />

      <BulletList
        title="Tasks Summary"
        bullets={grouped.task}
        editable={editable}
        onAdd={onBulletAdd ? handleAdd('task') : undefined}
        onUpdate={onBulletUpdate}
        onDelete={onBulletDelete}
        onChange={onBulletsChange ? handleLocalChange('task') : undefined}
      />

      <BulletList
        title="Highlights & Wins"
        bullets={grouped.highlight}
        editable={editable}
        onAdd={onBulletAdd ? handleAdd('highlight') : undefined}
        onUpdate={onBulletUpdate}
        onDelete={onBulletDelete}
        onChange={onBulletsChange ? handleLocalChange('highlight') : undefined}
      />
    </div>
  );
}
