/** Simple pub/sub for React bridge. */
export function createUIEventBus() {
  const listeners = {};
  return {
    on(event, fn) {
      listeners[event] = fn;
    },
    emit(event, payload) {
      if (listeners[event]) listeners[event](payload);
    },
    off(event) {
      delete listeners[event];
    }
  };
}
