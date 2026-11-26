import React from 'react';
import { RotateCcw, Trash2, Save } from 'lucide-react';

export interface PostComposerDraft {
  content: string;
  image: string | null;
  updatedAt: number;
  imageOmittedDueToQuota?: boolean;
}

interface PostDraftStatusBarProps {
  darkMode: boolean;
  hasActiveContent: boolean;
  lastSavedAt: number | null;
  wasRecovered: boolean;
  imageOmittedDueToQuota?: boolean;
  recoverableDraft: PostComposerDraft | null;
  onDiscardDraft: () => void;
  onRecoverDraft: () => void;
  onDismissRecoverable: () => void;
}

const formatDraftTime = (ts: number): string => {
  try {
    return new Date(ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  } catch {
    return 'just now';
  }
};

export const PostDraftStatusBar: React.FC<PostDraftStatusBarProps> = ({
  darkMode,
  hasActiveContent,
  lastSavedAt,
  wasRecovered,
  imageOmittedDueToQuota,
  recoverableDraft,
  onDiscardDraft,
  onRecoverDraft,
  onDismissRecoverable
}) => {
  if (!hasActiveContent && !recoverableDraft) {
    return null;
  }

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 font-mono text-[11px] tabular-nums transition-colors ${
        darkMode
          ? 'border-slate-700/70 bg-[#080c15] text-slate-300'
          : 'border-slate-200 bg-slate-50 text-slate-700'
      }`}
    >
      {hasActiveContent ? (
        <>
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Save className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <span className={darkMode ? 'text-slate-200' : 'text-slate-800'}>
              {wasRecovered ? 'Unsent draft restored' : 'Draft auto-saved'}
            </span>
            {lastSavedAt && (
              <>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="text-slate-400">{formatDraftTime(lastSavedAt)}</span>
              </>
            )}
            {imageOmittedDueToQuota && (
              <>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="text-amber-400">Text saved (image exceeded browser storage limit)</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onDiscardDraft}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              darkMode
                ? 'border-slate-700 bg-slate-900 text-slate-300 hover:border-red-500/60 hover:text-red-300'
                : 'border-slate-300 bg-white text-slate-700 hover:border-red-400 hover:text-red-600'
            }`}
          >
            <Trash2 className="h-3 w-3" />
            <span>Discard Draft</span>
          </button>
        </>
      ) : recoverableDraft ? (
        <>
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <RotateCcw className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span className="truncate max-w-[260px] sm:max-w-[360px]">
              Unsent draft available from {formatDraftTime(recoverableDraft.updatedAt)}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRecoverDraft}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/60 bg-cyan-500/15 px-2.5 py-1 text-[10.5px] font-bold text-cyan-300 hover:bg-cyan-500/25 whitespace-nowrap cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Recover Draft</span>
            </button>
            <button
              type="button"
              onClick={onDismissRecoverable}
              className={`rounded-lg border px-2 py-1 text-[10.5px] whitespace-nowrap cursor-pointer transition-colors ${
                darkMode
                  ? 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                  : 'border-slate-300 bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              Dismiss
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default PostDraftStatusBar;
