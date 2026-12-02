/** Inline cycle rename control shared by Settings and the dashboard. */

import { CheckCircle2, Loader2, Pencil, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { CycleOperations } from './use-cycle-operations';

export function CycleRenameControl({
  ops,
  titleId,
  className,
  titleClassName,
  showEditButton = true,
}: {
  ops: CycleOperations;
  titleId?: string;
  className?: string;
  titleClassName?: string;
  showEditButton?: boolean;
}) {
  return (
    <div className={cn('min-w-0', className)}>
      {ops.isRenaming ? (
        <div className="space-y-1.5">
          <div className="flex min-w-0 items-center gap-2">
            <Input
              ref={ops.renameInputRef}
              aria-label="Cycle name"
              value={ops.renameValue}
              onChange={(event) => {
                ops.setRenameValue(event.target.value);
                ops.setRenameError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void ops.saveRename();
                if (event.key === 'Escape') ops.cancelRename();
              }}
              className="h-9 min-w-0 flex-1 font-semibold"
              disabled={ops.isSavingName}
            />
            <Button
              type="button"
              size="icon"
              className="h-9 w-9 shrink-0"
              onClick={() => void ops.saveRename()}
              disabled={ops.isSavingName}
              aria-label="Save cycle name"
            >
              {ops.isSavingName ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-9 w-9 shrink-0"
              onClick={ops.cancelRename}
              disabled={ops.isSavingName}
              aria-label="Cancel rename"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          {ops.renameError ? (
            <p role="alert" className="text-xs font-medium text-destructive">{ops.renameError}</p>
          ) : null}
        </div>
      ) : (
        <div className="flex min-w-0 items-center gap-2">
          <h2 id={titleId} className={cn('min-w-0 truncate font-heading font-semibold tracking-tight', titleClassName)}>
            {ops.activeCycle?.name ?? 'No active cycle'}
          </h2>
          {showEditButton && ops.activeCycle ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
              onClick={ops.startRename}
              aria-label="Rename cycle"
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
