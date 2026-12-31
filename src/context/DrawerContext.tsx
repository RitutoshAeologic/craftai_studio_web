'use client'

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";

interface DrawerContextType {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  toggleDrawer: () => void;
  isTrendingOpen: boolean;
  openTrending: () => void;
  closeTrending: () => void;
  toggleTrending: () => void;
  isGlobalProcessing: boolean;
  setGlobalProcessing: (busy: boolean) => void;
}

const DrawerContext = createContext<DrawerContextType>({
  isOpen: true,
  setIsOpen: () => {},
  toggleDrawer: () => {},
  isTrendingOpen: false,
  openTrending: () => {},
  closeTrending: () => {},
  toggleTrending: () => {},
  isGlobalProcessing: false,
  setGlobalProcessing: () => {},
});

export function DrawerProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(true);
  const [isTrendingOpen, setIsTrendingOpen] = useState(false);
  const [isGlobalProcessing, setIsGlobalProcessing] = useState(false);

  const setGlobalProcessing = useCallback((busy: boolean) => {
    setIsGlobalProcessing(busy);
  }, []);

  // Warn before closing/reloading browser tab while an operation is processing
  useEffect(() => {
    if (!isGlobalProcessing) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isGlobalProcessing]);

  // Auto-close Trending drawer on any route navigation
  useEffect(() => {
    setIsTrendingOpen(false);
  }, [pathname]);

  const openTrending = () => setIsTrendingOpen(true);
  const closeTrending = () => setIsTrendingOpen(false);
  const toggleTrending = () => setIsTrendingOpen((prev) => !prev);

  // Restore drawer state preference from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("craftai_drawer_open");
      queueMicrotask(() => {
        if (saved !== null) {
          setIsOpen(saved === "true");
        } else if (window.innerWidth < 1024) {
          setIsOpen(false);
        }
      });
    } catch {
      // Ignore
    }
  }, []);

  const handleToggle = () => {
    setIsOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("craftai_drawer_open", String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  return (
    <DrawerContext.Provider
      value={{
        isOpen,
        setIsOpen,
        toggleDrawer: handleToggle,
        isTrendingOpen,
        openTrending,
        closeTrending,
        toggleTrending,
        isGlobalProcessing,
        setGlobalProcessing,
      }}
    >
      {children}
    </DrawerContext.Provider>
  );
}

export function useDrawer() {
  return useContext(DrawerContext);
}
