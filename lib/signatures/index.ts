import type { DocumentSignatureProvider } from "@/lib/signatures/document-signature-provider";
import { SimpleSignatureProvider } from "@/lib/signatures/simple-signature-provider";

let provider: DocumentSignatureProvider | undefined;

export function documentSignatureProvider(): DocumentSignatureProvider {
  provider ??= new SimpleSignatureProvider();
  return provider;
}

export type {
  DocumentSignatureProvider,
  SignatureInfo,
} from "@/lib/signatures/document-signature-provider";
