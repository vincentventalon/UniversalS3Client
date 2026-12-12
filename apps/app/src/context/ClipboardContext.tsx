import React, { createContext, useContext, useState, ReactNode } from 'react';
import { CrossBucketClipboard, S3Object } from '../types';

/**
 * What the app clipboard holds. `item` is the first copied object (kept for
 * compatibility); `items`, when present, lists every copied object.
 */
export interface ClipboardData extends CrossBucketClipboard {
  items?: S3Object[];
}

/** Every object on the clipboard (one or many). */
export function clipboardItems(data: ClipboardData | null): S3Object[] {
  if (!data) return [];
  return data.items && data.items.length > 0 ? data.items : [data.item];
}

interface ClipboardContextType {
  clipboardData: ClipboardData | null;
  setClipboardData: (data: ClipboardData | null) => void;
  clearClipboard: () => void;
  hasClipboardData: boolean;
}

const ClipboardContext = createContext<ClipboardContextType | undefined>(undefined);

interface ClipboardProviderProps {
  children: ReactNode;
}

export function ClipboardProvider({ children }: ClipboardProviderProps) {
  const [clipboardData, setClipboardData] = useState<ClipboardData | null>(null);

  const clearClipboard = () => {
    setClipboardData(null);
  };

  const hasClipboardData = clipboardData !== null;

  return (
    <ClipboardContext.Provider value={{
      clipboardData,
      setClipboardData,
      clearClipboard,
      hasClipboardData
    }}>
      {children}
    </ClipboardContext.Provider>
  );
}

export function useClipboard() {
  const context = useContext(ClipboardContext);
  if (context === undefined) {
    throw new Error('useClipboard must be used within a ClipboardProvider');
  }
  return context;
}
