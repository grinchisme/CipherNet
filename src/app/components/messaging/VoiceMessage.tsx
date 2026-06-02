import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "../ui/utils";

interface VoiceMessageProps {
  id: string;
  audioUrl: string;
  isOwn: boolean;
  isActive: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration?: number;
  playbackRate: number;
  onToggle: () => void;
  onSeek: (time: number) => void;
  onToggleSpeed: () => void;
}

const waveformCache = new Map<string, number[]>();

async function generateWaveform(url: string): Promise<number[]> {
  const AudioContextCtor =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioContextCtor) {
    return [];
  }

  const audioContext = new AudioContextCtor();

  try {
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    const rawData = audioBuffer.getChannelData(0);
    const samples = 40;
    const blockSize = Math.max(1, Math.floor(rawData.length / samples));
    const waveform: number[] = [];

    for (let i = 0; i < samples; i += 1) {
      let sum = 0;

      for (let j = 0; j < blockSize; j += 1) {
        const index = i * blockSize + j;

        if (index >= rawData.length) {
          break;
        }

        sum += Math.abs(rawData[index]);
      }

      waveform.push(sum / blockSize);
    }

    return waveform;
  } finally {
    void audioContext.close();
  }
}

function formatDuration(value: number) {
  const safeValue = Number.isFinite(value) && value > 0 ? value : 0;
  const minutes = Math.floor(safeValue / 60);
  const seconds = Math.floor(safeValue % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function VoiceMessage({
  id,
  audioUrl,
  isOwn,
  isActive,
  isPlaying,
  currentTime,
  duration,
  playbackRate,
  onToggle,
  onSeek,
  onToggleSpeed,
}: VoiceMessageProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [localDuration, setLocalDuration] = useState(duration ?? 0);
  const [progress, setProgress] = useState(0);
  const [waveform, setWaveform] = useState<number[]>([]);

  useEffect(() => {
    if (duration) {
      setLocalDuration(duration);
    }
  }, [duration]);

  const resolvedDuration = localDuration || duration || 0;

  useEffect(() => {
    if (!isActive || !resolvedDuration) {
      setProgress(0);
      return;
    }

    setProgress(Math.min(currentTime / resolvedDuration, 1));
  }, [currentTime, isActive, resolvedDuration]);

  useEffect(() => {
    if (isActive || currentTime !== 0) {
      return;
    }

    setProgress(0);
  }, [currentTime, isActive]);

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    const update = () => {
      if (!audio.duration) {
        return;
      }

      setProgress(audio.currentTime / audio.duration);
    };

    audio.addEventListener("timeupdate", update);

    return () => {
      audio.removeEventListener("timeupdate", update);
    };
  }, [isActive, audioUrl]);

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio || !isActive || !audio.duration) {
      return;
    }

    audio.currentTime = currentTime;
  }, [currentTime, isActive]);

  useEffect(() => {
    let isCancelled = false;

    if (!audioUrl) {
      return;
    }

    const cachedWaveform = waveformCache.get(audioUrl);

    if (cachedWaveform) {
      setWaveform(cachedWaveform);
      return;
    }

    generateWaveform(audioUrl)
      .then((nextWaveform) => {
        if (isCancelled) {
          return;
        }

        waveformCache.set(audioUrl, nextWaveform);
        setWaveform(nextWaveform);
      })
      .catch(() => {
        if (!isCancelled) {
          setWaveform([]);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [audioUrl]);

  const progressIndex = Math.floor(progress * waveform.length);
  const waveformBars = useMemo(
    () =>
      waveform.length > 0
        ? waveform
        : [
            0.28, 0.45, 0.36, 0.54, 0.3, 0.49, 0.4, 0.58, 0.34, 0.46, 0.29,
            0.52, 0.39, 0.43,
          ],
    [waveform],
  );

  const handleSeek = (value: number) => {
    if (!audioRef.current) {
      return;
    }

    audioRef.current.currentTime = value * audioRef.current.duration;
    setProgress(value);
    onSeek(value * audioRef.current.duration);
  };

  // Waveform bar colors based on ownership and playback state
  const barActiveColor = isOwn ? "#ffffff" : "#fbbf24";
  const barInactiveColor = isOwn
    ? "rgba(255,255,255,0.35)"
    : "rgba(251,191,36,0.3)";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-3 px-3 py-2 max-w-[75%] min-w-[200px]",
        // Bubble shape with tail
        isOwn
          ? "rounded-2xl rounded-br-sm bg-[rgba(251,191,36,0.18)]"
          : "rounded-2xl rounded-bl-sm bg-[rgba(255,255,255,0.06)]",
      )}
    >
      <audio
        ref={audioRef}
        src={audioUrl}
        controls
        preload="metadata"
        className="hidden"
        onLoadedMetadata={() => {
          const audio = audioRef.current;

          if (!audio) {
            return;
          }

          const nextDuration = audio.duration;

          if (!nextDuration || !Number.isFinite(nextDuration)) {
            audio.currentTime = 1e101;

            audio.ontimeupdate = () => {
              audio.ontimeupdate = null;
              audio.currentTime = 0;
              setLocalDuration(audio.duration);
            };

            return;
          }

          setLocalDuration(nextDuration);
        }}
      />

      {/* Play / Pause button */}
      <button
        type="button"
        onClick={onToggle}
        className="w-9 h-9 flex items-center justify-center rounded-full bg-white/20 flex-shrink-0 transition-opacity hover:opacity-80"
      >
        {isActive && isPlaying ? (
          <Pause className="h-4 w-4 text-white" />
        ) : (
          <Play className="h-4 w-4 text-white ml-0.5" />
        )}
      </button>

      {/* Waveform + meta */}
      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        {/* Waveform */}
        <div className="relative h-6 flex items-center">
          <div className="pointer-events-none absolute inset-0 flex items-end gap-[2px]">
            {waveformBars.map((value, index) => (
              <span
                key={`${id}-${index}`}
                className="w-[2px] rounded-full transition-colors flex-shrink-0"
                style={{
                  height: `${Math.max(4, value * 22)}px`,
                  background:
                    isActive && index <= progressIndex
                      ? barActiveColor
                      : barInactiveColor,
                }}
              />
            ))}
          </div>

          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={progress}
            onChange={(event) => handleSeek(Number(event.target.value))}
            className="relative z-10 h-6 w-full cursor-pointer appearance-none bg-transparent opacity-0"
          />
        </div>

        {/* Duration + speed row */}
        <div className="flex items-center justify-between">
          <span className="text-xs opacity-80 text-white">
            {formatDuration(
              isActive ? progress * resolvedDuration : resolvedDuration,
            )}
          </span>
          <button
            type="button"
            onClick={onToggleSpeed}
            className="text-xs font-medium opacity-80 text-white hover:opacity-100 transition-opacity"
          >
            {playbackRate}x
          </button>
        </div>
      </div>
    </div>
  );
}
