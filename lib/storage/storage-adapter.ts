export interface StorageAdapter {
  write(relativePath: string, content: Uint8Array | string): Promise<string>;
  read(relativePath: string): Promise<Uint8Array>;
  exists(relativePath: string): Promise<boolean>;
}
