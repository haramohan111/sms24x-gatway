import { useSyncExternalStore } from 'react';
import { getState, subscribe } from './engine';
export const useEngine = () => useSyncExternalStore(subscribe, getState, getState);
