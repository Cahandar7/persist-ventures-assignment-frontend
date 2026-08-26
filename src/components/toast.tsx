"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { Icon } from "@/components/icon";
import { usePreferences } from "@/components/preferences";

type ToastKind = "success" | "error" | "info";
type ToastItem = { id: number; message: string; kind: ToastKind };

const ToastContext = createContext<{ showToast: (message: string, kind?: ToastKind) => void } | null>(null);
let nextToastId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const { t } = usePreferences();

  function showToast(message: string, kind: ToastKind = "info") {
    const id = nextToastId++;
    setItems((current) => [...current, { id, message, kind }]);
    window.setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 4500);
  }

  return <ToastContext.Provider value={{ showToast }}>
    {children}
    <div className="toast-stack" aria-live="polite">
      {items.map((item) => <div className={`toast ${item.kind}`} key={item.id} role={item.kind === "error" ? "alert" : "status"}>
        <span className="toast-icon"><Icon name={item.kind === "success" ? "check" : item.kind === "error" ? "error" : "file"} size={18} /></span>
        <div className="toast-copy"><strong>{item.kind === "success" ? t("success") : item.kind === "error" ? t("error") : t("notice")}</strong><p>{item.message}</p></div>
        <button className="toast-close" type="button" onClick={() => setItems((current) => current.filter((toast) => toast.id !== item.id))} aria-label="Dismiss notification"><Icon name="close" size={16} /></button>
        <span className="toast-timer" />
      </div>)}
    </div>
  </ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
