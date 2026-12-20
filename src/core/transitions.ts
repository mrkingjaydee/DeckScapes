export function watchTransitions(onChange: (blocked: boolean) => void): () => void {
  let sleeping = false;
  const cleanups: (() => void)[] = [];

  function register(name: string, subscribe: () => { unregister(): void }) {
    try {
      const listener = subscribe();
      cleanups.push(() => listener.unregister());
    } catch (error) {
      console.warn(`[DeckScapes] ${name} unavailable`, error);
    }
  }

  onChange(false);

  register("Startup", () =>
    SteamClient.UI.RegisterForStartupFinished(() => {
      if (!sleeping) onChange(false);
    }),
  );

  register("Suspend", () =>
    SteamClient.System.RegisterForOnSuspendRequest(() => {
      sleeping = true;
      onChange(true);
    }),
  );

  register("Resume", () =>
    SteamClient.System.RegisterForOnResumeFromSuspend(() => {
      sleeping = false;
      onChange(false);
    }),
  );

  return () => {
    for (const cleanup of cleanups) {
      try {
        cleanup();
      } catch (error) {
        console.warn("[DeckScapes]", error);
      }
    }
  };
}
