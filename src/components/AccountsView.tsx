import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { GmailAccount, Folder, FolderNote, getNonEmptyFolderNoteItems } from '../types';
import { getFolderColorHex, getFolderTheme } from '../utils/folderColors';
import { HeaderSelectionState } from './Header';
import {
  EASE_OUT_EXPO,
  SPRING_BOUNCY,
  SPRING_SNAPPY,
  MODAL_BACKDROP_VARIANTS,
  MODAL_PANEL_VARIANTS,
  COLLAPSE_VARIANTS,
  BANNER_VARIANTS,
  CARD_ITEM_VARIANTS,
} from '../utils/motion';
import {
  Crown,
  GitBranch,
  Plus,
  ChevronDown,
  Mail,
  Copy,
  Check,
  Edit2,
  Trash2,
  ShieldCheck,
  Filter,
  RotateCcw,
  X,
  Search,
  Globe,
  Tag,
  FileText,
  Eye,
  EyeOff,
  CheckSquare,
  Square,
  Key,
  Phone,
  ChevronsUpDown,
} from 'lucide-react';

interface AccountsViewProps {
  accounts: GmailAccount[];
  folders: Folder[];
  searchQuery?: string;
  accountTypeFilter: 'all' | 'master' | 'sub';
  selectedFolderIds: string[];
  excludedFolderIds: string[];
  tagMatchMode: 'any' | 'all';
  selectedDomains: string[];
  noteFolderIdFilter: string;
  noteTextQuery: string;
  isFilterOpen: boolean;
  activeFiltersCount: number;
  onToggleFolderSelection: (folderId: string) => void;
  onToggleExcludeFolder: (folderId: string, excluded: boolean) => void;
  onChangeAccountType: (type: 'all' | 'master' | 'sub') => void;
  onChangeTagMatchMode: (mode: 'any' | 'all') => void;
  onToggleDomainSelection: (domain: string) => void;
  onChangeNoteFolderIdFilter: (folderId: string) => void;
  onChangeNoteTextQuery: (query: string) => void;
  onResetFilters: () => void;
  onCloseFilterModal: () => void;
  onOpenAddAccountModal?: (masterId?: string) => void;
  onOpenAddSubAccount: (masterId: string) => void;
  onEdit: (account: GmailAccount) => void;
  onDelete: (id: string) => void;
  onDeleteAccounts?: (ids: string[]) => void;
  onCopyToClipboard: (text: string, label: string) => void;
  onOpenFolderNote?: (account: GmailAccount, folder: Folder) => void;
  onAssignFolders?: (account: GmailAccount) => void;
  onSelectionBarChange?: (state: HeaderSelectionState | null) => void;
}

