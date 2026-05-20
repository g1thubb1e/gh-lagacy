import { useState, useEffect, useRef, useCallback } from 'react';
import { WIPE_IN_DURATION, WIPE_OUT_DURATION, LOADING_MIN_DURATION, RETURN_PREP_DELAY } from '../constants/ui';
import type { OverlayUiState } from '../types/scene';

interface UseExplorerOverlayStateProps {
  searchComplete: boolean;
  onReveal: () => void;
  isReturning?: boolean;
  onReturnComplete?: () => void;
  externalSearchQuery?: string;
  isSearching: boolean;
  initialHidden?: boolean;
}

export function useExplorerOverlayState({
  searchComplete,
  onReveal,
  isReturning,
  onReturnComplete,
  externalSearchQuery,
  isSearching,
  initialHidden = false,
}: UseExplorerOverlayStateProps) {
  const [uiState, setUiState] = useState<OverlayUiState>(initialHidden ? 'hidden' : 'search');
  const [loadingName, setLoadingName] = useState('');
  const returnSequenceRef = useRef(false);

  // When parent finishes fetching data and we have been loading
  useEffect(() => {
    if (uiState === 'loading' && searchComplete) {
      // Simulate at least `loadingDuration` of loading animation
      const timer = setTimeout(() => {
        setUiState('wiping-in');

        // Wait for wipe to cover the screen, then wipe out to reveal
        setTimeout(() => {
          onReveal();
          setUiState('wiping-out');

          setTimeout(() => {
            setUiState('hidden');
          }, WIPE_OUT_DURATION); // Wait for fade out
        }, WIPE_IN_DURATION); // Wipe in duration
      }, LOADING_MIN_DURATION);

      return () => clearTimeout(timer);
    }
  }, [uiState, searchComplete, onReveal]);

  // Handle external search triggers (e.g. from TopHUD or URL)
  useEffect(() => {
    const getFallbackName = () => {
      if (externalSearchQuery && externalSearchQuery !== '...') return externalSearchQuery;
      const match = window.location.pathname.match(/\/explorer\/([^/]+\/[^/]+)/);
      if (match && match[1]) {
        return decodeURIComponent(match[1]);
      }
      return '탐색 중';
    };

    const name = getFallbackName();

    if (isSearching && uiState === 'search') {
      setLoadingName(name);
      setUiState('loading');
    } else if (isSearching && uiState === 'hidden') {
      setLoadingName(name);
      setUiState('wiping-in'); // First cover the screen

      // After wipe in, we switch to loading state so the spinner shows
      const timer = setTimeout(() => {
        setUiState('loading');
      }, WIPE_IN_DURATION);
      return () => clearTimeout(timer);
    } else if (!isSearching && externalSearchQuery && uiState === 'search') {
      // If we navigate to a repository that is already cached/loaded, immediately trigger reveal wipe
      const timer = setTimeout(() => {
        setLoadingName(name);
        setUiState('wiping-in');

        setTimeout(() => {
          onReveal();
          setUiState('wiping-out');

          setTimeout(() => {
            setUiState('hidden');
          }, WIPE_OUT_DURATION);
        }, WIPE_IN_DURATION);
      }, 0);

      return () => clearTimeout(timer);
    } else if (!isSearching && !externalSearchQuery && (uiState === 'hidden' || uiState === 'loading')) {
      // Force reset to search state if we navigate back to /explorer via browser history or search fails
      setUiState('search');
    }
  }, [isSearching, uiState, externalSearchQuery, onReveal]);

  // Handle returning to search screen via circle wipe
  useEffect(() => {
    if (isReturning && !returnSequenceRef.current) {
      returnSequenceRef.current = true;
      setUiState('preparing-return'); // Mount the DOM elements first

      setTimeout(() => {
        setUiState('wiping-in'); // Cover screen

        setTimeout(() => {
          if (onReturnComplete) onReturnComplete();
          setUiState('wiping-out'); // Clear screen to reveal search UI

          setTimeout(() => {
            setUiState('search');
            returnSequenceRef.current = false;
          }, WIPE_OUT_DURATION);
        }, WIPE_IN_DURATION);
      }, RETURN_PREP_DELAY); // Small delay to let browser process the mount before animating
    }
  }, [isReturning, onReturnComplete]);

  const triggerSearch = useCallback((queryName: string) => {
    setLoadingName(queryName);
    setUiState('loading');
  }, []);

  return {
    uiState,
    loadingName,
    triggerSearch,
  };
}
