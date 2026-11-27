let latencyEnabled = true;

/** Tests switch simulated latency off so contract checks run instantly. */
export function setMockLatency(enabled: boolean) {
  latencyEnabled = enabled;
}

/** Simulated network latency for the in-memory services. */
export function mockDelay(min = 200, max = 600): Promise<void> {
  if (!latencyEnabled) return Promise.resolve();
  return new Promise((resolve) =>
    setTimeout(resolve, min + Math.floor(Math.random() * (max - min + 1))),
  );
}
