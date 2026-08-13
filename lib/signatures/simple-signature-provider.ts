import { createHash, timingSafeEqual } from "node:crypto";
import type {
  DocumentSignatureProvider,
  SignatureInfo,
} from "@/lib/signatures/document-signature-provider";

export class SimpleSignatureProvider implements DocumentSignatureProvider {
  private readonly secret: string;

  public constructor(secret = process.env.SIGNATURE_SECRET) {
    if (!secret) {
      throw new Error("SIGNATURE_SECRET не настроен");
    }
    this.secret = secret;
  }

  public async sign(
    documentId: string,
    userId: string,
    signedAt = new Date(),
  ): Promise<SignatureInfo> {
    return {
      documentId,
      userId,
      signedAt,
      hash: this.calculateHash(documentId, userId, signedAt),
      kind: "SIMPLE_ELECTRONIC_SIGNATURE",
    };
  }

  public async verify(signature: SignatureInfo): Promise<boolean> {
    const expected = Buffer.from(
      this.calculateHash(
        signature.documentId,
        signature.userId,
        signature.signedAt,
      ),
      "hex",
    );
    const actual = Buffer.from(signature.hash, "hex");
    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  }

  public async getSignatureInfo(
    signature: SignatureInfo,
  ): Promise<SignatureInfo> {
    return { ...signature };
  }

  private calculateHash(
    documentId: string,
    userId: string,
    signedAt: Date,
  ): string {
    return createHash("sha256")
      .update(`${userId}${documentId}${signedAt.toISOString()}${this.secret}`)
      .digest("hex");
  }
}
