import React from 'react';
import { User } from '../../types';
import { StatusIndicator } from './StatusIndicator';
import { cn } from '../ui/utils';

interface UserAvatarProps {
  user: User;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showStatus?: boolean;
  className?: string;
}

export function UserAvatar({ user, size = 'md', showStatus = true, className }: UserAvatarProps) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
  };

  const statusPositions = {
    sm: 'bottom-0 right-0',
    md: 'bottom-0 right-0',
    lg: 'bottom-0.5 right-0.5',
    xl: 'bottom-1 right-1',
  };

  // Generate initials from display name
  const initials = user.displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className={cn('relative inline-flex', className)}>
      {user.avatar ? (
        <img
          src={user.avatar}
          alt={user.displayName}
          className={cn(
            'rounded-lg object-cover border border-[rgba(251,191,36,0.2)]',
            sizeClasses[size]
          )}
        />
      ) : (
        <div
          className={cn(
            'rounded-lg flex items-center justify-center font-medium',
            'bg-gradient-to-br from-[#1a1a1a] to-[#2a2a2a]',
            'border border-[rgba(251,191,36,0.2)]',
            'text-[#fbbf24]',
            sizeClasses[size]
          )}
        >
          {initials}
        </div>
      )}
      {showStatus && (
        <div className={cn('absolute', statusPositions[size])}>
          <StatusIndicator status={user.status} size={size === 'sm' ? 'sm' : 'md'} />
        </div>
      )}
    </div>
  );
}
