import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

import styles from './AuthPage.module.css';
import { Mail, Lock, Loader2, ArrowRight, User } from 'lucide-react';


const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { signIn, signUp, user: authUser } = useAuth();

  // Redirect if already logged in but stuck on this page
  React.useEffect(() => {
    if (authUser && !loading) {
      window.location.href = '/dashboard';
    }
  }, [authUser, loading]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        const { data, error } = await signIn(email, password);
        if (error) throw error;
        if (!data.user) throw new Error('Could not retrieve user session.');
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            }
          }
        });
        if (error) throw error;
      }
    } catch (err) {
      console.error('Login form error:', err);
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }

  };


  return (
    <div className={styles.container}>
      <div className={styles.authBox}>
        <div className={styles.header}>
          <div className={styles.logo}>
            <span className="gradient-text">Jaxtra Fin</span>
          </div>
          <h1>{isLogin ? 'Selamat Datang Kembali' : 'Mulai Sekarang'}</h1>
          <p>{isLogin ? 'Masuk untuk mengelola keuangan Anda' : 'Daftar untuk mulai mencatat keuangan'}</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {!isLogin && (
            <div className={styles.inputGroup}>
              <label>Nama Lengkap</label>
              <div className={styles.inputWrapper}>
                <User size={18} className={styles.icon} />
                <input 
                  type="text" 
                  placeholder="Nama Anda" 
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required 
                />
              </div>
            </div>
          )}

          <div className={styles.inputGroup}>
            <label>Alamat Email</label>

            <div className={styles.inputWrapper}>
              <Mail size={18} className={styles.icon} />
              <input 
                type="email" 
                placeholder="email@example.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
              />
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label>Kata Sandi</label>
            <div className={styles.inputWrapper}>
              <Lock size={18} className={styles.icon} />
              <input 
                type="password" 
                placeholder="••••••••" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
            </div>
          </div>

          {error && <div className={styles.error}>{error}</div>}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <Loader2 className={styles.spin} /> : (
              <>
                {isLogin ? 'Masuk' : 'Daftar'} <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <div className={styles.footer}>
          <button onClick={() => setIsLogin(!isLogin)}>
            {isLogin ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
