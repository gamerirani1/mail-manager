import React, { useState } from 'react';
import { GmailAccount, Folder, FolderNote, getFolderNoteItems, createFolderNote } from '../types';
import { Folder as FolderIcon, X, Check, Plus, FileText, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_PANEL_VARIANTS,
  COLLAPSE_VARIANTS,
  SPRING_BOUNCY,
} from '../utils/motion';

interface AssignFolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: GmailAccount | null;
  folders: Folder[];
  onSaveFolders: (
    accountId: string,
    folderIds: string[],
    folderNotes?: Record<string, FolderNote>
  ) => void;
  onOpenAddFolderModal: () => void;
}

export const AssignFolderModal: React.FC<AssignFolderModalProps> = ({
  isOpen,
  onClose,
  account,
  folders,
  onSaveFolders,
  onOpenAddFolderModal,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(account?.folderIds || []);
  const [folderNotes, setFolderNotes] = useState<Record<string, FolderNote>>(
    account?.folderNotes || {}
  );

  React.useEffect(() => {
    if (isOpen && account) {
      setSelectedIds(account.folderIds || []);
      setFolderNotes(account.folderNotes || {});
    }
  }, [isOpen, account]);

  const toggleFolder = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((f) => f !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const getEditableItems = (folderId: string): string[] => {
    const existing = getFolderNoteItems(folderNotes[folderId]);
    return existing.length > 0 ? existing : [''];
  };

  const handleNoteItemChange = (folderId: string, idx: number, value: string) => {
    setFolderNotes((prev) => {
      const current = getEditableItems(folderId);
      const updated = current.map((item, i) => (i === idx ? value : item));
      return {
        ...prev,
        [folderId]: { items: updated },
      };
    });
  };

  const handleAddNoteItem = (folderId: string) => {
    setFolderNotes((prev) => {
      const current = getEditableItems(folderId);
      return {
        ...prev,
        [folderId]: { items: [...current, ''] },
      };
    });
  };

  const handleRemoveNoteItem = (folderId: string, idx: number) => {
    setFolderNotes((prev) => {
      const current = getEditableItems(folderId);
      const next = current.filter((_, i) => i !== idx);
      return {
        ...prev,
        [folderId]: { items: next.length > 0 ? next : [''] },
      };
    });
  };

  const handleSave = () => {
    if (!account) return;
    const normalized: Record<string, FolderNote> = {};
    for (const [fId, note] of Object.entries(folderNotes)) {
      normalized[fId] = createFolderNote(getFolderNoteItems(note));
    }
    onSaveFolders(account.id, selectedIds, normalized);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && account && (
        <motion.div
          key="assign-folder-backdrop"
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/25 dark:bg-black/75 backdrop-blur-md"
        >
          <motion.div
            key="assign-folder-panel"
            variants={MODAL_PANEL_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[92vh] sm:max-h-[88vh] glass-modal rounded-3xl overflow-hidden flex flex-col my-auto"
          >
            {/* Header */}
            <div className="p-4 sm:p-5 bg-[#f6f9f0]/80 dark:bg-[#11140e]/90 border-b border-[#d5dec0] dark:border-[#2a3121] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <motion.div
                  initial={{ scale: 0.85, rotate: -6 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={SPRING_BOUNCY}
                  className="p-2.5 rounded-xl bg-[#e3ead2] dark:bg-[#232a1a] text-[#35421f] dark:text-[#d8e4be] border border-[#b9c993] dark:border-[#55633a]/50"
                >
                  <FolderIcon className="w-5 h-5" />
                </motion.div>
                <div>
                  <h2 className="text-base font-bold text-[#161a12] dark:text-[#f2f4ee]">مدیریت تگ‌های جیمیل</h2>
                  <p className="text-xs text-[#445326] dark:text-[#b9cb92] font-mono dir-ltr truncate max-w-[220px]">
                    {account.email}
                  </p>
                </div>
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="p-1.5 text-[#5c664f] dark:text-[#9ea890] hover:text-[#161a12] dark:hover:text-white hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 space-y-4 text-xs sm:text-sm overflow-y-auto flex-1 custom-scrollbar">
              <p className="text-[#555f49] dark:text-[#a6b09a] text-xs">
                تگ‌هایی که می‌خواهید برای این جیمیل تنظیم شوند را انتخاب کنید و توضیحات مربوطه را وارد نمایید:
              </p>

              <div className="space-y-3">
                {folders.map((f) => {
                  const isSelected = selectedIds.includes(f.id);
                  const noteItems = getEditableItems(f.id);

                  return (
                    <div
                      key={f.id}
                      className={`rounded-2xl border transition-all ${
                        isSelected
                          ? 'bg-[#eff4e3] dark:bg-[#1a2113] border-[#a8ba81] dark:border-[#627441] shadow-xs'
                          : 'glass-surface-soft'
                      }`}
                    >
                      <motion.div
                        whileTap={{ scale: 0.99 }}
                        onClick={() => toggleFolder(f.id)}
                        className="cursor-pointer p-3 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2.5">
                          <FolderIcon className="w-4 h-4 text-[#516036] dark:text-[#b5c689]" />
                          <div>
                            <div className="font-bold text-xs sm:text-sm text-[#161a12] dark:text-[#f2f4ee]">
                              {f.name}
                            </div>
                            {f.description && (
                              <div className="text-[11px] text-[#555f49] dark:text-[#a6b09a] line-clamp-1">
                                {f.description}
                              </div>
                            )}
                          </div>
                        </div>

                        <div
                          className={`w-5 h-5 rounded-lg flex items-center justify-center border transition-all ${
                            isSelected
                              ? 'bg-[#657644] dark:bg-[#9db075] border-[#526234] dark:border-[#b5c689] text-white dark:text-[#080a06]'
                              : 'bg-white/90 dark:bg-[#161a12] border-[#c4d1a6] dark:border-[#3e4830]'
                          }`}
                        >
                          <AnimatePresence mode="wait">
                            {isSelected && (
                              <motion.span
                                key="checked-icon"
                                initial={{ scale: 0.4, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.4, opacity: 0 }}
                                transition={SPRING_BOUNCY}
                                className="flex items-center justify-center"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </div>
                      </motion.div>

                      {/* Unlimited Description Fields per selected folder */}
                      <AnimatePresence initial={false}>
                        {isSelected && (
                          <motion.div
                            key={`folder-notes-${f.id}`}
                            variants={COLLAPSE_VARIANTS}
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                          >
                            <div className="p-3 pt-2 border-t border-[#c7d3ac] dark:border-[#364028] mt-1 space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#242e13] dark:text-[#dce6c5]">
                                  <FileText className="w-3.5 h-3.5" />
                                  <span>توضیحات برای این تگ:</span>
                                </div>
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.94 }}
                                  onClick={() => handleAddNoteItem(f.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#dce5c6] dark:bg-[#3a4526] hover:bg-[#cedab1] dark:hover:bg-[#495730] text-[#1f2910] dark:text-[#e6eed6] rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>افزودن توضیح</span>
                                </motion.button>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                <AnimatePresence initial={false}>
                                  {noteItems.map((val, idx) => (
                                    <motion.div
                                      key={`${f.id}-note-${idx}`}
                                      initial={{ opacity: 0, scale: 0.96 }}
                                      animate={{ opacity: 1, scale: 1 }}
                                      exit={{ opacity: 0, scale: 0.94 }}
                                      transition={{ duration: 0.16 }}
                                    >
                                      <div className="flex items-center justify-between mb-1">
                                        <label className="block text-[10px] text-[#555f49] dark:text-[#a6b09a] font-semibold">
                                          توضیحات {idx + 1}:
                                        </label>
                                        <motion.button
                                          type="button"
                                          whileTap={{ scale: 0.85 }}
                                          onClick={() => handleRemoveNoteItem(f.id, idx)}
                                          className="text-[#6b755e] hover:text-rose-600 dark:hover:text-rose-300 p-0.5 rounded transition-colors cursor-pointer"
                                          title="حذف این توضیح"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </motion.button>
                                      </div>
                                      <input
                                        type="text"
                                        value={val}
                                        onChange={(e) => handleNoteItemChange(f.id, idx, e.target.value)}
                                        placeholder={`اطلاعات ${idx + 1}...`}
                                        className="w-full px-2.5 py-1.5 glass-input rounded-lg text-[#161a12] dark:text-[#f2f4ee] text-xs focus:outline-none"
                                      />
                                    </motion.div>
                                  ))}
                                </AnimatePresence>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  onClose();
                  onOpenAddFolderModal();
                }}
                className="w-full py-2 glass-surface-soft hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] text-[#263016] dark:text-[#dde5cf] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#516036] dark:text-[#b5c689]" />
                <span>ایجاد تگ جدید</span>
              </motion.button>
            </div>

            {/* Footer Actions */}
            <div className="p-4 sm:px-6 bg-[#f6f9f0]/80 dark:bg-[#11140e]/90 border-t border-[#d5dec0] dark:border-[#2a3121] flex items-center justify-end gap-3 shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onClose}
                className="px-4 py-2 glass-surface-soft hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] text-[#263016] dark:text-[#dde5cf] font-semibold rounded-xl text-xs transition-colors cursor-pointer"
              >
                انصراف
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={handleSave}
                className="px-5 py-2 olive-cta font-bold rounded-xl text-xs shadow-xs transition-all cursor-pointer"
              >
                بروزرسانی تگ‌ها
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
