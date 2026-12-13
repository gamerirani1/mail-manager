import React, { useState } from 'react';
import { Folder, GmailAccount, getNonEmptyFolderNoteItems } from '../types';
import { getFolderTheme } from '../utils/folderColors';
import {
  FolderOpen,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckSquare,
  X,
  Tag,
  ArrowRight,
  Copy,
  ChevronLeft,
  Check,
  Mail,
  FileText,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_PANEL_VARIANTS,
  CARD_ITEM_VARIANTS,
  SPRING_BOUNCY,
  EASE_OUT_EXPO,
} from '../utils/motion';

interface TagsManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  folders: Folder[];
  accounts: GmailAccount[];
  onOpenAddFolderModal: () => void;
  onEditFolder: (folder: Folder) => void;
  onDeleteFolder: (folderId: string) => void;
  onOpenBatchAssignModal: () => void;
  onCopyToClipboard?: (text: string, label: string) => void;
  onOpenFolderNote?: (account: GmailAccount, folder: Folder) => void;
}

export const TagsManagementModal: React.FC<TagsManagementModalProps> = ({
  isOpen,
  onClose,
  folders,
  accounts,
  onOpenAddFolderModal,
  onEditFolder,
  onDeleteFolder,
  onOpenBatchAssignModal,
  onCopyToClipboard,
  onOpenFolderNote,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [accountSearchQuery, setAccountSearchQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedFolder = folders.find((f) => f.id === selectedFolderId);

  const handleCopy = (text: string, key: string, label: string) => {
    if (onCopyToClipboard) {
      onCopyToClipboard(text, label);
    } else {
      navigator.clipboard.writeText(text);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const filteredFolders = folders.filter((f) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      f.name.toLowerCase().includes(q) ||
      (f.description && f.description.toLowerCase().includes(q))
    );
  });

  const folderAccounts = selectedFolder
    ? accounts.filter((a) => a.folderIds.includes(selectedFolder.id))
    : [];

  const filteredFolderAccounts = folderAccounts.filter((a) => {
    if (!accountSearchQuery.trim()) return true;
    const q = accountSearchQuery.toLowerCase();
    const fn = selectedFolder ? a.folderNotes?.[selectedFolder.id] : undefined;
    const noteList = getNonEmptyFolderNoteItems(fn);
    return (
      a.email.toLowerCase().includes(q) ||
      (a.recoveryEmail && a.recoveryEmail.toLowerCase().includes(q)) ||
      (a.notes && a.notes.toLowerCase().includes(q)) ||
      noteList.some((item) => item.toLowerCase().includes(q))
    );
  });

  const handleCopyAllEmails = () => {
    if (folderAccounts.length === 0) return;
    const emailsList = folderAccounts.map((a) => a.email).join('\n');
    handleCopy(
      emailsList,
      `all-${selectedFolderId}`,
      `ایمیل‌های تگ ${selectedFolder?.name}`
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="tags-management-backdrop"
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/25 dark:bg-black/75 backdrop-blur-md"
        >
          <motion.div
            key="tags-management-panel"
            variants={MODAL_PANEL_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[90vh] glass-modal rounded-3xl overflow-hidden flex flex-col my-auto"
          >
          {/* Header */}
          <div className="p-4 sm:p-5 bg-[#f6f9f0]/80 dark:bg-[#11140e]/90 border-b border-[#d5dec0] dark:border-[#2a3121] flex items-center justify-between shrink-0">
            {selectedFolder ? (
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFolderId(null);
                    setAccountSearchQuery('');
                  }}
                  className="p-2 glass-surface-soft hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] text-[#263016] dark:text-[#dde5cf] rounded-xl transition-all cursor-pointer shrink-0"
                  title="بازگشت به لیست تگ‌ها"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-3.5 h-3.5 rounded-full shrink-0 ${
                      getFolderTheme(selectedFolder.color).bg
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-[#161a12] dark:text-[#f2f4ee] truncate">
                        {selectedFolder.name}
                      </h2>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold border shrink-0 tabular-nums ${
                          getFolderTheme(selectedFolder.color).badge
                        }`}
                      >
                        {folderAccounts.length} جیمیل
                      </span>
                    </div>
                    {selectedFolder.description && (
                      <p className="text-xs text-[#555f49] dark:text-[#a6b09a] truncate">
                        {selectedFolder.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-[#e3ead2] dark:bg-[#232a1a] text-[#35421f] dark:text-[#d8e4be] border border-[#b9c993] dark:border-[#55633a]/50">
                  <FolderOpen className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-[#161a12] dark:text-[#f2f4ee]">
                      تگ‌ها و دسته‌بندی‌ها
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#e3ead2] dark:bg-[#2b341e] text-[#293416] dark:text-[#dce6c5] border border-[#b7c790] dark:border-[#5b6a3b] tabular-nums">
                      {folders.length} تگ
                    </span>
                  </div>
                  <p className="text-xs text-[#555f49] dark:text-[#a6b09a] mt-0.5">
                    برای مشاهده جیمیل‌ها روی تگ موردنظر کلیک کنید
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 shrink-0">
              {selectedFolder ? (
                <div className="flex items-center gap-1.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => onEditFolder(selectedFolder)}
                    className="p-2 glass-surface-soft hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] text-[#263016] dark:text-[#dde5cf] rounded-xl transition-colors cursor-pointer"
                    title="ویرایش این تگ"
                  >
                    <Edit2 className="w-4 h-4 text-[#536334] dark:text-[#b5c689]" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => {
                      onDeleteFolder(selectedFolder.id);
                      setSelectedFolderId(null);
                    }}
                    className="p-2 bg-rose-100/85 dark:bg-rose-950/60 hover:bg-rose-200/90 dark:hover:bg-rose-900/75 border border-rose-300/80 dark:border-rose-400/30 text-rose-800 dark:text-rose-200 rounded-xl transition-colors cursor-pointer"
                    title="حذف این تگ"
                  >
                    <Trash2 className="w-4 h-4" />
                  </motion.button>
                </div>
              ) : (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={onOpenAddFolderModal}
                  className="flex items-center gap-1.5 px-3 py-1.5 olive-cta font-bold rounded-xl text-xs transition-all shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden xs:inline">تگ جدید</span>
                </motion.button>
              )}

              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="p-2 text-[#5c664f] dark:text-[#9ea890] hover:text-[#161a12] dark:hover:text-white hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>
          </div>

          {/* Sub Bar */}
          <div className="p-3 sm:px-5 bg-[#f9fbf5]/75 dark:bg-[#0d100a]/85 border-b border-[#d8e1c5]/70 dark:border-[#2a3121] flex flex-col xs:flex-row items-center justify-between gap-2.5 shrink-0">
            {selectedFolder ? (
              <>
                <div className="relative w-full xs:w-64">
                  <Search className="w-3.5 h-3.5 text-[#6b755e] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={accountSearchQuery}
                    onChange={(e) => setAccountSearchQuery(e.target.value)}
                    placeholder="جستجو در جیمیل‌های این تگ..."
                    className="w-full pr-8 pl-3 py-1.5 glass-input rounded-xl text-xs text-[#161a12] dark:text-[#f2f4ee] placeholder-[#79836c] dark:placeholder-[#7d8671] focus:outline-none"
                  />
                </div>

                {folderAccounts.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCopyAllEmails}
                    className="w-full xs:w-auto mr-auto flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#e5ecd5] dark:bg-[#2b341e] hover:bg-[#d8e3bf] dark:hover:bg-[#3a4628] text-[#222b13] dark:text-[#e4ecd2] border border-[#b5c68e] dark:border-[#5e6e3e] rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
                  >
                    {copiedKey === `all-${selectedFolderId}` ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#3d5622] dark:text-[#c7da9f]" />
                        <span>کپی شد!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#536334] dark:text-[#b5c689]" />
                        <span className="tabular-nums">کپی همه ایمیل‌ها ({folderAccounts.length})</span>
                      </>
                    )}
                  </button>
                )}
              </>
            ) : (
              <>
                <div className="relative w-full xs:w-64">
                  <Search className="w-3.5 h-3.5 text-[#6b755e] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="جستجوی نام تگ..."
                    className="w-full pr-8 pl-3 py-1.5 glass-input rounded-xl text-xs text-[#161a12] dark:text-[#f2f4ee] placeholder-[#79836c] dark:placeholder-[#7d8671] focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={onOpenBatchAssignModal}
                  className="w-full xs:w-auto mr-auto flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#e5ecd5] dark:bg-[#2b341e] hover:bg-[#d8e3bf] dark:hover:bg-[#3a4628] text-[#222b13] dark:text-[#e4ecd2] border border-[#b5c68e] dark:border-[#5e6e3e] rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-[#495a2c] dark:text-[#b5c689]" />
                  <span>تخصیص جیمیل‌ها به تگ‌ها</span>
                </button>
              </>
            )}
          </div>

          {/* Modal Body */}
          <div className="p-3.5 sm:p-5 overflow-y-auto custom-scrollbar flex-1 space-y-2.5 min-h-[260px] max-h-[55vh]">
            <AnimatePresence mode="wait">
              {selectedFolder ? (
                <motion.div
                  key={`folder-detail-${selectedFolder.id}`}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0, transition: { duration: 0.2, ease: EASE_OUT_EXPO } }}
                  exit={{ opacity: 0, x: 12, transition: { duration: 0.14 } }}
                >
                  {filteredFolderAccounts.length === 0 ? (
                    <div className="text-center py-10 px-4 glass-surface-soft rounded-2xl border-dashed">
                      <Mail className="w-10 h-10 text-[#6b755e]/70 mx-auto mb-2.5" />
                      <p className="text-xs font-bold text-[#161a12] dark:text-[#f2f4ee]">
                        {accountSearchQuery
                          ? 'ایمیلی با این مشخصات یافت نشد'
                          : 'هیچ ایمیلی به این تگ اختصاص نیافته است'}
                      </p>
                      <p className="text-[11px] text-[#555f49] dark:text-[#a6b09a] mt-1">
                        می‌توانید با استفاده از دکمه «تخصیص جیمیل‌ها» حساب‌ها را به این تگ متصل کنید.
                      </p>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={onOpenBatchAssignModal}
                        className="mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 olive-cta font-bold rounded-xl text-xs transition-all shadow-2xs cursor-pointer"
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        <span>تخصیص جیمیل‌ها به تگ</span>
                      </motion.button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filteredFolderAccounts.map((account, idx) => {
                        const fn = selectedFolder ? account.folderNotes?.[selectedFolder.id] : undefined;

                        const noteItems: { key: string; value: string; label?: string }[] = [];
                        getNonEmptyFolderNoteItems(fn).forEach((val, i) => {
                          noteItems.push({ key: `fn-${i}-${account.id}`, value: val });
                        });
                        if (account.notes?.trim()) noteItems.push({ key: `an-${account.id}`, value: account.notes });

                        return (
                          <motion.div
                            key={account.id}
                            custom={idx}
                            variants={CARD_ITEM_VARIANTS}
                            initial="hidden"
                            animate="visible"
                            className="glass-surface-soft hover:bg-[#eff4e4] dark:hover:bg-[#1a2014] rounded-xl p-3 transition-all space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#161a12] dark:text-[#f2f4ee] font-mono dir-ltr select-all truncate">
                                {account.email}
                              </span>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {/* Copy Email Button */}
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.92 }}
                                  onClick={() =>
                                    handleCopy(
                                      account.email,
                                      `email-${account.id}`,
                                      'ایمیل'
                                    )
                                  }
                                  className="flex items-center gap-1 px-2.5 py-1 glass-surface-soft hover:bg-[#e5ecd5] dark:hover:bg-[#232b1b] text-[#222918] dark:text-[#e6ecd8] rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                                  title="کپی آدرس ایمیل"
                                >
                                  {copiedKey === `email-${account.id}` ? (
                                    <motion.span
                                      key="copied"
                                      initial={{ scale: 0.7 }}
                                      animate={{ scale: 1 }}
                                      transition={SPRING_BOUNCY}
                                      className="flex items-center gap-1"
                                    >
                                      <Check className="w-3 h-3 text-[#3d5622] dark:text-[#c7da9f]" />
                                      <span className="text-[#3d5622] dark:text-[#c7da9f]">کپی شد</span>
                                    </motion.span>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3 text-[#657153]" />
                                      <span>کپی ایمیل</span>
                                    </>
                                  )}
                                </motion.button>

                                {/* Add/Edit Note Button */}
                                {onOpenFolderNote && selectedFolder && (
                                  <motion.button
                                    type="button"
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => onOpenFolderNote(account, selectedFolder)}
                                    className="p-1.5 glass-surface-soft hover:bg-[#e5ecd5] dark:hover:bg-[#232b1b] text-[#4a553c] dark:text-[#c9d3ba] rounded-lg transition-colors cursor-pointer"
                                    title={noteItems.length > 0 ? 'ویرایش توضیحات این تگ' : 'افزودن توضیحات به این تگ'}
                                  >
                                    <FileText className="w-3.5 h-3.5 text-[#5c664f] dark:text-[#b4bea6] hover:text-[#445326] dark:hover:text-[#c5d4a0]" />
                                  </motion.button>
                                )}
                              </div>
                            </div>

                            {/* Display Note text items - Click directly on any item to copy */}
                            {noteItems.length > 0 && (
                              <div className="pt-2 border-t border-[#d8e1c5]/70 dark:border-[#2c3322] flex flex-wrap gap-1.5 items-center">
                                {noteItems.map((item) => {
                                  const isCopied = copiedKey === item.key;
                                  return (
                                    <motion.button
                                      key={item.key}
                                      type="button"
                                      whileTap={{ scale: 0.95 }}
                                      onClick={() => handleCopy(item.value, item.key, 'توضیحات')}
                                      className={`group flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all text-right cursor-pointer max-w-full ${
                                        isCopied
                                          ? 'bg-[#dce7c5] dark:bg-[#4e5d33]/55 text-[#1d270e] dark:text-[#e7efd5] border border-[#9eb078] dark:border-[#8fa368]/50'
                                          : 'glass-surface-soft hover:bg-[#e5ecd5] dark:hover:bg-[#232b1b] text-[#222918] dark:text-[#dde4d1]'
                                      }`}
                                      title="برای کپی کلیک کنید"
                                    >
                                      {isCopied ? (
                                        <Check className="w-3.5 h-3.5 text-[#3d5622] dark:text-[#c7da9f] shrink-0" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5 text-[#7a846c] group-hover:text-[#4c5b31] dark:group-hover:text-[#c5d4a0] shrink-0" />
                                      )}
                                      <span className="break-all text-right leading-relaxed font-sans">
                                        {item.value}
                                      </span>
                                      {isCopied && (
                                        <span className="text-[10px] font-bold text-[#3d5622] dark:text-[#c7da9f] shrink-0 mr-1">
                                          کپی شد
                                        </span>
                                      )}
                                    </motion.button>
                                  );
                                })}
                              </div>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="all-tags-grid"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0, transition: { duration: 0.2, ease: EASE_OUT_EXPO } }}
                  exit={{ opacity: 0, x: -12, transition: { duration: 0.14 } }}
                >
                  {filteredFolders.length === 0 ? (
                    <div className="text-center py-10 px-4 glass-surface-soft rounded-2xl border-dashed">
                      <Tag className="w-10 h-10 text-[#6b755e]/70 mx-auto mb-2.5" />
                      <p className="text-xs font-bold text-[#161a12] dark:text-[#f2f4ee]">
                        {searchQuery ? 'تگی با این نام پیدا نشد' : 'هیچ تگی ایجاد نشده است'}
                      </p>
                      <p className="text-[11px] text-[#555f49] dark:text-[#a6b09a] mt-1">
                        می‌توانید با زدن دکمه «تگ جدید» اولین دسته‌بندی را ایجاد کنید.
                      </p>
                      {!searchQuery && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={onOpenAddFolderModal}
                          className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 olive-cta font-bold rounded-xl text-xs transition-all shadow-2xs cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>ایجاد تگ جدید</span>
                        </motion.button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {filteredFolders.map((folder, idx) => {
                        const theme = getFolderTheme(folder.color);
                        const linkedAccountsCount = accounts.filter((a) =>
                          a.folderIds.includes(folder.id)
                        ).length;

                        return (
                          <motion.div
                            key={folder.id}
                            custom={idx}
                            variants={CARD_ITEM_VARIANTS}
                            initial="hidden"
                            animate="visible"
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.985 }}
                            onClick={() => setSelectedFolderId(folder.id)}
                            className="group glass-surface-soft hover:bg-[#eff4e4] dark:hover:bg-[#1a2014] hover:border-[#9eb078] dark:hover:border-[#6e7e4d] rounded-2xl p-3.5 transition-all shadow-2xs hover:shadow-md flex flex-col justify-between gap-3 cursor-pointer"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`w-3 h-3 rounded-full ${theme.bg} shrink-0 ring-2 ${theme.ring}/30`}
                                  />
                                  <h3 className="text-xs font-bold text-[#161a12] dark:text-[#f2f4ee] group-hover:text-[#445326] dark:group-hover:text-[#c7d79f] transition-colors truncate">
                                    {folder.name}
                                  </h3>
                                </div>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 tabular-nums ${theme.badge}`}
                                >
                                  {linkedAccountsCount} جیمیل
                                </span>
                              </div>

                              {folder.description && (
                                <p className="text-[11px] text-[#555f49] dark:text-[#a6b09a] line-clamp-2 leading-relaxed pl-5">
                                  {folder.description}
                                </p>
                              )}
                            </div>

                            <div className="pt-2 border-t border-[#d8e1c5]/70 dark:border-[#2c3322] flex items-center justify-between">
                              <span className="text-[11px] font-bold text-[#445326] dark:text-[#c2d29d] flex items-center gap-1 group-hover:underline">
                                <span>مشاهده جیمیل‌ها</span>
                                <ChevronLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
                              </span>

                              <div
                                className="flex items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.88 }}
                                  onClick={() => onEditFolder(folder)}
                                  className="p-1.5 glass-surface-soft hover:bg-[#e5ecd5] dark:hover:bg-[#232b1b] text-[#263016] dark:text-[#dde5cf] rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                                  title="ویرایش تگ"
                                >
                                  <Edit2 className="w-3 h-3 text-[#536334] dark:text-[#b5c689]" />
                                </motion.button>

                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.88 }}
                                  onClick={() => onDeleteFolder(folder.id)}
                                  className="p-1.5 bg-rose-100/85 dark:bg-rose-950/60 hover:bg-rose-200/90 dark:hover:bg-rose-900/75 text-rose-800 dark:text-rose-200 border border-rose-300/75 dark:border-rose-400/30 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                                  title="حذف تگ"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </motion.button>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer */}
          <div className="p-3.5 px-5 bg-[#f6f9f0]/80 dark:bg-[#11140e]/90 border-t border-[#d5dec0] dark:border-[#2a3121] flex items-center justify-between text-xs text-[#555f49] dark:text-[#a6b09a] shrink-0">
            {selectedFolder ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setSelectedFolderId(null);
                  setAccountSearchQuery('');
                }}
                className="flex items-center gap-1 text-[#263016] dark:text-[#dde5cf] font-bold hover:text-[#161a12] dark:hover:text-white cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>بازگشت به لیست همه تگ‌ها</span>
              </motion.button>
            ) : (
              <span className="tabular-nums">مجموع تگ‌ها: {folders.length}</span>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onClose}
              className="px-4 py-1.5 glass-surface-soft hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] text-[#222918] dark:text-[#e6ecd8] font-bold rounded-xl transition-colors cursor-pointer"
            >
              بستن
            </motion.button>
          </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
