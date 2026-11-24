'use client'

import React, { createContext, useContext, useState, useEffect } from "react";

interface DrawerContextType {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  toggleDrawer: () => void;
  isTrendingOpen: boolean;
  openTrending: () => void;
  closeTrending: () => void;
  toggleTrending: () => void;
}

const DrawerContext = createContext<DrawerContextType>({
  isOpen: true,
  setIsOpen: () => {},
  toggleDrawer: () => {},
  isTrendingOpen: false,
  openTrending: () => {},
  closeTrending: () => {},
  toggleTrending: () => {},
});

export function DrawerProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(true);
  const [isTrendingOpen, setIsTrendingOpen] = useState(false);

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
      }}
    >
      {children}
    </DrawerContext.Provider>
  );
}

export function useDrawer() {
  return useContext(DrawerContext);
}