export const AccountsView: React.FC<AccountsViewProps> = ({
  accounts,
  folders,
  searchQuery,
  accountTypeFilter,
  selectedFolderIds,
  excludedFolderIds,
  tagMatchMode,
  selectedDomains,
  noteFolderIdFilter,
  noteTextQuery,
  isFilterOpen,
  activeFiltersCount,
  onToggleFolderSelection,
  onToggleExcludeFolder,
  onChangeAccountType,
  onChangeTagMatchMode,
  onToggleDomainSelection,
  onChangeNoteFolderIdFilter,
  onChangeNoteTextQuery,
  onResetFilters,
  onCloseFilterModal,
  onOpenAddAccountModal,
  onOpenAddSubAccount,
  onEdit,
  onDelete,
  onDeleteAccounts,
  onCopyToClipboard,
  onOpenFolderNote,
  onAssignFolders,
  onSelectionBarChange,
}) => {

  // Password Visibility States (Per-Account)
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});

  // Selection States
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});

  // Master collapse state: false/undefined means EXPANDED by default
  const [collapsedMasters, setCollapsedMasters] = useState<Record<string, boolean>>({});

  // Copy feedback state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (key: string, text: string, label: string) => {
    if (!text) return;
    onCopyToClipboard(text, label);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const togglePasswordReveal = (accountId: string) => {
    setRevealedPasswords((prev) => ({
      ...prev,
      [accountId]: !prev[accountId],
    }));
  };

  // Extract unique email domain suffixes
  const availableDomains = useMemo(() => {
    const set = new Set<string>();
    accounts.forEach((acc) => {
      if (acc.email && acc.email.includes('@')) {
        const idx = acc.email.indexOf('@');
        const suffix = acc.email.slice(idx).toLowerCase().trim();
        if (suffix) set.add(suffix);
      }
    });
    return Array.from(set).sort();
  }, [accounts]);

  // Multi-criteria filtering
  const { filteredAccounts, directlyMatchedSet, isFilterActive } = useMemo(() => {
    const trimmedNoteQuery = noteTextQuery.trim().toLowerCase();
    const hasTagFilter = selectedFolderIds.length > 0;
    const hasExcludedTagFilter = excludedFolderIds.length > 0;
    const hasDomainFilter = selectedDomains.length > 0;
    const hasNoteFilter = trimmedNoteQuery.length > 0;
    const hasAccountTypeFilter = accountTypeFilter !== 'all';
    const isFilterActive =
      hasTagFilter ||
      hasExcludedTagFilter ||
      hasDomainFilter ||
      hasNoteFilter ||
      hasAccountTypeFilter;

    if (!isFilterActive) {
      return {
        filteredAccounts: accounts,
        directlyMatchedSet: new Set<string>(accounts.map((a) => a.id)),
        isFilterActive: false,
      };
    }

    const directlyMatchedIds = new Set<string>();

    accounts.forEach((acc) => {
      if (hasAccountTypeFilter && acc.type !== accountTypeFilter) {
        return;
      }

      if (hasTagFilter) {
        if (tagMatchMode === 'all') {
          const hasAll = selectedFolderIds.every((fid) => acc.folderIds?.includes(fid));
          if (!hasAll) return;
        } else {
          const hasAny = selectedFolderIds.some((fid) => acc.folderIds?.includes(fid));
          if (!hasAny) return;
        }
      }

      if (hasExcludedTagFilter) {
        const hasExcluded = excludedFolderIds.some((fid) => acc.folderIds?.includes(fid));
        if (hasExcluded) return;
      }

      if (hasDomainFilter) {
        const idx = acc.email ? acc.email.indexOf('@') : -1;
        const suffix = idx !== -1 ? acc.email.slice(idx).toLowerCase().trim() : '';
        if (!selectedDomains.includes(suffix)) return;
      }

      if (hasNoteFilter) {
        let matchesNote = false;
        if (acc.folderNotes) {
          if (noteFolderIdFilter !== 'all') {
            const note = acc.folderNotes[noteFolderIdFilter];
            if (
              getNonEmptyFolderNoteItems(note).some((item) =>
                item.toLowerCase().includes(trimmedNoteQuery)
              )
            ) {
              matchesNote = true;
            }
          } else {
            for (const note of Object.values(acc.folderNotes) as FolderNote[]) {
              if (
                getNonEmptyFolderNoteItems(note).some((item) =>
                  item.toLowerCase().includes(trimmedNoteQuery)
                )
              ) {
                matchesNote = true;
                break;
              }
            }
          }
        }
        if (!matchesNote) return;
      }

      directlyMatchedIds.add(acc.id);
    });

    return {
      filteredAccounts: accounts.filter((acc) => directlyMatchedIds.has(acc.id)),
      directlyMatchedSet: directlyMatchedIds,
      isFilterActive: true,
    };
  }, [
    accounts,
    selectedFolderIds,
    excludedFolderIds,
    tagMatchMode,
    selectedDomains,
    noteFolderIdFilter,
    noteTextQuery,
    accountTypeFilter,
  ]);

  const isSearchActive = Boolean(searchQuery && searchQuery.trim().length > 0);

  // Grouping Masters and Subs
  const { masterGroups, standaloneSubs } = useMemo(() => {
    const masters = filteredAccounts.filter((a) => a.type === 'master');
    const masterIdSet = new Set(masters.map((m) => m.id));

    const groups = masters.map((master) => {
      const subs = filteredAccounts.filter(
        (a) =>
          a.type === 'sub' &&
          a.masterAccountId === master.id &&
          (!isFilterActive || directlyMatchedSet.has(a.id))
      );
      return { master, subs };
    });

    const orphans = filteredAccounts.filter(
      (a) => a.type === 'sub' && (!a.masterAccountId || !masterIdSet.has(a.masterAccountId))
    );

    return { masterGroups: groups, standaloneSubs: orphans };
  }, [filteredAccounts, isFilterActive, directlyMatchedSet]);

  // Selection helpers
  const allFilteredIds = useMemo(() => filteredAccounts.map((a) => a.id), [filteredAccounts]);
  const selectedCount = useMemo(
    () => Object.keys(selectedIds).filter((id) => selectedIds[id] && allFilteredIds.includes(id)).length,
    [selectedIds, allFilteredIds]
  );
  const isAllSelected = allFilteredIds.length > 0 && selectedCount === allFilteredIds.length;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds({});
    } else {
      const next: Record<string, boolean> = {};
      allFilteredIds.forEach((id) => {
        next[id] = true;
      });
      setSelectedIds(next);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleDeleteSelected = () => {
    const selected = filteredAccounts.filter((a) => selectedIds[a.id]);
    if (selected.length === 0) return;
    if (onDeleteAccounts) {
      onDeleteAccounts(selected.map((a) => a.id));
    } else {
      selected.forEach((a) => onDelete(a.id));
    }
    setSelectedIds({});
  };

  const handleCopySelectedEmails = () => {
    const selected = filteredAccounts.filter((a) => selectedIds[a.id]);
    if (selected.length === 0) return;
    handleCopy(
      'batch-emails',
      selected.map((a) => a.email).join('\n'),
      `${selected.length} ایمیل انتخاب‌شده`
    );
  };

  const handleCopySelectedCombos = () => {
    const selected = filteredAccounts.filter((a) => selectedIds[a.id]);
    if (selected.length === 0) return;
    handleCopy(
      'batch-combos',
      selected.map((a) => `${a.email}:${a.password || ''}`).join('\n'),
      `${selected.length} ترکیب ایمیل و رمز`
    );
  };

  const selectionActionsRef = useRef({
    copyEmails: handleCopySelectedEmails,
    copyCombos: handleCopySelectedCombos,
    deleteSelected: handleDeleteSelected,
    toggleSelectAll,
  });
  selectionActionsRef.current = {
    copyEmails: handleCopySelectedEmails,
    copyCombos: handleCopySelectedCombos,
    deleteSelected: handleDeleteSelected,
    toggleSelectAll,
  };

  useEffect(() => {
    if (!onSelectionBarChange) return;
    if (selectedCount > 0) {
      onSelectionBarChange({
        count: selectedCount,
        mode: 'accounts',
        isAllSelected,
        onToggleSelectAll: () => selectionActionsRef.current.toggleSelectAll(),
        onCopyEmails: () => selectionActionsRef.current.copyEmails(),
        onCopyCombos: () => selectionActionsRef.current.copyCombos(),
        onDelete: () => selectionActionsRef.current.deleteSelected(),
        onClear: () => setSelectedIds({}),
      });
    } else {
      onSelectionBarChange(null);
    }
  }, [selectedCount, isAllSelected, onSelectionBarChange]);

  useEffect(() => {
    return () => {
      onSelectionBarChange?.(null);
    };
  }, [onSelectionBarChange]);

  // Master Expand/Collapse helpers
  const mastersWithSubs = useMemo(
    () => masterGroups.filter((g) => g.subs.length > 0).map((g) => g.master.id),
    [masterGroups]
  );
  const areAllMastersCollapsed =
    mastersWithSubs.length > 0 && mastersWithSubs.every((id) => collapsedMasters[id]);

  const toggleAllMastersCollapse = () => {
    if (areAllMastersCollapsed) {
      setCollapsedMasters({});
    } else {
      const next: Record<string, boolean> = {};
      mastersWithSubs.forEach((id) => {
        next[id] = true;
      });
      setCollapsedMasters(next);
    }
  };

  const toggleMasterCollapse = (masterId: string) => {
    setCollapsedMasters((prev) => ({
      ...prev,
      [masterId]: !prev[masterId],
    }));
  };

  const getFolderList = (folderIds: string[]) => {
    return folders.filter((f) => folderIds?.includes(f.id));
  };

  const statusConfig: Record<
    GmailAccount['status'],
    { label: string; dotClass: string; textClass: string }
  > = {
    active: {
      label: 'فعال',
      dotClass: 'bg-[#5c7238] dark:bg-[#a6bd79]',
      textClass: 'text-[#394b1e] dark:text-[#c5d7a0]',
    },
    needs_verification: {
      label: 'نیازمند تایید',
      dotClass: 'bg-amber-500',
      textClass: 'text-amber-800 dark:text-amber-300',
    },
    inactive: {
      label: 'غیرفعال',
      dotClass: 'bg-neutral-400',
      textClass: 'text-neutral-600 dark:text-neutral-400',
    },
    suspended: {
      label: 'مسدود',
      dotClass: 'bg-rose-500',
      textClass: 'text-rose-800 dark:text-rose-300',
    },
  };

  // Compact, Responsive Account Card Renderer
  const renderAccountCard = (
    account: GmailAccount,
    options?: {
      isSubCard?: boolean;
      parentMaster?: GmailAccount;
      subsCount?: number;
      isCollapsed?: boolean;
      onToggleSubs?: () => void;
    }
  ) => {
    const isMaster = account.type === 'master';
    const isSelected = Boolean(selectedIds[account.id]);
    const isPassVisible = Boolean(revealedPasswords[account.id]);
    const assignedFolders = getFolderList(account.folderIds);
    const statusInfo = statusConfig[account.status] || statusConfig.active;
    const hasExtraInfo = Boolean(
      account.recoveryEmail?.trim() ||
        account.recoveryPhone?.trim() ||
        account.notes?.trim() ||
        (account.tags && account.tags.length > 0)
    );

    return (
      <motion.div
        key={account.id}
        variants={CARD_ITEM_VARIANTS}
        initial="hidden"
        animate="visible"
        whileHover={{ y: -1.5 }}
        transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
        className={`rounded-2xl overflow-hidden transition-colors ${
          !isMaster ? 'h-full flex flex-col' : ''
        } ${
          isSelected
            ? 'glass-surface-selected'
            : isMaster
            ? 'glass-surface'
            : 'glass-surface-soft'
        }`}
      >
        {/* Top Header Row: Checkbox, Role, Alias, Status & Compact Action Icons */}
        <div
          className={`px-2.5 py-2 sm:px-3.5 sm:py-2.5 flex items-center justify-between gap-1.5 border-b transition-colors ${
            isSelected
              ? 'bg-[#dce7c1] dark:bg-[#27331b] border-[#b4c58e] dark:border-[#556638]'
              : isMaster
              ? 'bg-[#f7f9f2]/90 dark:bg-[#151811]/90 border-[#dde4cd] dark:border-[#2a3121]'
              : 'bg-[#eff3ea]/85 dark:bg-[#121610]/90 border-[#d4dfca] dark:border-[#252d20]'
          }`}
        >
          {/* Right Side: Checkbox + Role + Alias + Status */}
          <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
            <motion.button
              type="button"
              whileTap={{ scale: 0.82 }}
              onClick={() => toggleSelect(account.id)}
              className="w-6 h-6 rounded-md flex items-center justify-center text-[#78826a] hover:text-[#48572d] dark:hover:text-[#c5d4a0] transition-colors cursor-pointer shrink-0"
              title={isSelected ? 'لغو انتخاب' : 'انتخاب اکانت'}
            >
              <AnimatePresence mode="wait" initial={false}>
                {isSelected ? (
                  <motion.span
                    key="checked"
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0.6 }}
                    transition={SPRING_BOUNCY}
                  >
                    <CheckSquare className="w-3.5 h-3.5 text-[#48572d] dark:text-[#c5d4a0]" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="unchecked"
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0.8 }}
                    transition={{ duration: 0.12 }}
                  >
                    <Square className="w-3.5 h-3.5" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            {isMaster ? (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-bold bg-[#e5ebd3] dark:bg-[#2a311b] text-[#35411c] dark:text-[#dce6c5] border border-[#bcc999] dark:border-[#5b6a3b] shrink-0">
                <Crown className="w-3 h-3 text-[#5b6b33] dark:text-[#c7d79f] shrink-0" />
                <span>مستر</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-bold bg-[#dce5db] dark:bg-[#1a2218] text-[#283825] dark:text-[#c4d6c0] border border-[#b0c2ab] dark:border-[#3f523c] shrink-0">
                <GitBranch className="w-3 h-3 text-[#425c3e] dark:text-[#a5c2a0] shrink-0" />
                <span>زیرمجموعه</span>
              </span>
            )}

            {account.alias && (
              <>
                <span className="text-[#b5bfa5] dark:text-[#444e39] shrink-0" aria-hidden="true">
                  ·
                </span>
                <h3 className="text-[11px] sm:text-xs font-bold text-[#161a12] dark:text-[#f2f4ee] truncate">
                  {account.alias}
                </h3>
              </>
            )}

            <span className="text-[#b5bfa5] dark:text-[#444e39] shrink-0" aria-hidden="true">
              ·
            </span>

            <span className={`inline-flex items-center gap-1 text-[10px] font-medium shrink-0 ${statusInfo.textClass}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotClass}`} />
              <span className="hidden xs:inline">{statusInfo.label}</span>
            </span>

            {account.twoFactorEnabled && (
              <span
                className="inline-flex items-center gap-0.5 text-[10px] text-[#3e5725] dark:text-[#b7cc91] font-semibold shrink-0"
                title="تایید دو مرحله‌ای فعال"
              >
                <ShieldCheck className="w-3 h-3" />
                <span className="hidden sm:inline">2FA</span>
              </span>
            )}
          </div>

          {/* Left Side: Compact Action Buttons */}
          <div className="flex items-center gap-1 shrink-0">
            {isMaster && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => onOpenAddSubAccount(account.id)}
                className="h-6 sm:h-7 px-1.5 sm:px-2 bg-[#e4ecd2] hover:bg-[#d6e1bc] dark:bg-[#2a331d] dark:hover:bg-[#374326] text-[#293416] dark:text-[#dce6c5] border border-[#b6c690] dark:border-[#5b6a3b] rounded-lg text-[10px] sm:text-[11px] font-bold flex items-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap"
                title="افزودن زیرمجموعه برای این مستر"
              >
                <Plus className="w-3 h-3" />
                <span className="hidden sm:inline">زیرمجموعه</span>
              </motion.button>
            )}

            {onAssignFolders && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => onAssignFolders(account)}
                className="w-6 h-6 sm:w-auto sm:h-7 sm:px-2 bg-white/85 hover:bg-[#e5ecd5] dark:bg-[#1a1e15] dark:hover:bg-[#293120] text-[#283217] hover:text-[#18200c] dark:text-[#d5dec8] dark:hover:text-[#f2f4ee] border border-[#ccd7b5]/80 dark:border-[#363f2b] rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                title="مدیریت تگ‌ها و توضیحات"
              >
                <Tag className="w-3 h-3" />
                <span className="hidden sm:inline">تگ‌ها</span>
              </motion.button>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={() => onEdit(account)}
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-white/85 hover:bg-[#e5ecd5] dark:bg-[#1a1e15] dark:hover:bg-[#293120] text-[#283217] dark:text-[#d5dec8] border border-[#ccd7b5]/80 dark:border-[#363f2b] flex items-center justify-center transition-colors cursor-pointer"
              title="ویرایش جیمیل"
            >
              <Edit2 className="w-3 h-3" />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={() => onDelete(account.id)}
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-white/85 hover:bg-rose-100 dark:bg-[#1a1e15] dark:hover:bg-rose-950/65 text-[#4a5340] hover:text-rose-800 dark:text-[#b9c2ac] dark:hover:text-rose-200 border border-[#ccd7b5]/80 dark:border-[#363f2b] flex items-center justify-center transition-colors cursor-pointer"
              title="حذف جیمیل"
            >
              <Trash2 className="w-3 h-3" />
            </motion.button>
          </div>
        </div>

        {/* Main Card Body */}
        <div className={`p-2.5 sm:p-3.5 space-y-2.5 ${!isMaster ? 'flex-1 flex flex-col' : ''}`}>
          {/* Parent Master Link Banner (Only when Sub-account is rendered standalone) */}
          {!isMaster && options?.parentMaster && !options?.isSubCard && (
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#eef3e1] dark:bg-[#1c2214] border border-[#c6d3a6] dark:border-[#4b5834] text-[11px]">
              <div className="flex items-center gap-1 min-w-0">
                <Crown className="w-3 h-3 text-[#5b6b33] dark:text-[#c7d79f] shrink-0" />
                <span className="text-[#4a543c] dark:text-[#a8b29b] shrink-0">مستر:</span>
                <span className="font-mono font-semibold text-[#161a12] dark:text-[#f2f4ee] truncate dir-ltr">
                  {options.parentMaster.email}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    `parent-${account.id}`,
                    options.parentMaster!.email,
                    'ایمیل مستر والد'
                  )
                }
                className="text-[10px] font-semibold text-[#3d4c21] dark:text-[#c9d9a4] hover:underline shrink-0 cursor-pointer flex items-center gap-0.5"
              >
                {copiedKey === `parent-${account.id}` ? (
                  <Check className="w-3 h-3 text-[#4b6e2f] dark:text-[#a9cd8c]" />
                ) : (
                  <Copy className="w-2.5 h-2.5" />
                )}
                <span>کپی</span>
              </button>
            </div>
          )}

          {/* Credentials Grid */}
          <div className={`grid grid-cols-1 ${isMaster ? 'lg:grid-cols-12' : ''} gap-1.5 sm:gap-2`}>
            {/* Email Row */}
            <div
              className={`${isMaster ? 'lg:col-span-6' : ''} flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border min-w-0 ${
                isSelected
                  ? 'bg-[#f4f8eb] dark:bg-[#12180d] border-[#b7c891] dark:border-[#495831]'
                  : 'bg-white/95 dark:bg-[#0b0d09] border-[#ced8b8]/75 dark:border-[#323a27]'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <Mail className="w-3.5 h-3.5 text-[#546338] dark:text-[#b5c689] shrink-0" />
                <span className="font-mono text-[11px] sm:text-xs font-bold text-[#161a12] dark:text-[#f2f4ee] dir-ltr text-left truncate select-all">
                  {account.email}
                </span>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => handleCopy(`email-${account.id}`, account.email, 'آدرس جیمیل')}
                className={`h-6 sm:h-7 px-2 rounded-lg text-[10px] sm:text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap border ${
                  copiedKey === `email-${account.id}`
                    ? 'bg-[#dce7c5] dark:bg-[#4e5d33]/55 text-[#1d270e] dark:text-[#e7efd5] border-[#9eb078] dark:border-[#8fa368]/50'
                    : 'bg-[#f6f8f1] dark:bg-[#1a1e15] hover:bg-[#e7eed7] dark:hover:bg-[#262d1f] text-[#273018] dark:text-[#dce3d0] border-[#cdd8b6]/70 dark:border-[#363f2a]'
                }`}
                title="کپی آدرس جیمیل"
              >
                {copiedKey === `email-${account.id}` ? (
                  <>
                    <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={SPRING_BOUNCY}>
                      <Check className="w-3 h-3 text-[#3d5622] dark:text-[#c7da9f]" />
                    </motion.span>
                    <span>کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-[#657153] dark:text-[#a2ad93]" />
                    <span>کپی</span>
                  </>
                )}
              </motion.button>
            </div>

            {/* Password Row */}
            <div
              className={`${isMaster ? 'lg:col-span-6' : ''} flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border min-w-0 ${
                isSelected
                  ? 'bg-[#f4f8eb] dark:bg-[#12180d] border-[#b7c891] dark:border-[#495831]'
                  : 'bg-white/95 dark:bg-[#0b0d09] border-[#ced8b8]/75 dark:border-[#323a27]'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <Key className="w-3.5 h-3.5 text-[#6b7543] dark:text-[#c7d39c] shrink-0" />
                {account.password ? (
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={isPassVisible ? 'visible' : 'hidden'}
                      initial={{ opacity: 0, filter: 'blur(3px)' }}
                      animate={{ opacity: 1, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, filter: 'blur(3px)' }}
                      transition={{ duration: 0.14 }}
                      className="font-mono text-[11px] sm:text-xs font-semibold text-[#21271a] dark:text-[#e8ede0] dir-ltr text-left truncate select-all"
                      title={isPassVisible ? account.password : 'برای نمایش رمز کلیک کنید'}
                    >
                      {isPassVisible ? account.password : '••••••••••'}
                    </motion.span>
                  </AnimatePresence>
                ) : (
                  <span className="text-[11px] text-[#7c8570] dark:text-[#66705b] italic">
                    بدون رمز
                  </span>
                )}
              </div>

              {account.password && (
                <div className="flex items-center gap-1 shrink-0">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.86 }}
                    onClick={() => togglePasswordReveal(account.id)}
                    className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-[#f6f8f1] dark:bg-[#1a1e15] hover:bg-[#e7eed7] dark:hover:bg-[#262d1f] text-[#455036] dark:text-[#cfd8c0] border border-[#cdd8b6]/70 dark:border-[#363f2a] flex items-center justify-center transition-colors cursor-pointer"
                    title={isPassVisible ? 'مخفی کردن رمز' : 'نمایش رمز عبور'}
                  >
                    {isPassVisible ? (
                      <EyeOff className="w-3 h-3 text-[#536334] dark:text-[#c5d4a0]" />
                    ) : (
                      <Eye className="w-3 h-3" />
                    )}
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => handleCopy(`pass-${account.id}`, account.password!, 'رمز عبور')}
                    className={`h-6 sm:h-7 px-1.5 sm:px-2 rounded-lg text-[10px] sm:text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap border ${
                      copiedKey === `pass-${account.id}`
                        ? 'bg-[#dce7c5] dark:bg-[#4e5d33]/55 text-[#1d270e] dark:text-[#e7efd5] border-[#9eb078] dark:border-[#8fa368]/50'
                        : 'bg-[#f6f8f1] dark:bg-[#1a1e15] hover:bg-[#e7eed7] dark:hover:bg-[#262d1f] text-[#273018] dark:text-[#dce3d0] border-[#cdd8b6]/70 dark:border-[#363f2a]'
                    }`}
                    title="کپی رمز عبور"
                  >
                    {copiedKey === `pass-${account.id}` ? (
                      <>
                        <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={SPRING_BOUNCY}>
                          <Check className="w-3 h-3 text-[#3d5622] dark:text-[#c7da9f]" />
                        </motion.span>
                        <span>کپی شد</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-[#657153] dark:text-[#a2ad93]" />
                        <span>رمز</span>
                      </>
                    )}
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() =>
                      handleCopy(
                        `combo-${account.id}`,
                        `${account.email}:${account.password}`,
                        'ایمیل و رمز (user:pass)'
                      )
                    }
                    className={`h-6 sm:h-7 px-1.5 rounded-lg text-[10px] font-mono font-bold flex items-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap border ${
                      copiedKey === `combo-${account.id}`
                        ? 'bg-[#dce7c5] dark:bg-[#4e5d33]/55 text-[#1d270e] dark:text-[#e7efd5] border-[#9eb078] dark:border-[#8fa368]/50'
                        : 'bg-[#f6f8f1] dark:bg-[#1a1e15] hover:bg-[#e7eed7] dark:hover:bg-[#262d1f] text-[#273018] dark:text-[#dce3d0] border-[#cdd8b6]/70 dark:border-[#363f2a]'
                    }`}
                    title="کپی ترکیبی ایمیل و رمز (email:password)"
                  >
                    {copiedKey === `combo-${account.id}` ? (
                      <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={SPRING_BOUNCY}>
                        <Check className="w-3 h-3 text-[#3d5622] dark:text-[#c7da9f]" />
                      </motion.span>
                    ) : (
                      <span>u:p</span>
                    )}
                  </motion.button>
                </div>
              )}
            </div>
          </div>

          {/* Tags & Unlimited Tag Descriptions Section */}
          {assignedFolders.length > 0 && (
            <div className={`grid grid-cols-1 ${isMaster ? 'md:grid-cols-2' : ''} gap-2`}>
              {assignedFolders.map((folder) => {
                const folderTheme = getFolderTheme(folder.color);
                const noteItems = getNonEmptyFolderNoteItems(account.folderNotes?.[folder.id]);

                return (
                  <div
                    key={folder.id}
                    className={`rounded-xl border p-2 sm:p-2.5 transition-all flex flex-col justify-between gap-1.5 min-w-0 overflow-hidden ${folderTheme.cardBg} ${folderTheme.border}`}
                  >
                    {/* Tag Header & Compact Edit/Add Note Button */}
                    <div className="flex items-center justify-between gap-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${folderTheme.bg}`} />
                        <span className={`text-[11px] sm:text-xs font-bold truncate ${folderTheme.text}`}>
                          {folder.name}
                        </span>
                        {noteItems.length > 0 && (
                          <span className="text-[10px] text-[#5e6851] dark:text-[#98a28b] font-mono shrink-0 tabular-nums">
                            ({noteItems.length})
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenFolderNote?.(account, folder)}
                        className="h-6 px-2 rounded-lg bg-white/90 dark:bg-[#171b13] hover:bg-[#ebf0df] dark:hover:bg-[#242b1d] text-[#1e2612] dark:text-[#e6ecd8] border border-[#c5d1ab]/75 dark:border-[#3c462f] text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                        title="افزودن یا ویرایش توضیحات این تگ"
                      >
                        <FileText className="w-2.5 h-2.5 text-[#536334] dark:text-[#b5c689]" />
                        <span>{noteItems.length > 0 ? 'ویرایش / +' : '+ توضیح'}</span>
                      </button>
                    </div>

                    {/* Unlimited Note Items List */}
                    {noteItems.length > 0 ? (
                      <div className="flex flex-wrap gap-1 min-w-0">
                        {noteItems.map((itemText, idx) => {
                          const itemKey = `fn-${account.id}-${folder.id}-${idx}`;
                          const isItemCopied = copiedKey === itemKey;

                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleCopy(itemKey, itemText, `توضیح تگ ${folder.name}`)}
                              className={`group text-right px-2 py-1 rounded-lg text-[11px] font-medium transition-all flex items-center gap-1 cursor-pointer max-w-full min-w-0 border ${
                                isItemCopied
                                  ? 'bg-[#dce7c5] dark:bg-[#4e5d33]/55 text-[#1d270e] dark:text-[#e7efd5] border-[#9eb078] dark:border-[#8fa368]/50'
                                  : 'bg-white/90 dark:bg-[#0b0d09]/90 hover:bg-[#f2f6e8] dark:hover:bg-[#181c14] text-[#161a12] dark:text-[#f0f3ea] border-[#d0dab9]/70 dark:border-[#2e3525] hover:border-[#8ea067] dark:hover:border-[#8ea067]/50'
                              }`}
                              title="برای کپی کردن این توضیح کلیک کنید"
                            >
                              <span className="text-[9px] font-mono text-[#6b755e] dark:text-[#8f9982] shrink-0 tabular-nums">
                                {idx + 1}.
                              </span>
                              <span className="break-all leading-snug text-right">{itemText}</span>
                              {isItemCopied ? (
                                <Check className="w-2.5 h-2.5 text-[#3d5622] dark:text-[#c7da9f] shrink-0" />
                              ) : (
                                <Copy className="w-2.5 h-2.5 text-[#7a846c] dark:text-[#87917a] group-hover:text-[#4e5f30] dark:group-hover:text-[#c5d4a0] shrink-0 transition-colors" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-[10px] text-[#6d7660] dark:text-[#848e78] italic">
                        بدون توضیح
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Extra Account Details: Recovery Email, Recovery Phone, General Notes */}
          {hasExtraInfo && (
            <div className="pt-1.5 border-t border-[#d8e1c5]/70 dark:border-[#2c3322] flex flex-wrap items-center gap-1.5 text-[11px]">
              {account.recoveryEmail?.trim() && (
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `rec-email-${account.id}`,
                      account.recoveryEmail!,
                      'ایمیل بازیابی'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#f6f8f1] dark:bg-[#171b13] hover:bg-[#e8efda] dark:hover:bg-[#23291b] border border-[#ccd7b5]/70 dark:border-[#333c28] text-[#222918] dark:text-[#dde4d1] transition-colors cursor-pointer max-w-full min-w-0"
                  title="کپی ایمیل بازیابی"
                >
                  <Mail className="w-2.5 h-2.5 text-[#4f6438] dark:text-[#b2c68b] shrink-0" />
                  <span className="text-[10px] text-[#5e6851] dark:text-[#98a28b] shrink-0">بازیابی:</span>
                  <span className="font-mono text-[10px] dir-ltr truncate">{account.recoveryEmail}</span>
                  {copiedKey === `rec-email-${account.id}` ? (
                    <Check className="w-2.5 h-2.5 text-[#3d5622] dark:text-[#c7da9f] shrink-0" />
                  ) : (
                    <Copy className="w-2.5 h-2.5 text-[#7a846c] shrink-0" />
                  )}
                </button>
              )}

              {account.recoveryPhone?.trim() && (
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `rec-phone-${account.id}`,
                      account.recoveryPhone!,
                      'شماره بازیابی'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#f6f8f1] dark:bg-[#171b13] hover:bg-[#e8efda] dark:hover:bg-[#23291b] border border-[#ccd7b5]/70 dark:border-[#333c28] text-[#222918] dark:text-[#dde4d1] transition-colors cursor-pointer"
                  title="کپی شماره بازیابی"
                >
                  <Phone className="w-2.5 h-2.5 text-[#44623d] dark:text-[#a4c79a] shrink-0" />
                  <span className="font-mono text-[10px] dir-ltr">{account.recoveryPhone}</span>
                  {copiedKey === `rec-phone-${account.id}` ? (
                    <Check className="w-2.5 h-2.5 text-[#3d5622] dark:text-[#c7da9f] shrink-0" />
                  ) : (
                    <Copy className="w-2.5 h-2.5 text-[#7a846c] shrink-0" />
                  )}
                </button>
              )}

              {account.notes?.trim() && (
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(`gen-note-${account.id}`, account.notes!, 'یادداشت اکانت')
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#f6f8f1] dark:bg-[#171b13] hover:bg-[#e8efda] dark:hover:bg-[#23291b] border border-[#ccd7b5]/70 dark:border-[#333c28] text-[#222918] dark:text-[#dde4d1] transition-colors cursor-pointer text-right max-w-full min-w-0"
                  title="کپی یادداشت کلی"
                >
                  <FileText className="w-2.5 h-2.5 text-[#64733d] dark:text-[#c4d398] shrink-0" />
                  <span className="text-[10px] break-all">{account.notes}</span>
                  {copiedKey === `gen-note-${account.id}` ? (
                    <Check className="w-2.5 h-2.5 text-[#3d5622] dark:text-[#c7da9f] shrink-0" />
                  ) : (
                    <Copy className="w-2.5 h-2.5 text-[#7a846c] shrink-0" />
                  )}
                </button>
              )}

              {account.tags &&
                account.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] text-[#556145] dark:text-[#b2bca3] font-medium"
                  >
                    #{tag}
                  </span>
                ))}
            </div>
          )}

          {/* Sub-Accounts Toggle Bar inside Master Card */}
          {isMaster && (options?.subsCount ?? 0) > 0 && options?.onToggleSubs && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={options.onToggleSubs}
              className="w-full py-1.5 px-2.5 rounded-xl bg-[#eef3e3] hover:bg-[#e3ebd1] dark:bg-[#1a2014] dark:hover:bg-[#232b1b] border border-[#c4d1a6] dark:border-[#414d31] text-[#222b13] dark:text-[#e3ebd2] text-[11px] font-bold flex items-center justify-between transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <GitBranch className="w-3 h-3 text-[#4d5d30] dark:text-[#b8c990]" />
                <span className="tabular-nums">زیرمجموعه‌ها ({options.subsCount})</span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-[#45542b] dark:text-[#c7d6a1]">
                <span>{options.isCollapsed ? 'نمایش' : 'بستن'}</span>
                <motion.span
                  animate={{ rotate: options.isCollapsed ? 0 : 180 }}
                  transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                  className="inline-flex items-center justify-center"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </motion.span>
              </div>
            </motion.button>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Active Filter Summary Banner */}
      <AnimatePresence>
        {isFilterActive && (
          <motion.div
            key="active-filter-banner"
            variants={BANNER_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="glass-surface rounded-2xl p-2 sm:p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold text-[#263016] dark:text-[#dde5cf] flex items-center gap-1">
                <Filter className="w-3 h-3 text-[#536334] dark:text-[#b5c689]" />
                <span className="tabular-nums">فیلتر ({filteredAccounts.length}):</span>
              </span>

              {accountTypeFilter !== 'all' && (
                <span className="px-1.5 py-0.5 rounded-md bg-[#e4ebd1] dark:bg-[#2a331d] text-[#283314] dark:text-[#dce6c5] font-bold">
                  {accountTypeFilter === 'master' ? 'مستر' : 'زیرمجموعه'}
                </span>
              )}

              {selectedFolderIds.length > 0 && (
                <span className="text-[#3b4a21] dark:text-[#c7d6a1] font-semibold">
                  {folders.filter((f) => selectedFolderIds.includes(f.id)).map((f) => f.name).join('، ')}
                </span>
              )}

              {excludedFolderIds.length > 0 && (
                <span className="text-rose-700 dark:text-rose-300 font-semibold">
                  بدون: {folders.filter((f) => excludedFolderIds.includes(f.id)).map((f) => f.name).join('، ')}
                </span>
              )}

              {selectedDomains.length > 0 && (
                <span className="font-mono text-[#385327] dark:text-[#b3cf9f] font-semibold">
                  {selectedDomains.join(', ')}
                </span>
              )}

              {noteTextQuery.trim() && (
                <span className="text-[#5e5624] dark:text-[#dbd08a] font-semibold">
                  «{noteTextQuery}»
                </span>
              )}
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onResetFilters}
              className="text-rose-700 dark:text-rose-300 font-bold hover:underline flex items-center gap-1 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>حذف فیلتر</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Advanced Filter Modal (Portaled to document.body above Header & FAB) */}
      {createPortal(
        <AnimatePresence>
          {isFilterOpen && (
            <motion.div
              variants={MODAL_BACKDROP_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/35 dark:bg-black/75 backdrop-blur-xs sm:backdrop-blur-md"
              onClick={onCloseFilterModal}
            >
              <motion.div
                variants={MODAL_PANEL_VARIANTS}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="glass-modal rounded-3xl w-full max-w-lg max-h-[85dvh] flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
            <div className="p-3.5 sm:p-4 border-b border-[#d5dec0] dark:border-[#2a3121] flex items-center justify-between gap-3 bg-[#f6f9f0]/80 dark:bg-[#11140e]/90">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-[#e3ead2] dark:bg-[#232a1a] text-[#35421f] dark:text-[#d8e4be] rounded-xl border border-[#b9c993] dark:border-[#55633a]/50">
                  <Filter className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#161a12] dark:text-[#f2f4ee]">
                    فیلتر پیشرفته جیمیل‌ها
                  </h3>
                  <p className="text-[10px] sm:text-[11px] text-[#5c664f] dark:text-[#9ea890]">
                    فیلتر بر اساس نوع اکانت، تگ‌ها، توضیحات و پسوند دامنه
                  </p>
                </div>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={onCloseFilterModal}
                className="p-1.5 text-[#5c664f] hover:text-[#161a12] dark:text-[#9ea890] dark:hover:text-[#f2f4ee] rounded-xl hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            <div className="p-3.5 sm:p-4 overflow-y-auto space-y-4 text-xs custom-scrollbar">
              {/* Account Type Filter (Moved from Header) */}
              <div className="space-y-2 pb-3 border-b border-[#d8e1c5]/70 dark:border-[#2c3322]">
                <label className="text-xs font-bold text-[#1d2414] dark:text-[#e6ece0] flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-[#5b6b33] dark:text-[#b5c689]" />
                  <span>نوع اکانت</span>
                </label>

                <div className="grid grid-cols-3 glass-surface-soft p-1 rounded-xl text-[11px] sm:text-xs gap-1">
                  <button
                    type="button"
                    onClick={() => onChangeAccountType('all')}
                    className={`relative px-2.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                      accountTypeFilter === 'all'
                        ? 'text-[#161a12] dark:text-[#f2f4ee]'
                        : 'text-[#5a654b] dark:text-[#9ea890] hover:text-[#161a12] dark:hover:text-[#f2f4ee]'
                    }`}
                  >
                    {accountTypeFilter === 'all' && (
                      <motion.span
                        layoutId="accountTypeFilterPill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 bg-white dark:bg-[#262d1e] rounded-lg shadow-xs border border-[#c5d1a9]/70 dark:border-[#55633a]/50"
                      />
                    )}
                    <span className="relative z-10">همه</span>
                    <span className="relative z-10 font-mono text-[10px] opacity-75 tabular-nums">
                      ({accounts.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeAccountType('master')}
                    className={`relative px-2.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                      accountTypeFilter === 'master'
                        ? 'text-[#283314] dark:text-[#e5edd2]'
                        : 'text-[#5a654b] dark:text-[#9ea890] hover:text-[#35411c] dark:hover:text-[#dce6c5]'
                    }`}
                  >
                    {accountTypeFilter === 'master' && (
                      <motion.span
                        layoutId="accountTypeFilterPill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 bg-[#e4ebd1] dark:bg-[#354022] rounded-lg shadow-xs"
                      />
                    )}
                    <Crown className="relative z-10 w-3 h-3 shrink-0" />
                    <span className="relative z-10">مستر</span>
                    <span className="relative z-10 font-mono text-[10px] opacity-80 tabular-nums">
                      ({accounts.filter((a) => a.type === 'master').length})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeAccountType('sub')}
                    className={`relative px-2.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                      accountTypeFilter === 'sub'
                        ? 'text-[#1f2e1d] dark:text-[#d5e4d2]'
                        : 'text-[#5a654b] dark:text-[#9ea890] hover:text-[#283825] dark:hover:text-[#c4d6c0]'
                    }`}
                  >
                    {accountTypeFilter === 'sub' && (
                      <motion.span
                        layoutId="accountTypeFilterPill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 bg-[#dce5da] dark:bg-[#222f20] rounded-lg shadow-xs"
                      />
                    )}
                    <GitBranch className="relative z-10 w-3 h-3 shrink-0" />
                    <span className="relative z-10">زیرمجموعه</span>
                    <span className="relative z-10 font-mono text-[10px] opacity-80 tabular-nums">
                      ({accounts.filter((a) => a.type === 'sub').length})
                    </span>
                  </button>
                </div>
              </div>

              {/* Tag Filter & Exclusion */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#1d2414] dark:text-[#e6ece0] flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-[#536334] dark:text-[#b5c689]" />
                    <span>فیلتر تگ‌ها</span>
                  </label>

                  <div className="flex items-center gap-0.5 glass-surface-soft p-0.5 rounded-lg text-[10px]">
                    <button
                      type="button"
                      onClick={() => onChangeTagMatchMode('any')}
                      className={`relative px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                        tagMatchMode === 'any'
                          ? 'text-[#1b230e] dark:text-white font-bold'
                          : 'text-[#5c664f] dark:text-[#9ea890]'
                      }`}
                    >
                      {tagMatchMode === 'any' && (
                        <motion.span
                          layoutId="tagMatchModePill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 bg-[#d6e0bd] dark:bg-[#5e6e3e]/50 rounded-md"
                        />
                      )}
                      <span className="relative z-10">یا (OR)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeTagMatchMode('all')}
                      className={`relative px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                        tagMatchMode === 'all'
                          ? 'text-[#1b230e] dark:text-white font-bold'
                          : 'text-[#5c664f] dark:text-[#9ea890]'
                      }`}
                    >
                      {tagMatchMode === 'all' && (
                        <motion.span
                          layoutId="tagMatchModePill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 bg-[#d6e0bd] dark:bg-[#5e6e3e]/50 rounded-md"
                        />
                      )}
                      <span className="relative z-10">و (AND)</span>
                    </button>
                  </div>
                </div>

                {folders.length === 0 ? (
                  <p className="text-[11px] text-[#68725b] dark:text-[#8d9780]">
                    تگی ایجاد نشده است.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 xs:grid-cols-2 gap-1.5">
                    {folders.map((folder) => {
                      const isSelected = selectedFolderIds.includes(folder.id);
                      const isExcluded = excludedFolderIds.includes(folder.id);
                      const count = accounts.filter((a) => a.folderIds?.includes(folder.id)).length;

                      return (
                        <div
                          key={folder.id}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-between gap-1.5 ${
                            isExcluded
                              ? 'bg-rose-100/90 dark:bg-rose-950/60 text-rose-950 dark:text-rose-100 border-rose-300/80 dark:border-rose-400/35'
                              : isSelected
                              ? 'bg-[#e3ead2] dark:bg-[#2b341e] text-[#1d250f] dark:text-[#e6eed6] border-[#adc086] dark:border-[#6e7e4d]'
                              : 'bg-white/85 dark:bg-[#171b13] text-[#263016] dark:text-[#d5dec8] border-[#cfd9b8]/70 dark:border-[#323a27]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onToggleFolderSelection(folder.id)}
                            className="flex items-center gap-1.5 cursor-pointer flex-1 min-w-0 text-right"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: getFolderColorHex(folder.color) }}
                            />
                            <span className={`truncate ${isExcluded ? 'line-through opacity-80' : ''}`}>
                              {folder.name}
                            </span>
                            <span className="text-[10px] font-mono text-[#68725b] dark:text-[#8d9780] shrink-0 tabular-nums">
                              ({count})
                            </span>
                          </button>

                          <label
                            className={`flex items-center gap-1 cursor-pointer shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-md border transition-all ${
                              isExcluded
                                ? 'bg-rose-300/85 dark:bg-rose-500/40 text-rose-950 dark:text-white border-rose-300 dark:border-rose-300/40'
                                : 'bg-[#f6f8f1] dark:bg-[#22281c] text-[#555f49] dark:text-[#a8b29b] border-[#cfd9b8]/80 dark:border-[#37402b]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isExcluded}
                              onChange={(e) => onToggleExcludeFolder(folder.id, e.target.checked)}
                              className="sr-only"
                            />
                            <span>حذف</span>
                          </label>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Domain Filter */}
              <div className="space-y-1.5 pt-3 border-t border-[#d8e1c5]/70 dark:border-[#2c3322]">
                <label className="text-xs font-bold text-[#1d2414] dark:text-[#e6ece0] flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#496337] dark:text-[#b2cc9a]" />
                  <span>پسوند دامنه ایمیل</span>
                </label>

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {availableDomains.map((domain) => {
                    const isSelected = selectedDomains.includes(domain);
                    const domainCount = accounts.filter((a) =>
                      a.email?.toLowerCase().endsWith(domain)
                    ).length;

                    return (
                      <button
                        key={domain}
                        type="button"
                        onClick={() => onToggleDomainSelection(domain)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-[#dce7c5] dark:bg-[#526234]/45 text-[#1b230e] dark:text-[#e7efd5] border-[#99ab73] dark:border-[#8fa368]/45'
                            : 'bg-white/85 dark:bg-[#171b13] text-[#263016] dark:text-[#d5dec8] border-[#cfd9b8]/70 dark:border-[#323a27]'
                        }`}
                      >
                        <span dir="ltr">{domain}</span>
                        <span className="text-[10px] opacity-80 tabular-nums">({domainCount})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tag Note Search */}
              <div className="space-y-1.5 pt-3 border-t border-[#d8e1c5]/70 dark:border-[#2c3322]">
                <label className="text-xs font-bold text-[#1d2414] dark:text-[#e6ece0] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#66733b] dark:text-[#c5d499]" />
                  <span>جستجو در توضیحات تگ‌ها</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={noteFolderIdFilter}
                    onChange={(e) => onChangeNoteFolderIdFilter(e.target.value)}
                    className="w-full px-2.5 py-2 glass-input rounded-xl text-xs font-semibold text-[#161a12] dark:text-[#f2f4ee] focus:outline-none"
                  >
                    <option value="all" className="bg-white dark:bg-[#10130d]">همه تگ‌ها</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id} className="bg-white dark:bg-[#10130d]">
                        تگ {f.name}
                      </option>
                    ))}
                  </select>

                  <div className="sm:col-span-2 relative">
                    <input
                      type="text"
                      value={noteTextQuery}
                      onChange={(e) => onChangeNoteTextQuery(e.target.value)}
                      placeholder="متن داخل توضیحات تگ..."
                      className="w-full pl-7 pr-3 py-2 glass-input rounded-xl text-xs text-[#161a12] dark:text-[#f2f4ee] focus:outline-none"
                    />
                    {noteTextQuery ? (
                      <button
                        type="button"
                        onClick={() => onChangeNoteTextQuery('')}
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-[#6b755e]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6b755e]" />
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3 bg-[#f6f9f0]/80 dark:bg-[#11140e]/90 border-t border-[#d5dec0] dark:border-[#2a3121] flex items-center justify-between">
              {activeFiltersCount > 0 ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={onResetFilters}
                  className="px-3 py-1.5 text-xs font-bold text-rose-900 dark:text-rose-200 bg-rose-100 dark:bg-rose-950/60 border border-rose-300/70 dark:border-rose-400/30 rounded-xl flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>حذف فیلترها</span>
                </motion.button>
              ) : (
                <div />
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={onCloseFilterModal}
                className="px-5 py-1.5 olive-cta font-bold text-xs rounded-xl cursor-pointer shadow-xs"
              >
                اعمال و بستن
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Main Content Area */}
      {filteredAccounts.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
          className="text-center py-12 glass-surface rounded-2xl p-5"
        >
          <motion.div
            initial={{ scale: 0.7 }}
            animate={{ scale: 1 }}
            transition={SPRING_BOUNCY}
            className="inline-block"
          >
            <Mail className="w-10 h-10 text-[#6e7e4d] dark:text-[#b5c689] mx-auto mb-2.5" />
          </motion.div>
          <h3 className="text-sm font-bold text-[#161a12] dark:text-[#f2f4ee]">
            {isSearchActive || isFilterActive
              ? 'هیچ جیمیلی مطابق با جستجو یا فیلتر یافت نشد'
              : 'هنوز هیچ جیمیلی ثبت نشده است'}
          </h3>
          <p className="text-xs text-[#555f49] dark:text-[#a6b09a] mt-1 max-w-md mx-auto">
            {isSearchActive || isFilterActive
              ? 'فیلترهای انتخابی را تغییر دهید یا عبارت دیگری را جستجو کنید.'
              : 'برای شروع مدیریت اکانت‌ها، اولین جیمیل خود را اضافه کنید.'}
          </p>
          {isFilterActive ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onResetFilters}
              className="mt-3.5 px-4 py-2 text-xs font-bold olive-cta rounded-xl cursor-pointer shadow-xs"
            >
              پاکسازی فیلترها
            </motion.button>
          ) : (
            onOpenAddAccountModal && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onOpenAddAccountModal()}
                className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold olive-cta rounded-xl cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن اولین جیمیل</span>
              </motion.button>
            )
          )}
        </motion.div>
      ) : (
        <div className="space-y-3 sm:space-y-4">
          {/* Master Groups Section Header with Collapse/Expand All */}
          {mastersWithSubs.length > 0 && (
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#3f4b2b] dark:text-[#b8c69f]">
                <Crown className="w-3.5 h-3.5 text-[#5b6b33] dark:text-[#b5c689]" />
                <span className="tabular-nums">گروه‌های مستر ({masterGroups.length})</span>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={toggleAllMastersCollapse}
                className="h-7 px-2.5 rounded-xl text-[11px] font-bold bg-white/95 dark:bg-[#141810] hover:bg-[#edf2e1] dark:hover:bg-[#22291b] text-[#263016] dark:text-[#dde5cf] border border-[#c9d4b0]/85 dark:border-[#343d29] transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-2xs"
              >
                <ChevronsUpDown className="w-3 h-3 text-[#536334] dark:text-[#b5c689] shrink-0" />
                <span>{areAllMastersCollapsed ? 'باز کردن همه' : 'بستن همه'}</span>
              </motion.button>
            </div>
          )}

          {/* Master Groups */}
          {masterGroups.map(({ master, subs }, groupIdx) => {
            const isCollapsed = Boolean(collapsedMasters[master.id]);

            return (
              <motion.div
                key={master.id}
                custom={groupIdx}
                variants={CARD_ITEM_VARIANTS}
                initial="hidden"
                animate="visible"
                className="space-y-2"
              >
                {/* Master Card */}
                {renderAccountCard(master, {
                  subsCount: subs.length,
                  isCollapsed,
                  onToggleSubs: () => toggleMasterCollapse(master.id),
                })}

                {/* Connected Sub-Accounts (Animated Collapse + Clean Horizontal Scroll Strip) */}
                <AnimatePresence initial={false}>
                  {!isCollapsed && subs.length > 0 && (
                    <motion.div
                      key={`subs-${master.id}`}
                      variants={COLLAPSE_VARIANTS}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="pr-2.5 sm:pr-4 border-r-2 border-[#a7b980]/80 dark:border-[#6f804d]/50"
                    >
                      <div className="flex items-stretch gap-2.5 overflow-x-auto overscroll-x-contain py-1 px-0.5 pb-2.5 custom-scrollbar touch-scroll snap-x snap-mandatory">
                        {subs.map((sub, subIdx) => (
                          <motion.div
                            key={sub.id}
                            custom={subIdx}
                            variants={CARD_ITEM_VARIANTS}
                            initial="hidden"
                            animate="visible"
                            className={`${
                              subs.length === 1
                                ? 'w-full sm:w-[340px] lg:w-[370px]'
                                : 'w-[calc(100%-18px)] sm:w-[340px] lg:w-[370px]'
                            } shrink-0 min-w-0 snap-start`}
                          >
                            {renderAccountCard(sub, {
                              isSubCard: true,
                              parentMaster: master,
                            })}
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}

          {/* Standalone / Filtered Sub-Accounts (Clean Horizontal Scroll Strip) */}
          {standaloneSubs.length > 0 && (
            <div className="space-y-2">
              {masterGroups.length > 0 && (
                <div className="flex items-center gap-1.5 px-1 text-xs font-bold text-[#2b341d] dark:text-[#cfd9bf]">
                  <GitBranch className="w-3.5 h-3.5 text-[#4c5c30] dark:text-[#b5c689]" />
                  <span className="tabular-nums">اکانت‌های زیرمجموعه ({standaloneSubs.length}):</span>
                </div>
              )}

              <div className="flex items-stretch gap-2.5 overflow-x-auto overscroll-x-contain py-1 px-0.5 pb-2.5 custom-scrollbar touch-scroll snap-x snap-mandatory">
                {standaloneSubs.map((sub, idx) => {
                  const parentMaster = accounts.find((a) => a.id === sub.masterAccountId);
                  return (
                    <motion.div
                      key={sub.id}
                      custom={idx}
                      variants={CARD_ITEM_VARIANTS}
                      initial="hidden"
                      animate="visible"
                      className={`${
                        standaloneSubs.length === 1
                          ? 'w-full sm:w-[340px] lg:w-[370px]'
                          : 'w-[calc(100%-18px)] sm:w-[340px] lg:w-[370px]'
                      } shrink-0 min-w-0 snap-start`}
                    >
                      {renderAccountCard(sub, {
                        isSubCard: false,
                        parentMaster,
                      })}
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
