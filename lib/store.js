import { useSyncExternalStore } from 'react';
export function createStore(state) {
  const subs = new Set();
  return { get: () => state, set(patch) { state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }; subs.forEach(f => f(state)); }, sub(f) { subs.add(f); return () => subs.delete(f); } };
}
export const useStore = (store, pick = s => s) => useSyncExternalStore(store.sub, () => pick(store.get()), () => pick(store.get()));

export const cart = createStore({ items: [], open: false });
export const cartKey = (bike, finish) => `${bike}|${finish}`;
export const addToCart = (bike, finish) => cart.set(s => (s.items.some(i => i.key === cartKey(bike, finish)) ? {} : { items: [...s.items, { key: cartKey(bike, finish), bike, finish }] }));
export const removeFromCart = key => cart.set(s => ({ items: s.items.filter(i => i.key !== key) }));

export const ui = createStore({ ready: false, slats: 0 }); // ready: the preloader has gone
