import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, History, PieChart, Wallet, Target, Settings, LogOut, ShieldCheck, Banknote } from 'lucide-react';

import { useAuth } from '../contexts/AuthContext';
import styles from './Sidebar.module.css';

const Sidebar = () => {
  const { user, signOut } = useAuth();

  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <span className="gradient-text">Jaxtra Fin</span>
      </div>
      
      <nav className={styles.nav}>
        <NavLink to="/dashboard" className={({ isActive }) => isActive ? styles.active : ''}>
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </NavLink>
        <NavLink to="/accounts" className={({ isActive }) => isActive ? styles.active : ''}>
          <Wallet size={20} />
          <span>Akun Saya</span>
        </NavLink>
        <NavLink to="/history" className={({ isActive }) => isActive ? styles.active : ''}>
          <History size={20} />
          <span>Riwayat</span>
        </NavLink>
        <NavLink to="/goals" className={({ isActive }) => isActive ? styles.active : ''}>
          <Target size={20} />
          <span>Target Menabung</span>
        </NavLink>
        <NavLink to="/analytics" className={({ isActive }) => isActive ? styles.active : ''}>
          <PieChart size={20} />
          <span>Analitik</span>
        </NavLink>
        <NavLink to="/loans" className={({ isActive }) => isActive ? styles.active : ''}>
          <Banknote size={20} />
          <span>Hutang & Piutang</span>
        </NavLink>
        <NavLink to="/settings" className={({ isActive }) => isActive ? styles.active : ''}>
          <Settings size={20} />
          <span>Pengaturan</span>
        </NavLink>
        {user?.profile?.role === 'admin' && (
          <NavLink to="/admin" className={({ isActive }) => isActive ? styles.active : ''}>
            <ShieldCheck size={20} />
            <span>Kontrol Admin</span>
          </NavLink>
        )}
      </nav>


      <div className={styles.footer}>
        <button onClick={handleSignOut} className={styles.logoutBtn}>
          <LogOut size={20} />
          <span>Keluar</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
