import React from 'react';
import { cn } from '../ui/utils';

interface LoadingSkeletonProps {
  count?: number;
  className?: string;
}

export function ChatListSkeleton({ count = 5 }: LoadingSkeletonProps) {
  return (
    <div className="divide-y divide-[rgba(251,191,36,0.1)]">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="px-4 py-3 flex items-center gap-3 animate-pulse">
          <div className="w-10 h-10 rounded-lg bg-[rgba(251,191,36,0.1)]" />
          <div className="flex-1">
            <div className="h-4 bg-[rgba(251,191,36,0.1)] rounded w-3/4 mb-2" />
            <div className="h-3 bg-[rgba(251,191,36,0.05)] rounded w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MessageSkeleton({ count = 3 }: LoadingSkeletonProps) {
  return (
    <div className="space-y-4 p-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={cn(
            'flex gap-3 animate-pulse',
            i % 2 === 0 ? 'justify-start' : 'justify-end'
          )}
        >
          {i % 2 === 0 && <div className="w-8 h-8 rounded-lg bg-[rgba(251,191,36,0.1)]" />}
          <div className={cn('flex flex-col', i % 2 === 0 ? 'max-w-[70%]' : 'max-w-[70%] items-end')}>
            <div
              className={cn(
                'h-16 rounded-lg w-64',
                i % 2 === 0 ? 'bg-[rgba(251,191,36,0.05)]' : 'bg-[rgba(251,191,36,0.1)]'
              )}
            />
            <div className="h-3 bg-[rgba(251,191,36,0.05)] rounded w-16 mt-2" />
          </div>
          {i % 2 !== 0 && <div className="w-8 h-8" />}
        </div>
      ))}
    </div>
  );
}
