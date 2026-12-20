"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

export interface DemoAutoPlayContextValue {
  isOpen: boolean;
  isPlaying: boolean;
  sessionNonce: number;
  startAutoPlay: () => void;
  stopAutoPlay: () => void;
  setIsPlaying: (playing: boolean) => void;
}

const DemoAutoPlayContext = createContext<DemoAutoPlayContextValue | null>(null);

export function DemoAutoPlayProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sessionNonce, setSessionNonce] = useState(0);

  const startAutoPlay = useCallback(() => {
    setIsOpen(true);
    setIsPlaying(true);
    setSessionNonce((prev) => prev + 1);
  }, []);

  const stopAutoPlay = useCallback(() => {
    setIsOpen(false);
    setIsPlaying(false);
  }, []);

  const value = useMemo<DemoAutoPlayContextValue>(
    () => ({
      isOpen,
      isPlaying,
      sessionNonce,
      startAutoPlay,
      stopAutoPlay,
      setIsPlaying,
    }),
    [isOpen, isPlaying, sessionNonce, startAutoPlay, stopAutoPlay]
  );

  return (
    <DemoAutoPlayContext.Provider value={value}>
      {children}
    </DemoAutoPlayContext.Provider>
  );
}

export function useDemoAutoPlay(): DemoAutoPlayContextValue {
  const ctx = useContext(DemoAutoPlayContext);
  if (!ctx) {
    throw new Error("useDemoAutoPlay must be used within DemoAutoPlayProvider.");
  }
  return ctx;
}

export function useOptionalDemoAutoPlay(): DemoAutoPlayContextValue | null {
  return useContext(DemoAutoPlayContext);
}
