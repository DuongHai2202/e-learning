'use client';

import React, { useState, useEffect } from 'react';
import { useLearning } from '../../context/LearningContext';
import { localizeGrammarGroup, pickEnSafe } from '../../utils/i18nData';
import {
  fetchMistakesVault,
  fetchDiagnosticMatrix,
  resolveMistake,
  createQuickSrsCard,
  sendEmailNudge
} from '../../lib/api';
import {
  X,
  CheckCircle2,
  Zap,
  Sparkles,
  ArrowRight,
  Mail,
  ExternalLink,
  BarChart3
} from 'lucide-react';
import { WeeklyRecoveryChart } from '../analytics/WeeklyRecoveryChart';
import { DiagnosticMatrix } from './DiagnosticMatrix';
import confetti from 'canvas-confetti';

interface ErrorVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartRecoveryWorkout?: (token?: string) => void;
}

export const ErrorVaultModal: React.FC<ErrorVaultModalProps> = ({
  isOpen,
  onClose,
  onStartRecoveryWorkout
}) => {
  const { userProfile, language, addXp, isAuthenticated, openAuthModal, showToast } = useLearning();

  const [vaultData, setVaultData] = useState<any>({
    totalUnresolved: 0,
    totalResolved: 0,
    groups: [],
    recentMistakes: []
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [matrixData, setMatrixData] = useState<any>(null);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'grammar' | 'vocabulary'>('all');
  const [activeTab, setActiveTab] = useState<'deficits' | 'analytics'>('deficits');
  const [srsCreatedMap, setSrsCreatedMap] = useState<Record<string, boolean>>({});
  const [emailNudgePreview, setEmailNudgePreview] = useState<any>(null);
  const [isSendingEmail, setIsSendingEmail] = useState<boolean>(false);

  const handleSimulateEmailNudge = async () => {
    setIsSendingEmail(true);
    try {
      const res = await sendEmailNudge(userProfile?.email, userProfile?.id);
      if (res?.status === 'empty') {
        showToast(language === 'vi' ? 'Chưa có lỗi đang mở để tạo email ôn tập.' : 'No active mistakes to include in the email.', 'info');
      } else if (res) {
        setEmailNudgePreview(res);
      } else {
        showToast(language === 'vi' ? 'Chưa thể tạo email lúc này.' : 'Could not prepare the email right now.', 'warning');
      }
    } finally {
      setIsSendingEmail(false);
    }
  };

  const loadVault = () => {
    setLoading(true);
    Promise.all([
      fetchMistakesVault(userProfile?.id),
      fetchDiagnosticMatrix(userProfile?.id)
    ])
      .then(([data, matrix]) => {
        if (data) setVaultData(data);
        setMatrixData(matrix);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isOpen) loadVault();
  }, [isOpen, userProfile?.id]);

  if (!isOpen) return null;

  const filteredGroups = (vaultData.groups || []).filter((g: any) => {
    if (selectedFilter === 'all') return true;
    return g.category === selectedFilter;
  });

  const handleCreateQuickCard = async (item: any) => {
    const key = `${item.id}-${item.correctAnswer}`;
    try {
      const result = await createQuickSrsCard({
        userId: userProfile?.id,
        word: item.correctAnswer,
        topic: item.topicTitle,
        quickRule: item.quickRule,
        example: item.questionText,
        frontText: item.questionText,
        backText: item.correctAnswer,
        meaning: item.quickRule,
        note: item.quickRule,
        conceptId: item.conceptId,
        source: 'error_vault'
      });
      if (!result) {
        showToast(
          language === 'vi' ? 'Chưa thể tạo thẻ SRS lúc này.' : 'The SRS card could not be created right now.',
          'warning'
        );
        return;
      }
      setSrsCreatedMap((prev) => ({ ...prev, [key]: true }));
      if (Number(result.xpEarned) > 0) {
        addXp(Number(result.xpEarned), language === 'vi' ? 'Tạo thẻ ghi nhớ' : 'Create flashcard');
      }
    } catch {
      showToast(
        language === 'vi' ? 'Có lỗi khi tạo thẻ SRS.' : 'There was a problem creating the SRS card.',
        'warning'
      );
    }
  };

  const handleResolve = async (item: any) => {
    try {
      const result = await resolveMistake({ userId: userProfile?.id, mistakeId: item.id, questionText: item.questionText });
      if (!result) {
        showToast(
          language === 'vi' ? 'Chưa thể cập nhật lỗi sai lúc này.' : 'The mistake could not be updated right now.',
          'warning'
        );
        return;
      }
      loadVault();
      addXp(10, 'Khắc phục lỗi sai');
      try {
        confetti({ particleCount: 25, spread: 45, origin: { y: 0.7 } });
      } catch {}
    } catch {
      showToast(
        language === 'vi' ? 'Có lỗi khi cập nhật lỗi sai.' : 'There was a problem updating the mistake.',
        'warning'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="card-editorial max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-editorial-sand dark:border-editorial-sandDark flex items-start justify-between sticky top-0 z-10 bg-white dark:bg-editorial-darkSoft">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-editorial-inkMuted">
              <span className="font-semibold">{language === 'vi' ? 'Theo dõi lỗi sai' : 'Mistake Tracker'}</span>
              <span>·</span>
              <span className="text-pitfall-600 font-semibold">
                {vaultData.totalUnresolved} {language === 'vi' ? 'điểm cần ôn' : 'to review'}
              </span>
              <span>·</span>
              {isAuthenticated ? (
                <span className="px-2 py-0.5 rounded-full bg-growth-50 text-growth-600 text-xs font-semibold">
                  {language === 'vi' ? 'Đã đồng bộ' : 'Synced'}
                </span>
              ) : (
                <button
                  onClick={() => openAuthModal('register')}
                  className="px-2 py-0.5 rounded-full bg-streak-50 text-streak-600 text-xs font-semibold hover:underline"
                >
                  {language === 'vi' ? 'Khách · Đăng ký để lưu' : 'Guest · Register'}
                </button>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-heading font-bold text-editorial-ink dark:text-white">
              {language === 'vi' ? 'Sổ Lỗ hổng & Ghi nhớ Nhanh' : 'Mistake Vault & Quick Notes'}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="icon-visible p-1.5 rounded-xl text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white transition-colors"
            aria-label={language === 'vi' ? 'Đóng sổ lỗ hổng' : 'Close error vault'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs & Filters */}
        <div className="px-6 py-3 border-b border-editorial-sand dark:border-editorial-sandDark flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-editorial-cream dark:bg-editorial-dark text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 border border-editorial-sand dark:border-editorial-sandDark p-0.5 rounded-xl bg-white dark:bg-editorial-darkSoft">
              <button
                onClick={() => setActiveTab('deficits')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  activeTab === 'deficits'
                    ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink'
                    : 'text-editorial-inkMuted hover:text-editorial-ink'
                }`}
              >
                {language === 'vi' ? 'Lỗi cần ôn' : 'Deficits'}
              </button>
              <button
                onClick={() => setActiveTab('analytics')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  activeTab === 'analytics'
                    ? 'bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink'
                    : 'text-editorial-inkMuted hover:text-editorial-ink'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5 text-growth-500" />
                <span>{language === 'vi' ? 'Biểu đồ Phục hồi' : 'Recovery Chart'}</span>
              </button>
            </div>

            {activeTab === 'deficits' && (
              <div className="flex items-center gap-1 border border-editorial-sand dark:border-editorial-sandDark p-0.5 rounded-xl bg-white dark:bg-editorial-darkSoft">
                {[
                  { id: 'all' as const, vi: 'Tất cả', en: 'All' },
                  { id: 'grammar' as const, vi: 'Ngữ pháp', en: 'Grammar' },
                  { id: 'vocabulary' as const, vi: 'Từ vựng', en: 'Vocab' }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setSelectedFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                      selectedFilter === f.id
                        ? 'bg-accent-500 text-white'
                        : 'text-editorial-inkMuted hover:text-editorial-ink'
                    }`}
                  >
                    {language === 'vi' ? f.vi : f.en}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 text-editorial-inkMuted">
            <span>
              <strong className="text-growth-600">{vaultData.totalResolved}</strong> {language === 'vi' ? 'đã khắc phục' : 'resolved'}
            </span>
            <span>·</span>
            <span>
              <strong className="text-pitfall-600">{vaultData.totalUnresolved}</strong> {language === 'vi' ? 'cần ôn' : 'active'}
            </span>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 flex-1 overflow-y-auto space-y-5">
          {activeTab === 'analytics' ? (
            <div className="space-y-5">
              <DiagnosticMatrix
                mistakes={vaultData.recentMistakes || []}
                language={language}
                serverMatrix={matrixData}
                onStartPractice={onStartRecoveryWorkout ? () => {
                  onClose();
                  onStartRecoveryWorkout();
                } : undefined}
              />
              <WeeklyRecoveryChart />
            </div>
          ) : loading ? (
            <div className="py-16 text-center space-y-2">
              <div className="w-5 h-5 mx-auto border-2 border-accent-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-editorial-inkMuted">
                {language === 'vi' ? 'Đang tải danh sách lỗi sai...' : 'Loading deficit profile...'}
              </p>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-11 h-11 mx-auto rounded-2xl bg-growth-50 text-growth-600 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-heading font-bold text-editorial-ink dark:text-white text-base">
                {language === 'vi' ? 'Không có lỗi sai nào tồn đọng!' : 'No active deficits!'}
              </h3>
              <p className="text-sm text-editorial-inkMuted max-w-sm mx-auto">
                {language === 'vi'
                  ? 'Bạn đã khắc phục toàn bộ lỗi gần đây. Hãy tiếp tục luyện tập thêm bài mới!'
                  : 'All previously missed concepts have been mastered.'}
              </p>
            </div>
          ) : (
            filteredGroups.map((group: any) => (
              <div key={group.topicId} className="card-editorial p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-editorial-sand dark:border-editorial-sandDark pb-3">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-accent-600 dark:text-accent-400">
                      {group.category === 'grammar' ? (language === 'vi' ? 'Ngữ pháp' : 'Grammar') : (language === 'vi' ? 'Từ vựng' : 'Vocabulary')}
                    </span>
                    <h3 className="font-heading font-bold text-base text-editorial-ink dark:text-white">
                      {localizeGrammarGroup(group.topicTitle, language)}
                    </h3>
                  </div>

                  <span className="text-xs px-2.5 py-1 rounded-lg bg-pitfall-50 text-pitfall-600 font-semibold">
                    {group.activeCount} {language === 'vi' ? 'lỗi' : 'items'}
                  </span>
                </div>

                {group.cheatSheet && group.cheatSheet.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-editorial-cream dark:bg-editorial-dark border border-editorial-sand dark:border-editorial-sandDark space-y-1.5 text-xs">
                    <div className="font-bold text-editorial-ink dark:text-white flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-streak-500" />
                      <span>{language === 'vi' ? 'Quy tắc cần nhớ:' : 'Key Rule:'}</span>
                    </div>
                    <div className="space-y-1 text-editorial-inkMuted dark:text-slate-300 leading-relaxed">
                      {group.cheatSheet.map((rule: string, rIdx: number) => (
                        <p key={rIdx}>
                          • {language === 'en' ? pickEnSafe(rule, 'Review the corrected sentence pairs below.') : rule}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-3 pt-1">
                  {group.items.map((item: any) => {
                    const cardKey = `${item.id}-${item.correctAnswer}`;
                    const isCardCreated = !!srsCreatedMap[cardKey];

                    return (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream/50 dark:bg-editorial-dark/50 space-y-2.5 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-semibold text-editorial-ink dark:text-white text-sm">
                            {item.questionText}
                          </div>
                          {item.occurrenceCount > 1 && (
                            <span className="shrink-0 px-2 py-0.5 rounded-full bg-streak-50 text-streak-700 text-[10px] font-bold">
                              {language === 'vi' ? `Lặp ${item.occurrenceCount} lần` : `${item.occurrenceCount} repeats`}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div className="p-2.5 rounded-lg bg-pitfall-50 dark:bg-pitfall-500/10 border border-pitfall-500/20 text-pitfall-600">
                            <strong>{language === 'vi' ? 'Bạn chọn:' : 'Wrong:'}</strong> "{item.wrongAnswer}"
                          </div>
                          <div className="p-2.5 rounded-lg bg-growth-50 dark:bg-growth-500/15 border border-growth-500/30 text-growth-600 font-semibold">
                            <strong>{language === 'vi' ? 'Đáp án đúng:' : 'Correct:'}</strong> "{item.correctAnswer}"
                          </div>
                        </div>

                        <div className="pt-2 border-t border-editorial-sand/60 dark:border-editorial-sandDark flex items-center justify-between gap-2 flex-wrap">
                          <button
                            onClick={() => handleCreateQuickCard(item)}
                            disabled={isCardCreated}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold border transition-colors ${
                              isCardCreated
                                ? 'bg-growth-50 text-growth-600 border-growth-500/30'
                                : 'bg-white dark:bg-editorial-darkSoft border-editorial-sand text-editorial-ink hover:border-accent-500'
                            }`}
                          >
                            <Zap className="w-3.5 h-3.5 text-streak-500" />
                            <span>{isCardCreated ? (language === 'vi' ? 'Đã đưa vào SRS' : 'In SRS') : (language === 'vi' ? 'Tạo thẻ ôn tập' : 'Save Flashcard')}</span>
                          </button>

                          <button
                            onClick={() => handleResolve(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-editorial-inkMuted hover:text-growth-600 font-semibold transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{language === 'vi' ? 'Đánh dấu đã nắm vững' : 'Mark Resolved'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer CTA */}
        <div className="p-4 sm:p-5 border-t border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream dark:bg-editorial-dark flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            onClick={handleSimulateEmailNudge}
            disabled={isSendingEmail}
            className="px-4 py-2.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-darkSoft text-editorial-ink dark:text-slate-200 hover:border-accent-500 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-accent-500" />
            <span>
              {isSendingEmail
                ? (language === 'vi' ? 'Đang tạo email...' : 'Preparing...')
                : (language === 'vi' ? 'Xem Email nhắc ôn tập' : 'Preview Recall Email')}
            </span>
          </button>

          {onStartRecoveryWorkout && (
            <button
              onClick={() => {
                onClose();
                onStartRecoveryWorkout();
              }}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors shrink-0"
            >
              <span>{language === 'vi' ? 'Làm bài ôn phục hồi 2 phút' : 'Start 2-Min Recovery Workout'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Email Nudge Preview Overlay */}
        {emailNudgePreview && (
          <div className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="card-editorial max-w-lg w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-editorial-sand dark:border-editorial-sandDark pb-3">
                <div className="flex items-center gap-2 text-accent-500">
                  <Mail className="w-5 h-5" />
                  <h4 className="font-heading font-bold text-base text-editorial-ink dark:text-white">
                    {language === 'vi' ? 'Thư Nhắc học 1 Chạm' : 'Spaced Repetition Email Nudge'}
                  </h4>
                </div>
                <button
                  onClick={() => setEmailNudgePreview(null)}
                  className="icon-visible p-1 rounded-lg text-editorial-inkMuted hover:text-editorial-ink"
                  aria-label={language === 'vi' ? 'Đóng bản xem trước email' : 'Close email preview'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs space-y-1.5 text-editorial-inkMuted dark:text-slate-300 bg-editorial-cream dark:bg-editorial-dark p-3.5 rounded-xl border border-editorial-sand dark:border-editorial-sandDark">
                <div><strong>Người nhận:</strong> {emailNudgePreview.recipient}</div>
                <div><strong>Số câu ôn tập:</strong> {emailNudgePreview.itemsCount ?? vaultData.totalUnresolved} điểm kiến thức</div>
                <div>
                  <strong>Trạng thái:</strong>{' '}
                  {emailNudgePreview.emailSent
                    ? (language === 'vi' ? 'Đã gửi qua SMTP' : 'Sent via SMTP')
                    : (language === 'vi' ? 'Đang xem bản xem trước — SMTP chưa cấu hình' : 'Preview only — SMTP is not configured')}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-accent-500/30 bg-accent-50 dark:bg-accent-500/10 text-xs space-y-2">
                <div className="font-bold text-editorial-ink dark:text-white">
                  EEL English E-learning: Bài ôn tập 2 phút hôm nay đã sẵn sàng
                </div>
                <p className="text-editorial-inkMuted dark:text-slate-300">
                  Dành 2 phút ôn lại những lỗi bạn hay nhầm gần đây để nhớ lâu hơn. Bấm nút bên dưới để làm bài ngay.
                </p>
                <div className="pt-2">
                  <button
                    onClick={() => {
                      const tok = emailNudgePreview.token;
                      setEmailNudgePreview(null);
                      onClose();
                      if (onStartRecoveryWorkout) onStartRecoveryWorkout(tok);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-accent-500 hover:bg-accent-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Làm bài ôn tập ngay</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
