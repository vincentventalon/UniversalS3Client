import React from 'react';
import type { S3Object, S3Provider } from '../types';
import { StructuredViewer } from './viewers/StructuredViewer';

export interface YamlViewerProps {
  provider: S3Provider;
  bucketName: string;
  object: S3Object;
  onBack: () => void;
  backLabel?: string;
  /** Called after the file was saved from the editor, with its new size in bytes. */
  onSaved?: (size: number) => void;
}

/** YAML viewer (multi-document aware): collapsible tree, highlighted text, find, located parse errors, edit and save. */
function YamlViewer(props: YamlViewerProps) {
  return <StructuredViewer {...props} language="yaml" />;
}

export default YamlViewer;
