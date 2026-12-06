import { useCallback, useEffect, useRef, useState } from 'react';
import { createStreamController, isNearBottom } from './resilient-stream';

export interface UseResilientStreamOptions {
  hiddenTabTitle?: string;
}

export function useResilientStream(options: UseResilientStreamOptions = {}) {
  const [text, setText] = useState('');
  const [phase, setPhase] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stickyBottom, setStickyBottom] = useState(true);

  const containerRef = useRef<HTMLElement | null>(null);
  const lastRequestRef = useRef<{ url: string; init: RequestInit } | null>(null);
  const controllerRef = useRef<ReturnType<typeof createStreamController> | null>(null);

  if (!controllerRef.current) {
    controllerRef.current = createStreamController({
      hiddenTabTitle: options.hiddenTabTitle,
      onFlush: (nextText: string) => {
        setText(nextText);
        if (stickyBottom && containerRef.current) {
          containerRef.current.scrollTop = containerRef.current.scrollHeight;
        }
      },
      onPhaseChange: setPhase,
      onError: (err: unknown) => {
        setIsStreaming(false);
        setError(err instanceof Error ? err.message : 'Stream interrupted');
      },
      onDone: () => {
        setIsStreaming(false);
      },
    });
  }

  const handleScroll = useCallback(() => {
    setStickyBottom(isNearBottom(containerRef.current));
  }, []);

  const start = useCallback(async (url: string, init: RequestInit = {}) => {
    lastRequestRef.current = { url, init };
    setError(null);
    setIsStreaming(true);
    return controllerRef.current!.start(url, init, { reset: true });
  }, []);

  const resume = useCallback(async () => {
    if (!lastRequestRef.current) return '';
    setError(null);
    setIsStreaming(true);
    return controllerRef.current!.start(lastRequestRef.current.url, lastRequestRef.current.init, { reset: false });
  }, []);

  const abort = useCallback(() => {
    controllerRef.current?.abort();
  }, []);

  useEffect(() => () => controllerRef.current?.abort(), []);

  return {
    text,
    phase,
    isStreaming,
    error,
    stickyBottom,
    containerRef,
    handleScroll,
    start,
    resume,
    abort,
  };
}
