import React, { useState, useEffect } from 'react';
import { Folder, GmailAccount, FolderNote, getNonEmptyFolderNoteItems, createFolderNote } from '../types';
import { Folder as FolderIcon, X, FileText, Save, Info, Plus, Trash2, Copy, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_PANEL_VARIANTS,
  SPRING_BOUNCY,
  EASE_OUT_EXPO,
} from '../utils/motion';

interface FolderNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: GmailAccount | null;
  folder: Folder | null;
  onSaveNotes: (accountId: string, folderId: string, notes: FolderNote) => void;
}

export const FolderNoteModal: React.FC<FolderNoteModalProps> = ({
  isOpen,
  onClose,
  account,
  folder,
  onSaveNotes,
}) => {
  const [items, setItems] = useState<string[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (account && folder) {
      const existing = getNonEmptyFolderNoteItems(account.folderNotes?.[folder.id]);
      setItems(existing);
      setIsEditing(false);
      setCopiedIdx(null);
    }
  }, [account, folder, isOpen]);

  const handleStartEditing = () => {
    if (items.length === 0) {
      setItems(['']);
    }
    setIsEditing(true);
  };

  const handleAddField = () => {
    setItems((prev) => [...prev, '']);
  };

  const handleChangeField = (index: number, value: string) => {
    setItems((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  };

  const handleRemoveField = (index: number) => {
    setItems((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      return next.length > 0 ? next : [''];
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!account || !folder) return;
    const noteObj = createFolderNote(items);
    onSaveNotes(account.id, folder.id, noteObj);
    setItems(noteObj.items || []);
    setIsEditing(false);
  };

  const handleCopyItem = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const nonEmptyItems = items.map((i) => i.trim()).filter(Boolean);
  const hasAnyNote = nonEmptyItems.length > 0;

  return (
    <AnimatePresence>
      {isOpen && account && folder && (
        <motion.div
          key="folder-note-backdrop"
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 dark:bg-black/75 backdrop-blur-md"
        >
          <motion.div
            key="folder-note-panel"
            variants={MODAL_PANEL_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[90vh] glass-modal rounded-3xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="p-5 bg-[#f6f9f0]/80 dark:bg-[#11140e]/90 border-b border-[#d5dec0] dark:border-[#2a3121] flex items-center justify-between shrink-0">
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
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-0.5 rounded-lg font-bold bg-[#dce5c6] dark:bg-[#2d371e] text-[#242e13] dark:text-[#dce6c5]">
                      {folder.name}
                    </span>
                    <h2 className="text-base font-bold text-[#161a12] dark:text-[#f2f4ee]">
                      اطلاعات جیمیل در تگ
                    </h2>
                  </div>
                  <p className="text-xs text-[#555f49] dark:text-[#a6b09a] font-mono dir-ltr mt-0.5 truncate max-w-[260px]">
                    {account.email} {account.alias ? `(${account.alias})` : ''}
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

            {/* Content */}
            <div className="p-5 overflow-y-auto flex-1 custom-scrollbar">
              <AnimatePresence mode="wait">
                {isEditing ? (
                  <motion.form
                    key="edit-mode"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE_OUT_EXPO } }}
                    exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
                    onSubmit={handleSave}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#263016] dark:text-[#dde5cf] flex items-center gap-1.5 tabular-nums">
                        <FileText className="w-4 h-4 text-[#536334] dark:text-[#b5c689]" />
                        ویرایش توضیحات این تگ ({items.length} مورد):
                      </span>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={handleAddField}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#e3ead2] dark:bg-[#2b341e] hover:bg-[#d5e0bb] dark:hover:bg-[#3a4628] text-[#222b13] dark:text-[#e6eed6] border border-[#b5c68e] dark:border-[#627441] rounded-xl text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>افزودن توضیح جدید</span>
                      </motion.button>
                    </div>

                    <div className="space-y-2.5 max-h-[45vh] overflow-y-auto pr-0.5 custom-scrollbar">
                      <AnimatePresence initial={false}>
                        {items.map((val, idx) => (
                          <motion.div
                            key={`edit-note-row-${idx}`}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{ duration: 0.16 }}
                            className="space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <label className="block text-[#555f49] dark:text-[#a6b09a] text-xs font-semibold">
                                توضیح {idx + 1}:
                              </label>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.85 }}
                                onClick={() => handleRemoveField(idx)}
                                className="p-1 text-[#6b755e] hover:text-rose-600 dark:hover:text-rose-300 rounded-lg transition-colors cursor-pointer"
                                title="حذف این توضیح"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </motion.button>
                            </div>
                            <input
                              type="text"
                              value={val}
                              onChange={(e) => handleChangeField(idx, e.target.value)}
                              placeholder={`متن توضیح ${idx + 1}...`}
                              className="w-full px-3.5 py-2.5 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] text-xs focus:outline-none"
                            />
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={handleAddField}
                      className="w-full py-2 border border-dashed border-[#a4b57c] dark:border-[#6c7c4b] hover:border-[#768851] bg-[#f1f5e7] dark:bg-[#161b11] hover:bg-[#e5ecd5] dark:hover:bg-[#1f2618] text-[#2d3818] dark:text-[#d5e0bf] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>افزودن توضیح بیشتر</span>
                    </motion.button>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#d8e1c5]/70 dark:border-[#2c3322]">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => {
                          const existing = getNonEmptyFolderNoteItems(account.folderNotes?.[folder.id]);
                          setItems(existing);
                          setIsEditing(false);
                        }}
                        className="px-3.5 py-2 glass-surface-soft hover:bg-[#e7eed7] dark:hover:bg-[#232a1a] text-[#263016] dark:text-[#dde5cf] rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        انصراف
                      </motion.button>
                      <motion.button
                        type="submit"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                        className="px-4 py-2 olive-cta font-bold rounded-xl text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>ذخیره تغییرات</span>
                      </motion.button>
                    </div>
                  </motion.form>
                ) : (
                  <motion.div
                    key="view-mode"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE_OUT_EXPO } }}
                    exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
                    className="space-y-4"
                  >
                    <div className="p-3 rounded-2xl bg-[#eef3e1] dark:bg-[#1a2013] border border-[#c3d0a4] dark:border-[#4c5b32] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-[#536334] dark:text-[#b5c689] shrink-0" />
                        <span className="text-xs font-semibold text-[#222b13] dark:text-[#e4ecd2] tabular-nums">
                          اطلاعات اختصاصی جیمیل در تگ «{folder.name}» ({nonEmptyItems.length} توضیح)
                        </span>
                      </div>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={handleStartEditing}
                        className="px-3 py-1 bg-white dark:bg-[#141810] hover:bg-[#e4ecd2] dark:hover:bg-[#232b1b] text-[#242e13] dark:text-[#dce6c5] border border-[#b7c790] dark:border-[#55633a] rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer shrink-0"
                      >
                        ویرایش / افزودن
                      </motion.button>
                    </div>

                    {hasAnyNote ? (
                      <div className="space-y-2 max-h-[45vh] overflow-y-auto pr-0.5 custom-scrollbar">
                        {nonEmptyItems.map((itemText, idx) => (
                          <motion.div
                            key={idx}
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.985 }}
                            onClick={() => handleCopyItem(itemText, idx)}
                            title="برای کپی کلیک کنید"
                            className="p-3 rounded-2xl glass-surface-soft hover:bg-[#ebf1de] dark:hover:bg-[#1f2618] flex items-center justify-between gap-2 cursor-pointer transition-colors group"
                          >
                            <p className="text-xs sm:text-sm text-[#161a12] dark:text-[#f2f4ee] font-medium whitespace-pre-wrap break-all">
                              {itemText}
                            </p>
                            <span className="shrink-0 text-[#6b755e] group-hover:text-[#4c5b31] dark:group-hover:text-[#c5d4a0]">
                              <AnimatePresence mode="wait">
                                {copiedIdx === idx ? (
                                  <motion.span
                                    key="copied-icon"
                                    initial={{ scale: 0.5 }}
                                    animate={{ scale: 1 }}
                                    exit={{ scale: 0.5 }}
                                    transition={SPRING_BOUNCY}
                                    className="flex"
                                  >
                                    <Check className="w-4 h-4 text-[#3d5622] dark:text-[#c7da9f]" />
                                  </motion.span>
                                ) : (
                                  <motion.span
                                    key="copy-icon"
                                    initial={{ opacity: 0.7 }}
                                    animate={{ opacity: 1 }}
                                    className="flex"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </motion.span>
                                )}
                              </AnimatePresence>
                            </span>
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 px-4 glass-surface-soft rounded-2xl border-dashed text-[#555f49] dark:text-[#a6b09a] text-xs">
                        توضیحاتی برای این تگ ثبت نشده است.
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={handleStartEditing}
                          className="inline-flex items-center gap-1 mx-auto mt-2 text-[#445326] dark:text-[#c5d4a0] font-bold hover:underline cursor-pointer block"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>افزودن توضیحات تگ</span>
                        </motion.button>
                      </div>
                    )}

                    <div className="flex justify-end pt-2 border-t border-[#d8e1c5]/70 dark:border-[#2c3322]">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={onClose}
                        className="px-5 py-2 olive-cta font-bold rounded-xl text-xs transition-colors cursor-pointer"
                      >
                        بستن
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
