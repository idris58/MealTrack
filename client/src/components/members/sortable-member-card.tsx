/**
 * dnd-kit wrapper around the premium MemberCard.
 */

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { MemberCard, type MemberCardProps } from './member-card';
import { cn } from '@/lib/utils';

export function SortableMemberCard({
  canReorder = false,
  ...cardProps
}: MemberCardProps & { canReorder?: boolean }) {
  const {
    attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging,
  } = useSortable({ id: cardProps.member.id, disabled: !canReorder });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 20 : undefined }}
      className={cn('h-full', isDragging && 'relative opacity-90', transition && 'motion-reduce:transition-none')}
      {...attributes}
    >
      <MemberCard
        {...cardProps}
        isDragging={isDragging}
        dragHandleProps={canReorder ? { ref: setActivatorNodeRef, ...listeners } : undefined}
      />
    </div>
  );
}
