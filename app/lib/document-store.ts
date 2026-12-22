"use client";

import type { UploadedDocument } from "./document-types";

const DATABASE = "product-notes-documents";
const CHANGE_EVENT = "product-notes-documents-changed";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore("documents", { keyPath: "slug" });
      db.createObjectStore("files");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("无法打开浏览器本地数据库，请检查浏览器的站点存储设置。"));
    request.onblocked = () => reject(new Error("本地数据库被其他页面占用，请关闭其他页面后重试。"));
  });
}

async function readValue<T>(storeName: string, key?: IDBValidKey): Promise<T> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readonly");
    const store = transaction.objectStore(storeName);
    const request = key === undefined ? store.getAll() : store.get(key);
    request.onsuccess = () => resolve(request.result as T);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => db.close();
    transaction.onabort = () => { db.close(); reject(transaction.error); };
  });
}

export function listDocuments() {
  return readValue<UploadedDocument[]>("documents").then((items) =>
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
}

export function getDocument(slug: string) {
  return readValue<UploadedDocument | undefined>("documents", slug);
}

export function getDocumentFile(slug: string) {
  return readValue<Blob | undefined>("files", slug);
}

async function writeDocument(document: UploadedDocument | undefined, slug: string, file?: Blob, remove = false) {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(["documents", "files"], "readwrite");
    const documents = transaction.objectStore("documents");
    const files = transaction.objectStore("files");
    if (remove) {
      documents.delete(slug);
      files.delete(slug);
    } else if (document) {
      documents.put(document);
      if (file) files.put(file, slug);
    }
    transaction.oncomplete = () => { db.close(); resolve(); };
    transaction.onerror = () => { db.close(); reject(transaction.error ?? new Error("保存失败")); };
    transaction.onabort = () => { db.close(); reject(transaction.error ?? new Error("保存失败")); };
  });
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function saveDocument(document: UploadedDocument, file?: Blob) {
  return writeDocument(document, document.slug, file);
}

export function deleteDocument(slug: string) {
  return writeDocument(undefined, slug, undefined, true);
}

export const documentChangeEvent = CHANGE_EVENT;
