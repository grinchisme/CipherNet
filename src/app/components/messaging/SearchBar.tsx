import React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '../ui/utils';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchBar({ value, onChange, placeholder = 'Search...', className }: SearchBarProps) {
  return (
    <div className={cn('relative', className)}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373]" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          'w-full pl-10 pr-10 py-2.5 rounded-lg',
          'bg-[#141414] border border-[rgba(251,191,36,0.15)]',
          'text-[#e5e5e5] placeholder:text-[#737373]',
          'focus:outline-none focus:border-[rgba(251,191,36,0.3)] focus:ring-1 focus:ring-[#fbbf24]',
          'transition-colors text-sm'
        )}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#fbbf24] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
