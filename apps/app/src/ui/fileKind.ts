import type { FileKind } from '../theme';
import { getFileExtension, isCsvFile, isImageFile, isJsonFile, isTextFile, isYamlFile } from '../utils/fileUtils';
import type { IconName } from './Icon';

const VIDEO = ['.mp4', '.mov', '.m4v', '.avi', '.mkv', '.webm', '.wmv', '.flv', '.mpeg', '.mpg', '.3gp'];
const AUDIO = [
  '.mp3',
  '.wav',
  '.aac',
  '.m4a',
  '.flac',
  '.ogg',
  '.oga',
  '.opus',
  '.wma',
  '.aiff',
  '.aif',
  '.mid',
  '.midi',
];
const ARCHIVE = ['.zip', '.tar', '.gz', '.tgz', '.bz2', '.xz', '.7z', '.rar', '.zst', '.lz', '.dmg', '.iso', '.jar'];
const PDF = ['.pdf'];
const SPREADSHEET = ['.csv', '.tsv', '.xls', '.xlsx', '.ods', '.numbers'];
const WORD = ['.doc', '.docx', '.odt', '.rtf', '.pages'];
const SLIDES = ['.ppt', '.pptx', '.odp', '.key'];
const DOCUMENT_TEXT = ['.txt', '.md', '.log', '.epub'];
const CODE = [
  '.json',
  '.yaml',
  '.yml',
  '.xml',
  '.html',
  '.htm',
  '.css',
  '.scss',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.ts',
  '.tsx',
  '.py',
  '.java',
  '.c',
  '.cpp',
  '.h',
  '.hpp',
  '.php',
  '.rb',
  '.go',
  '.rs',
  '.sh',
  '.bat',
  '.ini',
  '.conf',
  '.cfg',
  '.toml',
  '.sql',
  '.swift',
  '.kt',
  '.env',
  '.lock',
  '.tf',
  '.dockerfile',
];

/** Classifies an S3 object for its icon and tint. Reuses src/utils/fileUtils. */
export function getFileKind(name: string, isFolder = false): FileKind {
  if (isFolder) return 'folder';
  const ext = getFileExtension(name);
  if (isImageFile(name)) return 'image';
  if (VIDEO.includes(ext)) return 'video';
  if (AUDIO.includes(ext)) return 'audio';
  if (ARCHIVE.includes(ext)) return 'archive';
  if (isJsonFile(name) || isYamlFile(name) || CODE.includes(ext)) return 'code';
  if (
    isCsvFile(name) ||
    PDF.includes(ext) ||
    SPREADSHEET.includes(ext) ||
    WORD.includes(ext) ||
    SLIDES.includes(ext) ||
    DOCUMENT_TEXT.includes(ext) ||
    isTextFile(name)
  ) {
    return 'document';
  }
  return 'other';
}

/** Glyph for an object; refines documents (PDF, spreadsheet, slides…). */
export function getFileIconName(name: string, isFolder = false): IconName {
  const kind = getFileKind(name, isFolder);
  const ext = getFileExtension(name);
  switch (kind) {
    case 'folder':
      return 'folder';
    case 'image':
      return 'file-image-outline';
    case 'video':
      return 'file-video-outline';
    case 'audio':
      return 'file-music-outline';
    case 'archive':
      return 'zip-box-outline';
    case 'code':
      return 'file-code-outline';
    case 'document':
      if (PDF.includes(ext)) return 'file-pdf-box';
      if (SPREADSHEET.includes(ext)) return 'file-table-outline';
      if (WORD.includes(ext)) return 'file-word-outline';
      if (SLIDES.includes(ext)) return 'file-powerpoint-outline';
      return 'file-document-outline';
    default:
      return 'file-outline';
  }
}

export const fileKindLabel: Record<FileKind, string> = {
  folder: 'Folder',
  image: 'Image',
  video: 'Video',
  audio: 'Audio',
  document: 'Document',
  code: 'Code',
  archive: 'Archive',
  other: 'File',
};
