"use client";

import { useEffect } from "react";

export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // El registro puede fallar en contextos sin HTTPS fuera de localhost.
    });
  }, []);

  return null;
}
