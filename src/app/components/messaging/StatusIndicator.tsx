import React from 'react';
import { cn } from '../ui/utils';

interface StatusIndicatorProps {
  status: 'online' | 'offline' | 'away';
  size?: 'sm' | 'md' | 'lg';
  showPulse?: boolean;
}

export function StatusIndicator({ status, size = 'md', showPulse = true }: StatusIndicatorProps) {
  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4',
  };

  const statusColors = {
    online: 'bg-[#10b981]',
    away: 'bg-[#f59e0b]',
    offline: 'bg-[#737373]',
  };

  return (
    <div className="relative inline-flex">
      <div className={cn('rounded-full', sizeClasses[size], statusColors[status])} />
      {status === 'online' && showPulse && (
        <div
          className={cn(
            'absolute inset-0 rounded-full animate-ping opacity-75',
            sizeClasses[size],
            statusColors[status]
          )}
        />
      )}
    </div>
  );
}
