import React, { useState } from 'react';
import {
  Store,
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  AlertTriangle,
  Sun,
  Moon,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DEMO_INFO } from '../data/dummyData';

export default function LoginScreen() {
  const { login, showToast, theme, toggleTheme } = useStore();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFormLogin = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      await login({
        username: username.trim(),
        password,
      });
    } catch (err) {
      setErrorMsg(err.message);
      showToast(err.message, 'danger');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page-wrapper">
      <div className="login-container" style={{ maxWidth: '460px', position: 'relative' }}>
        <button
          type="button"
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
          aria-label="Ubah Tema Terang/Gelap"
          style={{ position: 'absolute', top: '16px', right: '16px' }}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        {/* Brand Header */}
        <div className="login-brand-header">
          <div className="login-logo-box">
            <Store size={32} className="login-logo-icon" />
          </div>
          <h1 className="login-brand-title">
            <span>Warung Klontong</span>
            <span className="brand-badge-red">Haji Lubis</span>
          </h1>
          <p className="login-brand-tagline">
            Sistem Point of Sale (POS) &amp; Manajemen Warung Modern
          </p>
        </div>

        {errorMsg && (
          <div className="payment-error-alert mb-4">
            <AlertTriangle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleFormLogin} className="login-form-box">
          <div className="form-group">
            <label className="form-label font-semibold">Nama Pengguna (Username)</label>
            <div className="input-with-icon">
              <User size={18} className="input-icon" />
              <input
                type="text"
                className="form-control"
                placeholder="Masukkan username..."
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label font-semibold">Kata Sandi (Password)</label>
            <div className="input-with-icon">
              <Lock size={18} className="input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                placeholder="Masukkan kata sandi..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block btn-login-submit"
            disabled={isSubmitting}
          >
            <span>{isSubmitting ? 'Memverifikasi...' : 'Masuk ke Sistem POS'}</span>
            <ArrowRight size={16} />
          </button>
        </form>

        {/* Login Footer */}
        <div className="login-footer">
          <span>{DEMO_INFO.storeName} • {DEMO_INFO.address}</span>
        </div>
      </div>
    </div>
  );
}
