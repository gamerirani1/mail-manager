export type AccountType = 'master' | 'sub';

export type AccountStatus = 'active' | 'needs_verification' | 'inactive' | 'suspended';

export interface FolderNote {
  items?: string[];
  field1?: string;
  field2?: string;
  field3?: string;
}

export function getFolderNoteItems(note?: FolderNote): string[] {
  if (!note) return [];
  if (Array.isArray(note.items)) {
    return note.items;
  }
  const legacy: string[] = [];
  if (note.field1 && note.field1.trim()) legacy.push(note.field1);
  if (note.field2 && note.field2.trim()) legacy.push(note.field2);
  if (note.field3 && note.field3.trim()) legacy.push(note.field3);
  return legacy;
}

export function getNonEmptyFolderNoteItems(note?: FolderNote): string[] {
  return getFolderNoteItems(note)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function createFolderNote(items: string[]): FolderNote {
  const cleaned = items.map((s) => s.trim()).filter((s) => s.length > 0);
  return {
    items: cleaned,
    field1: cleaned[0] || undefined,
    field2: cleaned[1] || undefined,
    field3: cleaned[2] || undefined,
  };
}

export interface Folder {
  id: string;
  name: string;
  description?: string;
  color: string;
  createdAt: string;
}

export interface GmailAccount {
  id: string;
  email: string;
  alias: string;
  type: AccountType;
  masterAccountId?: string; // ID of parent master Gmail if type === 'sub'
  folderIds: string[]; // Belongs to these folder IDs
  folderNotes?: Record<string, FolderNote>; // folderId -> { items: string[] }
  recoveryEmail?: string;
  recoveryPhone?: string;
  password?: string;
  twoFactorEnabled: boolean;
  status: AccountStatus;
  notes?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface TrashAccount extends GmailAccount {
  deletedAt: string;
}

export type ViewTab = 'tree' | 'trash';

export interface ToastMessage {
  id: string;
  title: string;
  type: 'success' | 'info' | 'warning' | 'error';
  action?: {
    label: string;
    onClick: () => void;
  };
}
