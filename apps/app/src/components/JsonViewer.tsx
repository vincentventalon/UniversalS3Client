import React from 'react';
import type { S3Object, S3Provider } from '../types';
import { StructuredViewer } from './viewers/StructuredViewer';

export interface JsonViewerProps {
  provider: S3Provider;
  bucketName: string;
  object: S3Object;
  onBack: () => void;
  backLabel?: string;
  /** Called after the file was saved from the editor, with its new size in bytes. */
  onSaved?: (size: number) => void;
}

/** JSON viewer: collapsible tree, formatted text, find, located parse errors, edit and save. */
function JsonViewer(props: JsonViewerProps) {
  return <StructuredViewer {...props} language="json" />;
}

export default JsonViewer;
