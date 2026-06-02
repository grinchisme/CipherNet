import React, { useEffect, useRef, useState } from 'react';
import { Send, Smile, Mic, Video } from 'lucide-react';
import { cn } from '../ui/utils';

interface MessageInputProps {
  onSend: (message: string) => void;
  onRecordVoice?: (audioBlob: Blob, duration: number) => Promise<void> | void;
  onTyping?: () => void;
  placeholder?: string;
  disabled?: boolean;
}

export function MessageInput({
  onSend,
  onRecordVoice,
  onTyping,
  placeholder = 'Type a message...',
  disabled,
}: MessageInputProps) {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'voice' | 'video'>('voice');
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [recordingError, setRecordingError] = useState('');
  const [dragX, setDragX] = useState(0);
  const recordingTimeoutRef = useRef<number | null>(null);
  const recordingIntervalRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderMimeTypeRef = useRef('');
  const startXRef = useRef(0);
  const isCancellingRef = useRef(false);
  const recordingBarRef = useRef<HTMLDivElement | null>(null);
  const didRecordRef = useRef(false);

  const handleSend = () => {
    if (text.trim() && !disabled) {
      onSend(text.trim());
      setText('');
    }
  };

  const clearRecordingTimeout = () => {
    if (recordingTimeoutRef.current) {
      window.clearTimeout(recordingTimeoutRef.current);
      recordingTimeoutRef.current = null;
    }
  };

  const clearRecordingInterval = () => {
    if (recordingIntervalRef.current) {
      window.clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
  };

  const stopStream = () => {
    if (!streamRef.current) {
      return;
    }

    streamRef.current.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const resetRecordingState = () => {
    setIsRecording(false);
    setRecordTime(0);
    setDragX(0);
    recordingStartedAtRef.current = null;
    clearRecordingInterval();
  };

  useEffect(() => {
    return () => {
      clearRecordingTimeout();
      clearRecordingInterval();

      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        mediaRecorderRef.current.stop();
      }

      mediaRecorderRef.current = null;

      stopStream();
    };
  }, []);

  const startRecording = async () => {
    if (
      disabled ||
      text.trim() ||
      mode !== 'voice' ||
      isRecording ||
      mediaRecorderRef.current
    ) {
      return;
    }

    didRecordRef.current = false;
    clearRecordingTimeout();
    setRecordingError('');
    recordingTimeoutRef.current = window.setTimeout(() => {
      didRecordRef.current = true;
      void (async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
          const track = stream.getAudioTracks()[0];

          if (!track || track.muted) {
            throw new Error('Microphone not working');
          }

          let mimeType = '';

          if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
            mimeType = 'audio/webm;codecs=opus';
          } else if (MediaRecorder.isTypeSupported('audio/webm')) {
            mimeType = 'audio/webm';
          } else {
            mimeType = '';
          }

          const mediaRecorder = mimeType
            ? new MediaRecorder(stream, { mimeType })
            : new MediaRecorder(stream);

          streamRef.current = stream;
          mediaRecorderRef.current = mediaRecorder;
          recorderMimeTypeRef.current = mimeType || mediaRecorder.mimeType;
          chunksRef.current = [];
          isCancellingRef.current = false;
          setDragX(0);
          recordingStartedAtRef.current = Date.now();
          setRecordTime(0);
          setIsRecording(true);

          mediaRecorder.ondataavailable = (event) => {
            console.log('chunk size:', event.data.size);

            if (event.data.size > 0) {
              chunksRef.current.push(event.data);
            }
          };

          await new Promise((resolve) => setTimeout(resolve, 100));
          mediaRecorder.start(100);
          clearRecordingInterval();
          recordingIntervalRef.current = window.setInterval(() => {
            if (!recordingStartedAtRef.current) {
              return;
            }

            setRecordTime(
              Math.max(
                1,
                Math.floor((Date.now() - recordingStartedAtRef.current) / 1000),
              ),
            );
          }, 250);
        } catch (error) {
          console.error('CipherNet recording start error', error);
          setRecordingError('Microphone access denied');
          mediaRecorderRef.current = null;
          recordingStartedAtRef.current = null;
          clearRecordingInterval();
          setIsRecording(false);
          stopStream();
        }
      })();
    }, 180);
  };

  const stopRecording = () => {
    clearRecordingTimeout();

    if (isRecording) {
      const mediaRecorder = mediaRecorderRef.current;
      const duration =
        recordingStartedAtRef.current
          ? Math.max(
              1,
              Math.round((Date.now() - recordingStartedAtRef.current) / 1000),
            )
          : Math.max(1, recordTime);

      if (!mediaRecorder) {
        resetRecordingState();
        stopStream();
        return;
      }

      mediaRecorder.onstop = () => {
        console.log(
          'TOTAL SIZE',
          chunksRef.current.reduce(
            (accumulator, chunk) => accumulator + chunk.size,
            0,
          ),
        );

        const mimeType =
          chunksRef.current[0]?.type ||
          recorderMimeTypeRef.current ||
          mediaRecorder.mimeType ||
          'audio/webm';
        const audioBlob = new Blob(chunksRef.current, { type: mimeType });

        chunksRef.current = [];
        mediaRecorderRef.current = null;
        recorderMimeTypeRef.current = '';
        stopStream();

        if (isCancellingRef.current) {
          isCancellingRef.current = false;
          return;
        }

        void onRecordVoice?.(audioBlob, duration);
      };

      if (mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
      }

      resetRecordingState();
      return;
    }

    mediaRecorderRef.current = null;
    recorderMimeTypeRef.current = '';
    resetRecordingState();
    stopStream();
  };

  const cancelRecording = () => {
    if (!isRecording) {
      setDragX(0);
      return;
    }

    isCancellingRef.current = true;
    chunksRef.current = [];
    setDragX(0);
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop();
    } else {
      mediaRecorderRef.current = null;
      recorderMimeTypeRef.current = '';
      stopStream();
    }

    resetRecordingState();
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLButtonElement>) => {
    if (!isRecording) {
      return;
    }

    const currentX = e.touches[0].clientX;
    const diff = currentX - startXRef.current;

    if (diff < 0) {
      setDragX(diff);
    }

    const threshold = recordingBarRef.current
      ? -(recordingBarRef.current.clientWidth / 2)
      : -150;

    if (diff < threshold) {
      cancelRecording();
    }
  };

  const handleModeButtonClick = () => {
    if (disabled) {
      return;
    }

    if (text.trim()) {
      handleSend();
      return;
    }

    if (didRecordRef.current) {
      didRecordRef.current = false;
      return;
    }

    setMode((prev) => (prev === 'voice' ? 'video' : 'voice'));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatRecordTime = (value: number) => {
    const minutes = Math.floor(value / 60);
    const seconds = value % 60;

    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const actionIcon = text.trim() ? Send : mode === 'voice' ? Mic : Video;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[rgba(251,191,36,0.1)] bg-[#0f0f0f]/85 px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)] backdrop-blur-xl md:static md:border-t md:bg-[#0f0f0f] md:p-4 md:backdrop-blur-none">
      <div className="mx-auto flex max-w-4xl items-center gap-3 rounded-full border border-[rgba(251,191,36,0.15)] bg-[#141414]/90 px-3 py-2 shadow-lg shadow-black/20">
        <button
          type="button"
          className={cn(
            'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full transition-colors',
            'text-[#737373] hover:bg-[rgba(251,191,36,0.08)] hover:text-[#fbbf24]',
          )}
        >
          <Smile className="w-5 h-5" />
        </button>

        <div className="flex-1 min-w-0">
          {isRecording ? (
            <div
              ref={recordingBarRef}
              className="flex items-center gap-3 rounded-full bg-zinc-900 px-4 py-2 min-h-[40px] transition-transform"
              style={{
                transform: `translateX(${dragX}px)`,
              }}
            >
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium text-[#e5e5e5]">
                {formatRecordTime(recordTime)}
              </span>
              <span className="text-xs text-zinc-400">{'<- swipe to cancel'}</span>
            </div>
          ) : (
            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);

                if (e.target.value.trim()) {
                  onTyping?.();
                }
              }}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={disabled}
              rows={1}
              className={cn(
                'w-full resize-none bg-transparent px-1 py-2 text-[#e5e5e5] placeholder:text-[#737373] focus:outline-none',
                'max-h-32 overflow-y-auto',
                disabled && 'cursor-not-allowed opacity-50',
              )}
              style={{ minHeight: '40px' }}
            />
          )}
        </div>

        <button
          type="button"
          onClick={handleModeButtonClick}
          onMouseDown={() => {
            void startRecording();
          }}
          onMouseUp={stopRecording}
          onMouseLeave={stopRecording}
          onTouchStart={(e) => {
            startXRef.current = e.touches[0].clientX;
            void startRecording();
          }}
          onTouchMove={handleTouchMove}
          onTouchEnd={() => {
            setDragX(0);
            stopRecording();
          }}
          onTouchCancel={() => {
            setDragX(0);
            stopRecording();
          }}
          disabled={disabled || isRecording}
          className={cn(
            'flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full transition-all',
            text.trim()
              ? 'bg-[#fbbf24] text-[#0a0a0a] shadow-lg shadow-[rgba(251,191,36,0.3)] hover:bg-[#f59e0b]'
              : 'bg-[rgba(251,191,36,0.1)] text-[#fbbf24] hover:bg-[rgba(251,191,36,0.16)]',
            isRecording &&
              'scale-105 bg-[rgba(239,68,68,0.18)] text-[#ef4444] shadow-lg shadow-[rgba(239,68,68,0.2)]',
            disabled && 'cursor-not-allowed opacity-50',
          )}
          aria-label={
            text.trim()
              ? 'Send message'
              : mode === 'voice'
                ? 'Voice mode'
                : 'Video mode'
          }
        >
          {React.createElement(actionIcon, { className: 'w-5 h-5' })}
        </button>
      </div>

      {recordingError && !isRecording && (
        <div className="pointer-events-none mt-2 flex justify-center">
          <div className="rounded-full border border-[rgba(239,68,68,0.2)] bg-[rgba(239,68,68,0.08)] px-3 py-1 text-xs font-medium text-[#fca5a5]">
            {recordingError}
          </div>
        </div>
      )}
    </div>
  );
}
