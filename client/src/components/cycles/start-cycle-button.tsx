/** Standalone start action with its shared dialog, for empty dashboard states. */

import type { ComponentProps } from 'react';
import { Play } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { StartCycleDialog } from './cycle-dialogs';
import { useCycleOperations } from './use-cycle-operations';

export function StartCycleButton({
  label = 'Start new cycle',
  className,
  ...props
}: ComponentProps<typeof Button> & { label?: string }) {
  const ops = useCycleOperations();

  return (
    <>
      <Button {...props} className={cn('gap-2', className)} onClick={ops.openStartDialog}>
        <Play className="h-4 w-4" />
        {label}
      </Button>
      <StartCycleDialog ops={ops} />
    </>
  );
}
