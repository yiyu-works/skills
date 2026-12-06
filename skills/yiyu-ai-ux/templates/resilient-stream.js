/**
 * Framework-agnostic resilient SSE stream controller & smart-scroll helpers.
 * Works directly in Vue, vanilla JS, or React wrappers.
 */

export function isNearBottom(el, thresholdPx = 80) {
  if (!el) return true;
  return el.scrollHeight - el.scrollTop - el.clientHeight < thresholdPx;
}

export function waitPhaseLabel(elapsedMs) {
  if (elapsedMs < 1500) return '';
  if (elapsedMs < 5000) return 'Understanding context...';
  if (elapsedMs < 12000) return 'Structuring output...';
  return 'Refining final details...';
}

export function createStreamController({
  onFlush,
  onPhaseChange = () => {},
  onError = () => {},
  onDone = () => {},
  flushIntervalMs = 30,
  hiddenTabTitle = 'Output Ready — LumaPic',
} = {}) {
  let buffer = '';
  let fullText = '';
  let timer = null;
  let phaseTimer = null;
  let abortController = null;
  let startedAt = 0;

  const flush = () => {
    if (!buffer) return;
    fullText += buffer;
    buffer = '';
    onFlush?.(fullText);
  };

  const stopTimers = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    if (phaseTimer) {
      clearInterval(phaseTimer);
      phaseTimer = null;
    }
  };

  async function start(url, fetchOptions = {}, { reset = true } = {}) {
    stopTimers();
    if (reset) fullText = '';
    buffer = '';
    startedAt = Date.now();
    abortController = new AbortController();

    timer = setInterval(flush, flushIntervalMs);
    phaseTimer = setInterval(() => {
      onPhaseChange(waitPhaseLabel(Date.now() - startedAt));
    }, 500);

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        signal: abortController.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`Stream request failed (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
      }

      flush();
      stopTimers();
      onPhaseChange('');

      if (typeof document !== 'undefined' && document.hidden && hiddenTabTitle) {
        document.title = hiddenTabTitle;
      }

      onDone(fullText);
      return fullText;
    } catch (err) {
      flush();
      stopTimers();
      onPhaseChange('');
      onError(err, fullText);
      return fullText;
    }
  }

  function abort() {
    abortController?.abort();
  }

  function getText() {
    return fullText;
  }

  return { start, abort, getText };
}
