import React, { useState, useEffect } from 'react';
import { Folder } from '../types';
import { FOLDER_COLORS } from '../utils/folderColors';
import { FolderPlus, X, Palette, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_PANEL_VARIANTS,
  ERROR_SHAKE_VARIANTS,
  SPRING_BOUNCY,
} from '../utils/motion';

interface FolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (folder: Partial<Folder>) => void;
  editingFolder?: Folder | null;
}

export const FolderModal: React.FC<FolderModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingFolder,
}) => {
  const [name, setName] = useState(editingFolder?.name || '');
  const [description, setDescription] = useState(editingFolder?.description || '');
  const [color, setColor] = useState<string>(editingFolder?.color || 'olive');
  const [error, setError] = useState('');
  const [errorKey, setErrorKey] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setError('');
      if (editingFolder) {
        setName(editingFolder.name);
        setDescription(editingFolder.description || '');
        setColor(editingFolder.color);
      } else {
        setName('');
        setDescription('');
        setColor('olive');
      }
    }
  }, [editingFolder, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('لطفاً نام تگ را وارد کنید.');
      setErrorKey((k) => k + 1);
      return;
    }

    onSave({
      id: editingFolder?.id,
      name: name.trim(),
      description: description.trim() || undefined,
      color,
    });

    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="folder-modal-backdrop"
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/25 dark:bg-black/75 backdrop-blur-md"
        >
          <motion.div
            key="folder-modal-panel"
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
                  <FolderPlus className="w-5 h-5" />
                </motion.div>
                <div>
                  <h2 className="text-base font-bold text-[#161a12] dark:text-[#f2f4ee]">
                    {editingFolder ? 'ویرایش تگ' : 'ایجاد تگ جدید'}
                  </h2>
                  <p className="text-xs text-[#555f49] dark:text-[#a6b09a] tabular-nums">
                    نام و رنگ اختصاصی تگ را تعیین کنید ({FOLDER_COLORS.length} رنگ پاستلی)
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

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="p-5 space-y-4 text-xs sm:text-sm overflow-y-auto flex-1 custom-scrollbar">
                <AnimatePresence mode="wait">
                  {error && (
                    <motion.div
                      key={`folder-error-${errorKey}`}
                      variants={ERROR_SHAKE_VARIANTS}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="p-3 rounded-xl bg-rose-100/90 dark:bg-rose-950/60 border border-rose-300/80 dark:border-rose-400/35 text-rose-950 dark:text-rose-100 text-xs font-semibold"
                    >
                      ⚠️ {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <div>
                  <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-1">
                    نام تگ: <span className="text-rose-600 dark:text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثلا: حساب‌های صرافی، کارهای دانشگاه..."
                    className="w-full px-3.5 py-2.5 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] placeholder-[#79836c] dark:placeholder-[#7d8671] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[#263016] dark:text-[#dde5cf] font-bold mb-1 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#5c664f] dark:text-[#a6b09a]" />
                    توضیحات تگ:
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    placeholder="توضیح مختصر درباره جیمیل‌های دارای این تگ..."
                    className="w-full p-3 glass-input rounded-xl text-[#161a12] dark:text-[#f2f4ee] placeholder-[#79836c] dark:placeholder-[#7d8671] focus:outline-none text-xs"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[#263016] dark:text-[#dde5cf] font-bold flex items-center gap-1.5">
                      <Palette className="w-4 h-4 text-[#536334] dark:text-[#b5c689]" />
                      انتخاب رنگ تم تگ:
                    </label>
                    <span className="text-[11px] font-mono font-semibold text-[#5c664f] dark:text-[#a6b09a] tabular-nums">
                      {FOLDER_COLORS.length} رنگ
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {FOLDER_COLORS.map((c) => {
                      const isSelected = color === c.id;
                      return (
                        <motion.button
                          key={c.id}
                          type="button"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setColor(c.id)}
                          className={`p-2 rounded-xl border flex items-center gap-2 transition-all text-xs font-semibold cursor-pointer ${
                            isSelected
                              ? 'bg-[#e3ead2] dark:bg-[#2b341e] text-[#18200b] dark:text-white border-[#9eb078] dark:border-[#8fa368] ring-2 ring-[#b5c689]/55 dark:ring-[#8fa368]/35 shadow-xs'
                              : 'bg-white/85 dark:bg-[#171b13] text-[#283217] dark:text-[#d5dec8] border-[#cfd9b8]/75 dark:border-[#323a27] hover:bg-[#eef3e3] dark:hover:bg-[#22291b]'
                          }`}
                        >
                          <motion.span
                            animate={isSelected ? { scale: 1.15 } : { scale: 1 }}
                            transition={SPRING_BOUNCY}
                            className={`w-4 h-4 rounded-full ${c.bg} shrink-0 shadow-2xs border border-white/70`}
                          />
                          <span className="truncate text-[11px]">{c.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Actions */}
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
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  className="px-5 py-2 olive-cta font-bold rounded-xl text-xs shadow-xs transition-all cursor-pointer"
                >
                  ذخیره تگ
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
