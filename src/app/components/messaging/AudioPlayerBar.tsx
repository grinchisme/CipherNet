import React from 'react';
import { Pause, Play, Gauge } from 'lucide-react';
import { cn } from '../ui/utils';

interface AudioPlayerBarProps {
  title: string;
  isPlaying: boolean;
  playbackRate: number;
  onTogglePlay: () => void;
  onToggleSpeed: () => void;
}

export function AudioPlayerBar({
  title,
  isPlaying,
  playbackRate,
  onTogglePlay,
  onToggleSpeed,
}: AudioPlayerBarProps) {
  return (
    <div className="border-b border-[rgba(251,191,36,0.08)] bg-[rgba(15,15,15,0.92)] px-4 py-2 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onTogglePlay}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[rgba(251,191,36,0.12)] text-[#fbbf24] transition-colors hover:bg-[rgba(251,191,36,0.18)]"
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
        </button>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-[#e5e5e5]">Voice message</p>
          <p className="truncate text-xs text-[#737373]">{title}</p>
        </div>

        <button
          type="button"
          onClick={onToggleSpeed}
          className={cn(
            'inline-flex items-center gap-2 rounded-full border border-[rgba(251,191,36,0.16)] px-3 py-1.5 text-xs font-medium text-[#fbbf24] transition-colors',
            'hover:bg-[rgba(251,191,36,0.08)]',
          )}
        >
          <Gauge className="h-3.5 w-3.5" />
          {playbackRate}x
        </button>
      </div>
    </div>
  );
}
