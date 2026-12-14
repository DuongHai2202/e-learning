'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  LogIn,
  LockKeyhole,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
  UserPlus
} from 'lucide-react';
import { useLearning } from '../../context/LearningContext';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode = 'login' }) => {
  const {
    language,
    setLanguage,
    theme,
    toggleTheme,
    loginUser,
    registerUser,
    closeAuthModal
  } = useLearning();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setErrorMsg('');
  }, [initialMode]);

  const setAuthMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setErrorMsg('');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg('');

    if (mode === 'register' && !name.trim()) {
      setErrorMsg(language === 'vi' ? 'Vui lòng nhập họ tên của bạn.' : 'Please enter your name.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg(language === 'vi' ? 'Mật khẩu cần ít nhất 6 ký tự.' : 'Your password must contain at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const ok = mode === 'login'
        ? await loginUser(email, password)
        : await registerUser(email, password, name);
      if (ok) {
        closeAuthModal();
        return;
      }
      setErrorMsg(mode === 'login'
        ? (language === 'vi' ? 'Email hoặc mật khẩu không chính xác. Vui lòng thử lại.' : 'Invalid email or password. Please try again.')
        : (language === 'vi' ? 'Không thể tạo tài khoản. Email này có thể đã được đăng ký.' : 'Registration failed. This email may already be in use.'));
    } catch {
      setErrorMsg(language === 'vi' ? 'Có lỗi khi kết nối. Vui lòng thử lại.' : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setMode('login');
    setEmail('student@vividenglish.edu.vn');
    setPassword('123456');
    setErrorMsg('');
    setLoading(true);
    try {
      const ok = await loginUser('student@vividenglish.edu.vn', '123456');
      if (ok) closeAuthModal();
      else setErrorMsg(language === 'vi' ? 'Chưa thể vào tài khoản mẫu lúc này.' : 'The demo account is not available right now.');
    } finally {
      setLoading(false);
    }
  };

  const isRegister = mode === 'register';

  return (
    <div className="auth-page min-h-screen w-full bg-editorial-cream dark:bg-editorial-dark text-editorial-ink dark:text-[#EAE6DF]">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-4 py-5 sm:px-8 sm:py-7">
        <header className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={closeAuthModal}
            className="group inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-editorial-inkMuted transition-colors hover:bg-white/70 hover:text-editorial-ink dark:hover:bg-editorial-darkSoft dark:hover:text-white"
          >
            <ArrowLeft className="auth-icon h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
            <span>{language === 'vi' ? 'Quay lại EEL' : 'Back to EEL'}</span>
          </button>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-editorial-sand bg-white/70 p-1 dark:border-editorial-sandDark dark:bg-editorial-darkSoft/70" aria-label={language === 'vi' ? 'Ngôn ngữ' : 'Language'}>
              <button type="button" onClick={() => setLanguage('vi')} className={`rounded-lg px-2.5 py-1 text-xs font-bold ${language === 'vi' ? 'bg-accent-600 text-white' : 'text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'}`} aria-pressed={language === 'vi'}>VI</button>
              <button type="button" onClick={() => setLanguage('en')} className={`rounded-lg px-2.5 py-1 text-xs font-bold ${language === 'en' ? 'bg-accent-600 text-white' : 'text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'}`} aria-pressed={language === 'en'}>EN</button>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="icon-control flex h-9 w-9 items-center justify-center rounded-xl border border-editorial-sand bg-white/70 text-accent-700 dark:border-editorial-sandDark dark:bg-editorial-darkSoft/70 dark:text-streak-300"
              aria-label={theme === 'dark' ? (language === 'vi' ? 'Chuyển sang nền sáng' : 'Switch to light theme') : (language === 'vi' ? 'Chuyển sang nền tối' : 'Switch to dark theme')}
              title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            >
              {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
            </button>
          </div>
        </header>

        <main className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(420px,520px)] lg:gap-16 lg:py-14">
          <section className="hidden max-w-2xl space-y-8 lg:block">
            <div className="inline-flex items-center gap-3 rounded-2xl border border-accent-200 bg-accent-50/80 px-4 py-2.5 text-sm font-bold text-accent-800 dark:border-accent-500/30 dark:bg-accent-500/10 dark:text-accent-200">
              <GraduationCap className="auth-icon h-5 w-5" aria-hidden="true" />
              <span>EEL English E-learning</span>
            </div>
            <div className="space-y-4">
              <div className="text-sm font-bold uppercase tracking-[0.18em] text-accent-700 dark:text-accent-300">
                {isRegister ? (language === 'vi' ? 'TẠO KHÔNG GIAN HỌC CỦA BẠN' : 'CREATE YOUR LEARNING SPACE') : (language === 'vi' ? 'CHÀO MỪNG QUAY LẠI' : 'WELCOME BACK')}
              </div>
              <h1 className="font-heading text-4xl font-extrabold leading-tight tracking-tight text-editorial-ink dark:text-white xl:text-5xl">
                {isRegister
                  ? (language === 'vi' ? 'Học đúng điểm yếu, tiến bộ có căn cứ.' : 'Study your gaps. Make measurable progress.')
                  : (language === 'vi' ? 'Tiếp tục buổi học đang dang dở.' : 'Continue the learning rhythm you started.')}
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-editorial-inkMuted dark:text-slate-300">
                {language === 'vi'
                  ? 'Tài khoản giúp lưu ma trận lỗi sai, kết quả luyện đề, thẻ ghi nhớ và lịch sử luyện nói trên các thiết bị.'
                  : 'Your account keeps the error matrix, exam results, flashcards, and speaking history together across devices.'}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {[
                { icon: ShieldCheck, title: language === 'vi' ? 'Dữ liệu riêng theo tài khoản' : 'Account-scoped data', detail: language === 'vi' ? 'Lỗi sai và tiến độ không trộn giữa người học.' : 'Mistakes and progress stay separated.' },
                { icon: CheckCircle2, title: language === 'vi' ? 'Ôn đúng lỗi cần sửa' : 'Review what needs fixing', detail: language === 'vi' ? 'Mỗi câu sai quay lại ma trận và bài ôn ngắn.' : 'Wrong answers feed the matrix and short reviews.' },
                { icon: GraduationCap, title: language === 'vi' ? 'Luyện nói có mục tiêu' : 'Goal-driven speaking', detail: language === 'vi' ? 'Lưu phản hồi theo từng phiên luyện.' : 'Keep feedback from every practice session.' }
              ].map(({ icon: Icon, title, detail }) => (
                <div key={title} className="flex items-start gap-3 rounded-2xl border border-editorial-sand/80 bg-white/55 p-4 dark:border-editorial-sandDark dark:bg-editorial-darkSoft/55">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-200">
                    <Icon className="auth-icon h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-editorial-ink dark:text-white">{title}</div>
                    <div className="mt-1 text-sm leading-relaxed text-editorial-inkMuted dark:text-slate-300">{detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="w-full">
            <div className="mb-4 flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-600 text-white"><GraduationCap className="auth-icon h-5 w-5" aria-hidden="true" /></div>
              <div className="font-heading text-lg font-extrabold text-editorial-ink dark:text-white">EEL English E-learning</div>
            </div>

            <div className="overflow-hidden rounded-[28px] border border-editorial-sand/90 bg-white/85 shadow-[0_24px_80px_-36px_rgba(26,92,84,0.55)] dark:border-editorial-sandDark dark:bg-editorial-darkSoft/90">
              <div className="border-b border-editorial-sand/80 p-6 sm:p-8 dark:border-editorial-sandDark">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-editorial-ink text-white dark:bg-white dark:text-editorial-ink">
                    {isRegister ? <UserPlus className="auth-icon h-5 w-5" aria-hidden="true" /> : <LogIn className="auth-icon h-5 w-5" aria-hidden="true" />}
                  </div>
                  <div>
                    <h2 className="font-heading text-2xl font-extrabold text-editorial-ink dark:text-white">
                      {isRegister ? (language === 'vi' ? 'Tạo tài khoản' : 'Create an account') : (language === 'vi' ? 'Đăng nhập' : 'Sign in')}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-editorial-inkMuted dark:text-slate-300">
                      {isRegister ? (language === 'vi' ? 'Bắt đầu lưu tiến bộ học tập của bạn.' : 'Start saving your learning progress.') : (language === 'vi' ? 'Mở lại dữ liệu học tập của bạn.' : 'Open your learning data again.')}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-1 rounded-2xl bg-editorial-cream p-1.5 dark:bg-editorial-dark">
                  <button type="button" onClick={() => setAuthMode('login')} className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition-all ${!isRegister ? 'bg-white text-editorial-ink shadow-sm dark:bg-editorial-darkSoft dark:text-white' : 'text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'}`} aria-pressed={!isRegister}>
                    <LogIn className="auth-icon h-4 w-4" aria-hidden="true" />
                    {language === 'vi' ? 'Đăng nhập' : 'Sign in'}
                  </button>
                  <button type="button" onClick={() => setAuthMode('register')} className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition-all ${isRegister ? 'bg-white text-editorial-ink shadow-sm dark:bg-editorial-darkSoft dark:text-white' : 'text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'}`} aria-pressed={isRegister}>
                    <UserPlus className="auth-icon h-4 w-4" aria-hidden="true" />
                    {language === 'vi' ? 'Tạo tài khoản' : 'Create account'}
                  </button>
                </div>
              </div>

              <div className="space-y-5 p-6 sm:p-8">
                <button type="button" onClick={handleDemoLogin} disabled={loading} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-accent-200 bg-accent-50/70 p-4 text-left transition-colors hover:border-accent-400 dark:border-accent-500/30 dark:bg-accent-500/10 disabled:opacity-60">
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-600 text-white"><GraduationCap className="auth-icon h-5 w-5" aria-hidden="true" /></span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-editorial-ink dark:text-white">{language === 'vi' ? 'Vào tài khoản mẫu' : 'Try the demo account'}</span>
                      <span className="mt-1 block truncate text-sm text-editorial-inkMuted dark:text-slate-300">student@vividenglish.edu.vn</span>
                    </span>
                  </span>
                  <ArrowRight className="auth-icon h-4 w-4 shrink-0 text-accent-700 dark:text-accent-200" aria-hidden="true" />
                </button>

                <div className="flex items-center gap-3 text-xs font-semibold text-editorial-inkMuted">
                  <div className="h-px flex-1 bg-editorial-sand dark:bg-editorial-sandDark" />
                  <span>{language === 'vi' ? 'hoặc dùng email' : 'or use your email'}</span>
                  <div className="h-px flex-1 bg-editorial-sand dark:bg-editorial-sandDark" />
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-pitfall-500/30 bg-pitfall-50 p-3.5 text-sm leading-relaxed text-pitfall-700 dark:bg-pitfall-500/10 dark:text-pitfall-200" role="alert">
                    <AlertCircle className="auth-icon mt-0.5 h-4 w-4 shrink-0 text-pitfall-500" aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {isRegister && (
                    <label className="block space-y-2">
                      <span className="text-sm font-bold text-editorial-ink dark:text-slate-200">{language === 'vi' ? 'Họ và tên' : 'Full name'}</span>
                      <span className="relative block">
                        <UserRound className="auth-icon pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-editorial-inkMuted" aria-hidden="true" />
                        <input type="text" required value={name} onChange={(event) => setName(event.target.value)} placeholder={language === 'vi' ? 'Ví dụ: Nguyễn Văn A' : 'e.g. Eleanor Vance'} className="w-full rounded-xl border border-editorial-sand bg-editorial-creamSoft py-3 pl-11 pr-4 text-base font-medium text-editorial-ink placeholder:text-editorial-inkMuted/70 focus:border-accent-500 focus:outline-none dark:border-editorial-sandDark dark:bg-editorial-dark dark:text-white" />
                      </span>
                    </label>
                  )}

                  <label className="block space-y-2">
                    <span className="text-sm font-bold text-editorial-ink dark:text-slate-200">{language === 'vi' ? 'Địa chỉ email' : 'Email address'}</span>
                    <span className="relative block">
                      <Mail className="auth-icon pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-editorial-inkMuted" aria-hidden="true" />
                      <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="student@example.com" className="w-full rounded-xl border border-editorial-sand bg-editorial-creamSoft py-3 pl-11 pr-4 text-base font-medium text-editorial-ink placeholder:text-editorial-inkMuted/70 focus:border-accent-500 focus:outline-none dark:border-editorial-sandDark dark:bg-editorial-dark dark:text-white" />
                    </span>
                  </label>

                  <label className="block space-y-2">
                    <span className="flex items-center justify-between gap-3 text-sm font-bold text-editorial-ink dark:text-slate-200">
                      <span>{language === 'vi' ? 'Mật khẩu' : 'Password'}</span>
                      {!isRegister && <button type="button" onClick={() => setErrorMsg(language === 'vi' ? 'Nếu quên mật khẩu, hãy liên hệ quản trị viên để được hỗ trợ.' : 'If you forgot your password, contact the administrator for help.')} className="text-sm font-semibold text-accent-700 hover:underline dark:text-accent-300">{language === 'vi' ? 'Quên mật khẩu?' : 'Forgot password?'}</button>}
                    </span>
                    <span className="relative block">
                      <LockKeyhole className="auth-icon pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-editorial-inkMuted" aria-hidden="true" />
                      <input type={showPassword ? 'text' : 'password'} required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" className="w-full rounded-xl border border-editorial-sand bg-editorial-creamSoft py-3 pl-11 pr-12 text-base font-medium text-editorial-ink placeholder:text-editorial-inkMuted/70 focus:border-accent-500 focus:outline-none dark:border-editorial-sandDark dark:bg-editorial-dark dark:text-white" />
                      <button type="button" onClick={() => setShowPassword((value) => !value)} className="auth-icon absolute right-3.5 top-3.5 text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                        {showPassword ? <EyeOff className="auth-icon h-5 w-5" aria-hidden="true" /> : <Eye className="auth-icon h-5 w-5" aria-hidden="true" />}
                      </button>
                    </span>
                  </label>

                  <div className="flex items-start gap-2 rounded-xl bg-editorial-creamSoft/80 px-3.5 py-3 text-sm leading-relaxed text-editorial-inkMuted dark:bg-editorial-dark/70 dark:text-slate-300">
                    <ShieldCheck className="auth-icon mt-0.5 h-4 w-4 shrink-0 text-growth-600 dark:text-growth-300" aria-hidden="true" />
                    <span>{isRegister ? (language === 'vi' ? 'Mật khẩu tối thiểu 6 ký tự. Dữ liệu học tập chỉ gắn với tài khoản của bạn.' : 'Use at least 6 characters. Your learning data stays scoped to your account.') : (language === 'vi' ? 'Đăng nhập để tiếp tục đúng lộ trình và lưu kết quả học.' : 'Sign in to keep your learning path and save results.')}</span>
                  </div>

                  <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent-600 px-5 py-3.5 text-base font-bold text-white shadow-sm transition-colors hover:bg-accent-700 disabled:cursor-not-allowed disabled:opacity-60">
                    {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : (isRegister ? <UserPlus className="auth-icon h-5 w-5" aria-hidden="true" /> : <LogIn className="auth-icon h-5 w-5" aria-hidden="true" />)}
                    <span>{isRegister ? (language === 'vi' ? 'Tạo tài khoản miễn phí' : 'Create free account') : (language === 'vi' ? 'Đăng nhập vào EEL' : 'Sign in to EEL')}</span>
                    {!loading && <ArrowRight className="auth-icon h-4 w-4" aria-hidden="true" />}
                  </button>
                </form>

                <p className="text-center text-sm text-editorial-inkMuted dark:text-slate-300">
                  {isRegister ? (language === 'vi' ? 'Đã có tài khoản?' : 'Already have an account?') : (language === 'vi' ? 'Chưa có tài khoản?' : "Don't have an account?")}{' '}
                  <button type="button" onClick={() => setAuthMode(isRegister ? 'login' : 'register')} className="font-bold text-accent-700 hover:underline dark:text-accent-300">
                    {isRegister ? (language === 'vi' ? 'Đăng nhập ngay' : 'Sign in') : (language === 'vi' ? 'Đăng ký miễn phí' : 'Create one')}
                  </button>
                </p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};
