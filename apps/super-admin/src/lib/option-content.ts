import {
  asCatalogRecord,
  resolveCanonicalOptionContent,
  type CanonicalOptionContent,
} from '@sealand/catalog-types';

export type ResolvedOptionContent = CanonicalOptionContent;

export const asOptionContentRecord = asCatalogRecord;
export const resolveOptionContent = resolveCanonicalOptionContent;
