export const catalogEntityKinds = ['tour', 'tour-option', 'media-asset', 'homepage-slot'] as const;

export type CatalogEntityKind = (typeof catalogEntityKinds)[number];

export interface CatalogReleaseDescriptor {
  entity: CatalogEntityKind;
  version: string;
  status: 'draft' | 'validated' | 'published';
}
