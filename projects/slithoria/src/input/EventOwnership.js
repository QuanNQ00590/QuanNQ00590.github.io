// Routing ownership, not DOM propagation, keeps a UI gesture out of gameplay.
// Weak references preserve the original trusted event without retaining event history.
const uiEvents = new WeakSet(), gameEvents = new WeakSet();
export const ownUIEvent = (event) => { uiEvents.add(event); };
export const isUIEvent = (event) => uiEvents.has(event);
export const ownGameEvent = (event) => { gameEvents.add(event); };
export const isGameEvent = (event) => gameEvents.has(event);
