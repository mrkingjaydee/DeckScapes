// Startup and the Quick Access panel share one read per setting.
// A new edit or a dismount invalidates an older read still in flight.
export function createSetting<T>(
  initial: T,
  read: () => Promise<T>,
  write: (value: T) => Promise<boolean>,
) {
  let value = initial;
  let revision = 0;
  let loading: Promise<void> | undefined;
  let saves: Promise<unknown> = Promise.resolve();

  function load(onLoad: () => void) {
    if (loading) return loading;
    const requested = revision;
    loading = read()
      .then((stored) => {
        if (requested !== revision) return;
        value = stored;
        onLoad();
      })
      .catch((error) => {
        if (requested !== revision) return;
        loading = undefined;
        console.warn("[DeckScapes] Could not load setting", error);
      });
    return loading;
  }

  function commit(next: T) {
    revision++;
    value = next;
    loading = Promise.resolve();
    // Preserve slider edit order even if one save fails.
    saves = saves.then(() => write(next)).catch(console.error);
  }

  function reset() {
    revision++;
    loading = undefined;
    value = initial;
  }

  return {
    get value() {
      return value;
    },
    load,
    commit,
    reset,
  };
}
