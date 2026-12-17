import React, { useEffect, useRef, useState } from 'react';
import { Download, FileCode2, FolderSync, Moon, Plus, Sun, Upload } from 'lucide-react';
import { ThemeMode } from '../types/task';

interface TopBarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onExportJson: () => void;
  onExportStandaloneHtml: () => void;
  onImportJsonFile: (file: File) => void;
  onFocusQuickAdd: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  theme,
  onToggleTheme,
  onExportJson,
  onExportStandaloneHtml,
  onImportJsonFile,
  onFocusQuickAdd,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJsonFile(file);
    }
    e.target.value = '';
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E6EAF0]/80 dark:border-[#222A3A]/90 bg-[#F7F8FA]/88 dark:bg-[#12161F]/88 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="text-base font-semibold tracking-tight text-[#1C2331] dark:text-[#E6EAF2] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99] rounded-md"
        >
          我的备赛与 DDL 看板
        </a>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-[#5C6678] dark:text-[#9BA6B8] hover:bg-[#ECEFF4] dark:hover:bg-[#1E2535] hover:text-[#1C2331] dark:hover:text-[#E6EAF2] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99]"
            >
              <FolderSync className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">备份</span>
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="数据备份菜单"
                className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E6EAF0] dark:border-[#283144] bg-white dark:bg-[#191F2C] p-1.5 card-surface"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onExportJson();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-[#1C2331] dark:text-[#E6EAF2] hover:bg-[#F3F5F8] dark:hover:bg-[#222A3B] transition-colors"
                >
                  <Download className="h-4 w-4 text-[#5B7C99] dark:text-[#7BA0C0]" aria-hidden="true" />
                  <span>导出 JSON 备份</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-[#1C2331] dark:text-[#E6EAF2] hover:bg-[#F3F5F8] dark:hover:bg-[#222A3B] transition-colors"
                >
                  <Upload className="h-4 w-4 text-[#5A8F7B] dark:text-[#6FA992]" aria-hidden="true" />
                  <span>导入 JSON 备份</span>
                </button>
                <div className="my-1 border-t border-[#EFF2F6] dark:border-[#252E41]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onExportStandaloneHtml();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-[#1C2331] dark:text-[#E6EAF2] hover:bg-[#F3F5F8] dark:hover:bg-[#222A3B] transition-colors"
                >
                  <FileCode2 className="h-4 w-4 text-[#7A869A] dark:text-[#9BA6B8]" aria-hidden="true" />
                  <span>下载单文件离线版</span>
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="选择 JSON 备份文件"
            />
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? '切换至浅色护眼模式' : '切换至深色护眼模式'}
            title={theme === 'dark' ? '切换至浅色模式' : '切换至深色模式'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#5C6678] dark:text-[#9BA6B8] hover:bg-[#ECEFF4] dark:hover:bg-[#1E2535] hover:text-[#1C2331] dark:hover:text-[#E6EAF2] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onFocusQuickAdd}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DCE2EB] dark:border-[#2C364A] bg-white dark:bg-[#191F2C] hover:bg-[#F1F4F8] dark:hover:bg-[#222A3B] px-3.5 text-sm font-medium text-[#2F3B4E] dark:text-[#D5DCE8] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B7C99]"
          >
            <Plus className="h-4 w-4 text-[#5B7C99] dark:text-[#7BA0C0]" aria-hidden="true" />
            <span>新建任务</span>
          </button>
        </div>
      </div>
    </header>
  );
};
