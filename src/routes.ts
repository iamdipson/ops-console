import { useSyncExternalStore } from 'react';
const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
};
const getRoute = () => location.hash === '#/dead-letters' ? '/dead-letters' : '/';
export const useHashRoute = () => useSyncExternalStore(subscribe, getRoute);
