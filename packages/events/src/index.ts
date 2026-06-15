export type EventHandler<T = unknown> = (event: T) => void | Promise<void>;

type HandlerMap = Map<string, Set<EventHandler>>;

const handlers: HandlerMap = new Map();

export function on<T>(eventName: string, handler: EventHandler<T>): () => void {
  if (!handlers.has(eventName)) {
    handlers.set(eventName, new Set());
  }
  handlers.get(eventName)!.add(handler as EventHandler);
  return () => {
    handlers.get(eventName)?.delete(handler as EventHandler);
  };
}

export function off<T>(eventName: string, handler: EventHandler<T>): void {
  handlers.get(eventName)?.delete(handler as EventHandler);
}

export async function emit<T>(eventName: string, event: T): Promise<void> {
  const hs = handlers.get(eventName);
  if (!hs) return;
  for (const h of hs) {
    await Promise.resolve(h(event));
  }
}

export function clear(): void {
  handlers.clear();
}
