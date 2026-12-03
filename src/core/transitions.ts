export function watchTransitions(
  onChange: (blocked: boolean) => void
): () => void {
  let sleeping = false;
  let timer: ReturnType<typeof setTimeout>;
  const cleanups: (() => void)[] = [];

  function resumeAfter(delay: number) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!sleeping) onChange(false);
    }, delay);
  }

  function register(
    name: string,
    subscribe: () => { unregister(): void }
  ) {
    try {
      const listener = subscribe();
      cleanups.push(() => listener.unregister());
    } catch (error) {
      console.warn(
        `[DeckScapes] ${name} unavailable`,
        error
      );
    }
  }

  onChange(true);
  resumeAfter(15000);

  register("Startup", () =>
    SteamClient.UI.RegisterForStartupFinished(() => {
      if (!sleeping) resumeAfter(1500);
    })
  );

  register("Suspend", () =>
    SteamClient.System.RegisterForOnSuspendRequest(() => {
      sleeping = true;
      clearTimeout(timer);
      onChange(true);
    })
  );

  register("Resume", () =>
    SteamClient.System.RegisterForOnResumeFromSuspend(() => {
      sleeping = false;
      onChange(true);
      resumeAfter(5000);
    })
  );

  return () => {
    clearTimeout(timer);
    for (const cleanup of cleanups) {
      try {
        cleanup();
      } catch (error) {
        console.warn("[DeckScapes]", error);
      }
    }
  };
}
