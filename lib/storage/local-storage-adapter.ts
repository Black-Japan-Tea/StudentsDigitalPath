import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StorageAdapter } from "@/lib/storage/storage-adapter";

export class LocalStorageAdapter implements StorageAdapter {
  private readonly root: string;

  public constructor(
    root = process.env.STORAGE_PATH ?? path.join(process.cwd(), "storage"),
  ) {
    this.root = path.resolve(root);
  }

  public async write(
    relativePath: string,
    content: Uint8Array | string,
  ): Promise<string> {
    const absolutePath = this.resolvePath(relativePath);
    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, content);
    return this.toStoragePath(relativePath);
  }

  public async read(relativePath: string): Promise<Uint8Array> {
    return readFile(this.resolvePath(relativePath));
  }

  public async exists(relativePath: string): Promise<boolean> {
    try {
      await stat(this.resolvePath(relativePath));
      return true;
    } catch (error: unknown) {
      if (isMissingFileError(error)) {
        return false;
      }
      throw error;
    }
  }

  private resolvePath(relativePath: string): string {
    const normalized = relativePath
      .replace(/^[/\\]+/, "")
      .replace(/^storage[/\\]/, "");
    const absolutePath = path.resolve(this.root, normalized);
    if (
      absolutePath !== this.root &&
      !absolutePath.startsWith(`${this.root}${path.sep}`)
    ) {
      throw new Error("Путь выходит за пределы локального хранилища");
    }
    return absolutePath;
  }

  private toStoragePath(relativePath: string): string {
    const normalized = relativePath
      .replace(/^[/\\]+/, "")
      .replace(/^storage[/\\]/, "");
    return `/storage/${normalized.replaceAll("\\", "/")}`;
  }
}

function isMissingFileError(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
