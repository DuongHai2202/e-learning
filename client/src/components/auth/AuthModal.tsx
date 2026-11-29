'use client';

import React, { useState, useEffect } from 'react';
import { useLearning } from '../../context/LearningContext';
import {
  X,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  onClose
}) => {
  const { language, loginUser, registerUser } = useLearning();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    setMode(initialMode);
    setErrorMsg('');
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const ok = await loginUser(email, password);
        if (ok) {
          onClose();
        } else {
          setErrorMsg(
            language === 'vi'
              ? 'Email hoặc mật khẩu không chính xác. Vui lòng thử lại.'
              : 'Invalid email or password. Please try again.'
          );
        }
      } else {
        if (!name.trim()) {
          setErrorMsg(language === 'vi' ? 'Vui lòng nhập họ tên của bạn.' : 'Please enter your name.');
          setLoading(false);
          return;
        }
        const ok = await registerUser(email, password, name);
        if (ok) {
          onClose();
        } else {
          setErrorMsg(
            language === 'vi'
              ? 'Không thể tạo tài khoản. Địa chỉ email này có thể đã được đăng ký.'
              : 'Registration failed. This email may already be in use.'
          );
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during authentication.');
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = async () => {
    setEmail('student@vividenglish.edu.vn');
    setPassword('123456');
    setMode('login');
    setErrorMsg('');
    setLoading(true);
    try {
      const ok = await loginUser('student@vividenglish.edu.vn', '123456');
      if (ok) onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-editorial-ink/60 dark:bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div 
        className="w-full max-w-[420px] bg-white dark:bg-editorial-darkSoft rounded-2xl border border-editorial-sand dark:border-editorial-sandDark shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 relative"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header Section */}
        <div className="p-6 pb-4 border-b border-editorial-sand/60 dark:border-editorial-sandDark/60">
          <div className="flex items-center justify-between">
            {/* Brand Logo */}
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-editorial-ink dark:bg-white text-white dark:text-editorial-ink flex items-center justify-center font-heading font-extrabold text-xs shadow-xs">
                V
              </div>
              <span className="font-heading font-extrabold text-base text-editorial-ink dark:text-white tracking-tight">
                Vivid<span className="text-accent-500">English</span>
              </span>
            </div>

            <button
              onClick={onClose}
              className="w-7 h-7 rounded-md flex items-center justify-center text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Segmented Mode Switcher */}
          <div className="mt-5 p-1 bg-editorial-cream dark:bg-editorial-dark rounded-xl grid grid-cols-2 gap-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`py-1.5 rounded-lg transition-all ${
                mode === 'login'
                  ? 'bg-white dark:bg-editorial-darkSoft text-editorial-ink dark:text-white shadow-xs font-bold'
                  : 'text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'
              }`}
            >
              {language === 'vi' ? 'Đăng nhập' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
              }}
              className={`py-1.5 rounded-lg transition-all ${
                mode === 'register'
                  ? 'bg-white dark:bg-editorial-darkSoft text-editorial-ink dark:text-white shadow-xs font-bold'
                  : 'text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white'
              }`}
            >
              {language === 'vi' ? 'Tạo tài khoản' : 'Sign Up'}
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">

          {/* 1-Click Demo Account Quick Access Card */}
          <div className="p-3 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-editorial-cream/70 dark:bg-editorial-dark/60 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-full bg-accent-100 text-accent-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                HD
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-editorial-ink dark:text-white truncate flex items-center gap-1.5">
                  <span>Hải Dương (Học viên mẫu)</span>
                  <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-editorial-sand dark:bg-editorial-sandDark text-editorial-inkMuted dark:text-slate-300 font-semibold">
                    B1
                  </span>
                </div>
                <div className="text-[11px] text-editorial-inkMuted dark:text-slate-400 truncate font-mono">
                  student@vividenglish.edu.vn
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFillDemo}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg bg-editorial-ink hover:bg-black text-white dark:bg-white dark:text-editorial-ink font-semibold text-xs transition-colors shrink-0 shadow-xs flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3 text-accent-500" />
              <span>{language === 'vi' ? 'Vào thử' : 'Demo'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 my-1">
            <div className="flex-1 h-px bg-editorial-sand dark:bg-editorial-sandDark" />
            <span className="text-[11px] text-editorial-inkMuted font-medium">
              {mode === 'login'
                ? (language === 'vi' ? 'hoặc tiếp tục với email' : 'or continue with email')
                : (language === 'vi' ? 'thông tin tài khoản mới' : 'enter account details')}
            </span>
            <div className="flex-1 h-px bg-editorial-sand dark:bg-editorial-sandDark" />
          </div>

          {/* Validation Alert */}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-pitfall-50 dark:bg-pitfall-500/10 border border-pitfall-500/30 text-xs text-pitfall-600 dark:text-pitfall-500 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-pitfall-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-editorial-ink dark:text-slate-300 block">
                  {language === 'vi' ? 'Họ và tên của bạn' : 'Full Name'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-editorial-inkMuted absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={language === 'vi' ? 'Ví dụ: Nguyễn Văn A' : 'e.g. Eleanor Vance'}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-dark text-xs font-medium text-editorial-ink dark:text-white placeholder:text-editorial-inkMuted/60 focus:outline-none focus:border-accent-500 transition-colors"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-editorial-ink dark:text-slate-300 block">
                {language === 'vi' ? 'Địa chỉ Email' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-editorial-inkMuted absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-dark text-xs font-medium text-editorial-ink dark:text-white placeholder:text-editorial-inkMuted/60 focus:outline-none focus:border-accent-500 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-editorial-ink dark:text-slate-300 block">
                  {language === 'vi' ? 'Mật khẩu' : 'Password'}
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() =>
                      setErrorMsg(
                        language === 'vi'
                          ? 'Mẹo nhanh: Nhấn "Đăng nhập 1 chạm (Hải Dương)" bên trên để vào học ngay, hoặc đăng ký tài khoản mới chỉ với 10 giây.'
                          : 'Quick tip: Use the 1-Click Demo Student button above or create a new account.'
                      )
                    }
                    className="text-[11px] text-accent-600 dark:text-accent-500 hover:underline"
                  >
                    {language === 'vi' ? 'Quên mật khẩu?' : 'Forgot?'}
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-editorial-inkMuted absolute left-3 top-2.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-9 py-2 rounded-xl border border-editorial-sand dark:border-editorial-sandDark bg-white dark:bg-editorial-dark text-xs font-medium text-editorial-ink dark:text-white placeholder:text-editorial-inkMuted/60 focus:outline-none focus:border-accent-500 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-editorial-inkMuted hover:text-editorial-ink dark:hover:text-white"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 rounded-xl bg-accent-500 hover:bg-accent-600 active:translate-y-0.5 text-white font-semibold text-xs shadow-xs transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>
                    {mode === 'login'
                      ? (language === 'vi' ? 'Đăng nhập vào Hệ thống' : 'Sign In')
                      : (language === 'vi' ? 'Hoàn tất Đăng ký' : 'Create Free Account')}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

        </div>

        {/* Modal Footer */}
        <div className="p-3.5 bg-editorial-cream/70 dark:bg-editorial-dark border-t border-editorial-sand/60 dark:border-editorial-sandDark/60 text-center text-xs">
          {mode === 'login' ? (
            <p className="text-editorial-inkMuted">
              {language === 'vi' ? 'Chưa có tài khoản?' : "Don't have an account?"}{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg('');
                }}
                className="text-accent-600 dark:text-accent-500 font-semibold hover:underline"
              >
                {language === 'vi' ? 'Đăng ký miễn phí' : 'Sign up'}
              </button>
            </p>
          ) : (
            <p className="text-editorial-inkMuted">
              {language === 'vi' ? 'Đã có tài khoản?' : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
                className="text-accent-600 dark:text-accent-500 font-semibold hover:underline"
              >
                {language === 'vi' ? 'Đăng nhập ngay' : 'Log in'}
              </button>
            </p>
          )}
        </div>

      </div>
    </div>
  );
};
