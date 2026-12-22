"use client";

import { useCallback, useEffect, useState } from "react";
import { contentChangedEvent, getPublicDocuments } from "./api";
import type { DocumentSummary } from "./document-types";

export function useDocuments(initialDocuments: DocumentSummary[], initialError = "") {
  const [documents, setDocuments] = useState(initialDocuments);
  const [error, setError] = useState(initialError);
  const refresh = useCallback(() => {
    void getPublicDocuments().then((items) => { setDocuments(items); setError(""); })
      .catch(() => setError("内容服务暂时无法连接，请稍后重试。"));
  }, []);
  useEffect(() => {
    refresh();
    window.addEventListener(contentChangedEvent, refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener(contentChangedEvent, refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);
  return { documents, error, refresh };
}
