import Image from 'next/image';

import { cn } from '@/lib/utils';

export function EmptyState({
  message,
  size = 'default',
}: {
  message: string;
  size?: 'default' | 'compact';
}) {
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/70 bg-muted/20 px-4 py-6 text-center',
        size === 'compact' && 'py-1',
      )}
    >
      <div
        className={cn(
          'flex size-32 items-center justify-center rounded-full bg-gradient-to-br from-primary/10 via-accent/70 to-muted p-3 ring-1 ring-border/50',
          size === 'compact' && 'size-24',
        )}
      >
        <Image
          src="/nodata.svg"
          alt=""
          aria-hidden="true"
          width={673}
          height={739}
          className="h-full w-full object-contain drop-shadow-sm"
        />
      </div>
      <p className="max-w-md text-sm leading-6 text-muted-foreground">
        {message}
      </p>
    </div>
  );
}
