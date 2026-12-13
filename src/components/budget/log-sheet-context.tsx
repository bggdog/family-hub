"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Category } from "@/lib/budget/categories";

type LogSheetContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Opens the sheet, optionally jumping straight to a category. */
  openLog: (category?: Category) => void;
  /** Category the sheet should start on, set by a card's quick-add button. */
  presetCategory: Category | null;
};

const LogSheetContext = createContext<LogSheetContextValue | null>(null);

export function LogSheetProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [presetCategory, setPresetCategory] = useState<Category | null>(null);

  const openLog = useCallback((category?: Category) => {
    setPresetCategory(category ?? null);
    setOpen(true);
  }, []);

  const value = useMemo(
    () => ({ open, setOpen, openLog, presetCategory }),
    [open, openLog, presetCategory],
  );

  return (
    <LogSheetContext.Provider value={value}>{children}</LogSheetContext.Provider>
  );
}

export function useLogSheet() {
  const ctx = useContext(LogSheetContext);
  if (!ctx) {
    throw new Error("useLogSheet must be used within LogSheetProvider");
  }
  return ctx;
}
