import { LocalStorageAdapter } from "@/lib/storage/local-storage-adapter";
import type { StorageAdapter } from "@/lib/storage/storage-adapter";

let adapter: StorageAdapter | undefined;

export function storageAdapter(): StorageAdapter {
  adapter ??= new LocalStorageAdapter();
  return adapter;
}

export type { StorageAdapter } from "@/lib/storage/storage-adapter";
