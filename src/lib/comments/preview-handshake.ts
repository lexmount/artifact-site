/** Keep slow loads alive; completed documents get a bounded acknowledgement window. */
export function startPreviewHandshake(send: () => void, expectedPath: string | null = null, onUnavailable?: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  let attempts = 0;
  let loaded = false;
  const host = typeof document === "undefined" ? null : document;
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    host?.removeEventListener("visibilitychange", visibilityChanged);
  };
  const ping = () => {
    if (stopped || host?.hidden) return;
    if (loaded && attempts >= 8) { stop(); onUnavailable?.(); return; }
    send();
    timer = setTimeout(ping, ++attempts < 8 || loaded ? 300 : 1000);
  };
  // A background frame may be suspended while its parent keeps running timers.
  // Pause the existing budget and give in-flight replies time on the final attempt.
  function visibilityChanged() {
    clearTimeout(timer);
    if (stopped || host?.hidden) return;
    if (loaded && attempts >= 8) timer = setTimeout(ping, 300);
    else ping();
  }
  host?.addEventListener("visibilitychange", visibilityChanged);
  ping();
  return {
    stop,
    markLoaded() { loaded = true; },
    accept(path: string | null) {
      // WindowProxy survives navigation: the old document may answer the new channel.
      if (stopped || (expectedPath !== null && path !== expectedPath)) return false;
      stop();
      return true;
    },
  };
}
