import type { S3Object } from '../../types';

/** An object as shown in the browser: the S3 listing plus any operation in flight on it. */
export interface BrowserItem extends S3Object {
  /** Set while an upload / copy / rename / delete runs on this item: the row is dimmed and inert. */
  pending?: {
    /** "Uploading… 42%", "Deleting…" */
    label: string;
    /** 0…1 when known. */
    progress?: number;
  };
}

export type ViewMode = 'list' | 'grid' | 'gridSmall';

export type SortKey = 'name' | 'date' | 'size' | 'kind';

export interface SortOrder {
  key: SortKey;
  ascending: boolean;
}
