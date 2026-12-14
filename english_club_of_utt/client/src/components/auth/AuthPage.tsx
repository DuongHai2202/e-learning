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
  UserPlus,
  UserRound
} from 'lucide-react';
import { useLearning } from '../../context/LearningContext';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
}

const learningSteps = [
  {
    number: '01',
    vi: { title: 'Chẩn đoán', detail: 'Nhận diện những điểm đang cản trở việc học.' },
    en: { title: 'Diagnose', detail: 'See the gaps that are slowing your progress.' }
  },
  {
    number: '02',
    vi: { title: 'Luyện tập', detail: 'Luyện ngắn, có mục tiêu và có ngữ cảnh.' },
    en: { title: 'Practise', detail: 'Work in short, focused, contextual sessions.' }
  },
  {
    number: '03',
    vi: { title: 'Ôn lại', detail: 'Quay lại đúng lỗi sai trước khi chúng bị quên.' },
    en: { title: 'Review', detail: 'Return to the right mistakes before they fade.' }
  }
];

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

  const isVi = language === 'vi';
  const isRegister = mode === 'register';

  useEffect(() => {
    setMode(initialMode);
    setErrorMsg('');
  }, [initialMode]);

  const setAuthMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setErrorMsg('');
    setShowPassword(false);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg('');

    if (isRegister && !name.trim()) {
      setErrorMsg(isVi ? 'Vui lòng nhập họ tên của bạn.' : 'Please enter your name.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg(isVi ? 'Mật khẩu cần ít nhất 6 ký tự.' : 'Your password must contain at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const ok = isRegister
        ? await registerUser(email, password, name)
        : await loginUser(email, password);

      if (ok) {
        closeAuthModal();
        return;
      }

      setErrorMsg(isRegister
        ? (isVi ? 'Không thể tạo tài khoản. Email này có thể đã được đăng ký.' : 'Registration failed. This email may already be in use.')
        : (isVi ? 'Email hoặc mật khẩu không chính xác. Vui lòng thử lại.' : 'Invalid email or password. Please try again.'));
    } catch {
      setErrorMsg(isVi ? 'Có lỗi khi kết nối. Vui lòng thử lại.' : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setAuthMode('login');
    setEmail('student@ecu-utt.edu.vn');
    setPassword('123456');
    setErrorMsg('');
    setLoading(true);
    try {
      const ok = await loginUser('student@ecu-utt.edu.vn', '123456');
      if (ok) closeAuthModal();
      else setErrorMsg(isVi ? 'Chưa thể vào tài khoản mẫu lúc này.' : 'The demo account is not available right now.');
    } catch {
      setErrorMsg(isVi ? 'Chưa thể kết nối tới tài khoản mẫu.' : 'The demo account could not be reached.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page relative min-h-screen w-full overflow-hidden bg-editorial-cream text-editorial-ink dark:bg-editorial-dark dark:text-[#EAE6DF]">
      <div className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-30" aria-hidden="true">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border-[32px] border-accent-100/70 dark:border-accent-500/10" />
        <div className="absolute -bottom-40 -left-32 h-[28rem] w-[28rem] rounded-full border-[42px] border-growth-100/70 dark:border-growth-500/10" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-4 py-4 sm:px-8 sm:py-6 lg:px-10">
        <header className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={closeAuthModal}
            className="group inline-flex min-h-10 items-center gap-3 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:text-accent-700 dark:hover:text-accent-200"
            aria-label={isVi ? 'Quay lại ECU' : 'Back to ECU'}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-accent-200 bg-editorial-dark shadow-soft-sm dark:border-accent-400/40">
              <img src="/ecu-logo.svg" alt="ECU" className="h-full w-full object-cover" />
            </span>
            <span className="hidden sm:block">
              <span className="block font-heading text-sm font-extrabold tracking-tight text-editorial-ink dark:text-white">ECU</span>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-editorial-inkMuted dark:text-slate-400">English Club of UTT</span>
            </span>
            <ArrowLeft className="auth-icon ml-1 h-4 w-4 text-editorial-inkMuted transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
            <span className="text-sm font-semibold text-editorial-inkMuted dark:text-slate-300">{isVi ? 'Quay lại' : 'Back'}</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] font-bold uppercase tracking-[0.16em] text-editorial-inkMuted sm:inline dark:text-slate-400">
              {isVi ? 'Khu vực tài khoản' : 'Account area'}
            </span>
            <div className="flex items-center rounded-lg border border-editorial-sand bg-white/80 p-1 dark:border-editorial-sandDark dark:bg-editorial-darkSoft/80" aria-label={isVi ? 'Ngôn ngữ' : 'Language'}>
              <button type="button" onClick={() => setLanguage('vi')} className={`min-h-8 rounded-md px-2.5 text-xs font-extrabold transition-colors ${isVi ? 'bg-editorial-dark text-white dark:bg-white dark:text-editorial-dark' : 'text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'}`} aria-pressed={isVi}>VI</button>
              <button type="button" onClick={() => setLanguage('en')} className={`min-h-8 rounded-md px-2.5 text-xs font-extrabold transition-colors ${!isVi ? 'bg-editorial-dark text-white dark:bg-white dark:text-editorial-dark' : 'text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'}`} aria-pressed={!isVi}>EN</button>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="icon-control flex h-10 w-10 items-center justify-center rounded-lg border border-editorial-sand bg-white/80 text-editorial-inkMuted transition-colors hover:border-accent-400 hover:text-accent-700 dark:border-editorial-sandDark dark:bg-editorial-darkSoft/80 dark:text-streak-300"
              aria-label={theme === 'dark' ? (isVi ? 'Chuyển sang nền sáng' : 'Switch to light theme') : (isVi ? 'Chuyển sang nền tối' : 'Switch to dark theme')}
              title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            >
              {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
            </button>
          </div>
        </header>

        <main className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(470px,540px)] lg:gap-16 lg:py-10">
          <section className="relative hidden min-h-[590px] flex-col justify-between overflow-hidden border border-editorial-darkSoft bg-editorial-dark p-8 text-white shadow-soft-lg lg:flex xl:p-10">
            <div className="absolute right-0 top-0 h-56 w-56 translate-x-1/3 -translate-y-1/3 rounded-full border-[26px] border-accent-500/15" aria-hidden="true" />
            <div className="relative">
              <div className="flex items-center gap-3 border-b border-white/10 pb-6">
                <img src="/ecu-logo.svg" alt="ECU — English Club of UTT" className="h-14 w-14 rounded-full border border-accent-300/40" />
                <div>
                  <div className="font-heading text-lg font-extrabold tracking-tight">ECU</div>
                  <div className="mt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-accent-200">English Club of UTT</div>
                </div>
              </div>

              <div className="mt-12 max-w-xl">
                <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent-200">
                  {isRegister ? (isVi ? 'BẮT ĐẦU TỪ NỀN TẢNG' : 'START WITH A FOUNDATION') : (isVi ? 'CHÀO MỪNG QUAY LẠI' : 'WELCOME BACK')}
                </div>
                <h1 className="mt-4 max-w-2xl font-heading text-4xl font-extrabold leading-[1.1] tracking-tight text-white xl:text-[3.35rem]">
                  {isRegister
                    ? (isVi ? 'Học có hệ thống, tiến bộ có dấu vết.' : 'Study with structure. Keep the evidence of progress.')
                    : (isVi ? 'Tiếp tục nhịp học của bạn.' : 'Continue your learning rhythm.')}
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 xl:text-lg">
                  {isVi
                    ? 'ECU gom lỗi sai, bài luyện nói và các lần ôn tập thành một lộ trình dễ theo dõi — để mỗi buổi học đều có điểm bắt đầu tiếp theo.'
                    : 'ECU brings mistakes, speaking practice, and review into one trackable path — so every session has a clear next step.'}
                </p>
              </div>

              <div className="mt-10 border-t border-white/10">
                {learningSteps.map((step) => {
                  const copy = isVi ? step.vi : step.en;
                  return (
                    <div key={step.number} className="grid grid-cols-[42px_1fr] gap-4 border-b border-white/10 py-4">
                      <span className="pt-0.5 font-mono text-xs font-bold text-accent-200">{step.number}</span>
                      <div>
                        <div className="text-sm font-bold text-white">{copy.title}</div>
                        <div className="mt-1 text-sm leading-relaxed text-slate-400">{copy.detail}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="relative flex items-start gap-3 border-l-2 border-accent-400 pl-4 text-sm leading-relaxed text-slate-300">
              <CheckCircle2 className="auth-icon mt-0.5 h-4 w-4 shrink-0 text-accent-200" aria-hidden="true" />
              <span>{isVi ? 'Tài khoản không thay đổi cách bạn học. Nó giúp giữ lại những gì bạn đã học.' : 'An account does not change how you learn. It keeps what you have already learned.'}</span>
            </div>
          </section>

          <section className="w-full">
            <div className="mx-auto w-full max-w-[540px] border border-editorial-sand bg-white shadow-soft-lg dark:border-editorial-sandDark dark:bg-editorial-darkSoft">
              <div className="border-b border-editorial-sand px-6 pb-0 pt-7 dark:border-editorial-sandDark sm:px-8 sm:pt-8">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-700 dark:text-accent-300">
                      {isVi ? 'TÀI KHOẢN HỌC TẬP' : 'LEARNING ACCOUNT'}
                    </div>
                    <h2 className="mt-3 font-heading text-2xl font-extrabold tracking-tight text-editorial-ink dark:text-white sm:text-[1.75rem]">
                      {isRegister ? (isVi ? 'Tạo tài khoản ECU' : 'Create your ECU account') : (isVi ? 'Đăng nhập vào ECU' : 'Sign in to ECU')}
                    </h2>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-editorial-inkMuted dark:text-slate-300">
                      {isRegister ? (isVi ? 'Lưu lộ trình và bắt đầu học theo điểm yếu của bạn.' : 'Save your learning path and start from the gaps that matter.') : (isVi ? 'Mở lại dữ liệu học tập và tiếp tục từ điểm đang dở.' : 'Open your learning data and continue where you left off.')}
                    </p>
                  </div>
                  <div className="hidden h-10 w-10 shrink-0 items-center justify-center border border-editorial-sand bg-editorial-cream text-accent-700 sm:flex dark:border-editorial-sandDark dark:bg-editorial-dark dark:text-accent-200">
                    {isRegister ? <UserPlus className="auth-icon h-5 w-5" aria-hidden="true" /> : <LogIn className="auth-icon h-5 w-5" aria-hidden="true" />}
                  </div>
                </div>

                <div className="mt-7 flex gap-6" role="tablist" aria-label={isVi ? 'Chọn tác vụ tài khoản' : 'Choose an account action'}>
                  <button
                    id="auth-login-tab"
                    type="button"
                    role="tab"
                    aria-selected={!isRegister}
                    aria-controls="auth-form"
                    onClick={() => setAuthMode('login')}
                    className={`relative min-h-11 border-b-2 px-0.5 text-sm font-bold transition-colors ${!isRegister ? 'border-accent-600 text-editorial-ink dark:border-accent-300 dark:text-white' : 'border-transparent text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'}`}
                  >
                    <span className="inline-flex items-center gap-2"><LogIn className="auth-icon h-4 w-4" aria-hidden="true" />{isVi ? 'Đăng nhập' : 'Sign in'}</span>
                  </button>
                  <button
                    id="auth-register-tab"
                    type="button"
                    role="tab"
                    aria-selected={isRegister}
                    aria-controls="auth-form"
                    onClick={() => setAuthMode('register')}
                    className={`relative min-h-11 border-b-2 px-0.5 text-sm font-bold transition-colors ${isRegister ? 'border-accent-600 text-editorial-ink dark:border-accent-300 dark:text-white' : 'border-transparent text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'}`}
                  >
                    <span className="inline-flex items-center gap-2"><UserPlus className="auth-icon h-4 w-4" aria-hidden="true" />{isVi ? 'Tạo tài khoản' : 'Create account'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-5 px-6 py-6 sm:px-8 sm:py-7">
                <div className="border border-accent-200 bg-accent-50/70 p-4 dark:border-accent-500/30 dark:bg-accent-500/10">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent-700 dark:text-accent-200">{isVi ? 'TRUY CẬP NHANH' : 'QUICK ACCESS'}</div>
                      <div className="mt-1 truncate text-sm font-bold text-editorial-ink dark:text-white">student@ecu-utt.edu.vn</div>
                      <div className="mt-1 text-xs text-editorial-inkMuted dark:text-slate-300">{isVi ? 'Dùng tài khoản mẫu để xem toàn bộ luồng học.' : 'Use the demo account to explore the full learning flow.'}</div>
                    </div>
                    <button type="button" onClick={handleDemoLogin} disabled={loading} className="inline-flex min-h-10 shrink-0 items-center gap-2 border border-accent-600 bg-accent-600 px-3.5 text-xs font-bold text-white transition-colors hover:bg-accent-700 disabled:cursor-not-allowed disabled:opacity-60" aria-label={isVi ? 'Vào tài khoản mẫu' : 'Open demo account'}>
                      <GraduationCap className="auth-icon h-4 w-4" aria-hidden="true" />
                      <span className="hidden sm:inline">{isVi ? 'Vào thử' : 'Try it'}</span>
                      <ArrowRight className="auth-icon h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.12em] text-editorial-inkMuted dark:text-slate-400">
                  <div className="h-px flex-1 bg-editorial-sand dark:bg-editorial-sandDark" />
                  <span>{isVi ? 'hoặc dùng email' : 'or use your email'}</span>
                  <div className="h-px flex-1 bg-editorial-sand dark:bg-editorial-sandDark" />
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2.5 border border-pitfall-500/35 bg-pitfall-50 px-3.5 py-3 text-sm leading-relaxed text-pitfall-700 dark:bg-pitfall-500/10 dark:text-pitfall-200" role="alert" aria-live="polite">
                    <AlertCircle className="auth-icon mt-0.5 h-4 w-4 shrink-0 text-pitfall-500" aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form id="auth-form" onSubmit={handleSubmit} className="space-y-4" aria-label={isRegister ? (isVi ? 'Biểu mẫu tạo tài khoản' : 'Create account form') : (isVi ? 'Biểu mẫu đăng nhập' : 'Sign in form')}>
                  {isRegister && (
                    <label className="block space-y-2">
                      <span className="text-sm font-bold text-editorial-ink dark:text-slate-200">{isVi ? 'Họ và tên' : 'Full name'}</span>
                      <span className="relative block">
                        <UserRound className="auth-icon pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-editorial-inkMuted" aria-hidden="true" />
                        <input type="text" required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder={isVi ? 'Ví dụ: Nguyễn Văn A' : 'e.g. Eleanor Vance'} className="h-12 w-full border border-editorial-sand bg-editorial-creamSoft py-3 pl-11 pr-4 text-base font-medium text-editorial-ink outline-none transition-colors placeholder:text-editorial-inkMuted/70 focus:border-accent-500 focus:ring-4 focus:ring-accent-500/10 dark:border-editorial-sandDark dark:bg-editorial-dark dark:text-white" />
                      </span>
                    </label>
                  )}

                  <label className="block space-y-2">
                    <span className="text-sm font-bold text-editorial-ink dark:text-slate-200">{isVi ? 'Địa chỉ email' : 'Email address'}</span>
                    <span className="relative block">
                      <Mail className="auth-icon pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-editorial-inkMuted" aria-hidden="true" />
                      <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="student@example.com" className="h-12 w-full border border-editorial-sand bg-editorial-creamSoft py-3 pl-11 pr-4 text-base font-medium text-editorial-ink outline-none transition-colors placeholder:text-editorial-inkMuted/70 focus:border-accent-500 focus:ring-4 focus:ring-accent-500/10 dark:border-editorial-sandDark dark:bg-editorial-dark dark:text-white" />
                    </span>
                  </label>

                  <label className="block space-y-2">
                    <span className="flex items-center justify-between gap-3 text-sm font-bold text-editorial-ink dark:text-slate-200">
                      <span>{isVi ? 'Mật khẩu' : 'Password'}</span>
                      {!isRegister && <button type="button" onClick={() => setErrorMsg(isVi ? 'Nếu quên mật khẩu, hãy liên hệ quản trị viên để được hỗ trợ.' : 'If you forgot your password, contact the administrator for help.')} className="text-xs font-bold text-accent-700 hover:underline dark:text-accent-300">{isVi ? 'Quên mật khẩu?' : 'Forgot password?'}</button>}
                    </span>
                    <span className="relative block">
                      <LockKeyhole className="auth-icon pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-editorial-inkMuted" aria-hidden="true" />
                      <input type={showPassword ? 'text' : 'password'} required minLength={6} autoComplete={isRegister ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" className="h-12 w-full border border-editorial-sand bg-editorial-creamSoft py-3 pl-11 pr-12 text-base font-medium text-editorial-ink outline-none transition-colors placeholder:text-editorial-inkMuted/70 focus:border-accent-500 focus:ring-4 focus:ring-accent-500/10 dark:border-editorial-sandDark dark:bg-editorial-dark dark:text-white" />
                      <button type="button" onClick={() => setShowPassword((value) => !value)} className="auth-icon absolute right-3.5 top-3.5 text-editorial-inkMuted transition-colors hover:text-editorial-ink dark:hover:text-white" aria-label={showPassword ? (isVi ? 'Ẩn mật khẩu' : 'Hide password') : (isVi ? 'Hiện mật khẩu' : 'Show password')}>
                        {showPassword ? <EyeOff className="auth-icon h-5 w-5" aria-hidden="true" /> : <Eye className="auth-icon h-5 w-5" aria-hidden="true" />}
                      </button>
                    </span>
                  </label>

                  <div className="flex items-start gap-2.5 border-l-2 border-growth-500 bg-editorial-creamSoft px-3.5 py-3 text-sm leading-relaxed text-editorial-inkMuted dark:bg-editorial-dark dark:text-slate-300">
                    <ShieldCheck className="auth-icon mt-0.5 h-4 w-4 shrink-0 text-growth-600 dark:text-growth-300" aria-hidden="true" />
                    <span>{isRegister ? (isVi ? 'Mật khẩu tối thiểu 6 ký tự. Dữ liệu học tập chỉ gắn với tài khoản của bạn.' : 'Use at least 6 characters. Your learning data stays scoped to your account.') : (isVi ? 'Đăng nhập để tiếp tục đúng lộ trình và lưu kết quả học.' : 'Sign in to keep your learning path and save results.')}</span>
                  </div>

                  <button type="submit" disabled={loading} className="flex min-h-12 w-full items-center justify-center gap-2 bg-editorial-dark px-5 py-3.5 text-base font-bold text-white shadow-soft-sm transition-colors hover:bg-editorial-darkSoft disabled:cursor-not-allowed disabled:opacity-60 dark:bg-accent-600 dark:hover:bg-accent-500">
                    {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : (isRegister ? <UserPlus className="auth-icon h-5 w-5" aria-hidden="true" /> : <LogIn className="auth-icon h-5 w-5" aria-hidden="true" />)}
                    <span>{isRegister ? (isVi ? 'Tạo tài khoản miễn phí' : 'Create free account') : (isVi ? 'Đăng nhập vào ECU' : 'Sign in to ECU')}</span>
                    {!loading && <ArrowRight className="auth-icon h-4 w-4" aria-hidden="true" />}
                  </button>
                </form>

                <p className="border-t border-editorial-sand pt-5 text-center text-sm text-editorial-inkMuted dark:border-editorial-sandDark dark:text-slate-300">
                  {isRegister ? (isVi ? 'Đã có tài khoản?' : 'Already have an account?') : (isVi ? 'Chưa có tài khoản?' : "Don't have an account?")}{' '}
                  <button type="button" onClick={() => setAuthMode(isRegister ? 'login' : 'register')} className="font-bold text-accent-700 hover:underline dark:text-accent-300">
                    {isRegister ? (isVi ? 'Đăng nhập ngay' : 'Sign in') : (isVi ? 'Đăng ký miễn phí' : 'Create one')}
                  </button>
                </p>
              </div>
            </div>

            <p className="mt-4 text-center text-xs leading-relaxed text-editorial-inkMuted dark:text-slate-400">
              {isVi ? 'English Club of UTT · Lưu tiến độ học tập theo từng tài khoản.' : 'English Club of UTT · Keep learning progress with your account.'}
            </p>
          </section>
        </main>
      </div>
    </div>
  );
};
