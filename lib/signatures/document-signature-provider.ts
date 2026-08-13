export interface SignatureInfo {
  documentId: string;
  userId: string;
  signedAt: Date;
  hash: string;
  kind: "SIMPLE_ELECTRONIC_SIGNATURE";
}

export interface DocumentSignatureProvider {
  sign(
    documentId: string,
    userId: string,
    signedAt?: Date,
  ): Promise<SignatureInfo>;
  verify(signature: SignatureInfo): Promise<boolean>;
  getSignatureInfo(signature: SignatureInfo): Promise<SignatureInfo>;
}
