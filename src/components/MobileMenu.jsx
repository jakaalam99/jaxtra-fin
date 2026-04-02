import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  X, 
  Wallet, 
  Target, 
  Banknote, 
  ShieldCheck, 
  LogOut,
  LayoutDashboard,
  History,
  PieChart,
  Settings
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import styles from './MobileMenu.module.css';

const MobileMenu = ({ isOpen, onClose }) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleSignOut = async () => {
    await signOut();
    onClose();
    navigate('/auth');
  };

  const menuItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/accounts', icon: Wallet, label: 'Akun Saya' },
    { to: '/history', icon: History, label: 'Riwayat' },
    { to: '/goals', icon: Target, label: 'Target Menabung' },
    { to: '/analytics', icon: PieChart, label: 'Analitik' },
    { to: '/loans', icon: Banknote, label: 'Hutang & Cicilan' },
    { to: '/settings', icon: Settings, label: 'Pengaturan' }
  ];

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.drawer} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h3>Menu Utama</h3>
          <button onClick={onClose} className={styles.closeBtn}>
            <X size={24} />
          </button>
        </div>
        
        <div className={styles.nav}>
          {menuItems.map((item) => (
            <NavLink 
              key={item.to} 
              to={item.to} 
              onClick={onClose}
              className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          ))}
          
          {user?.profile?.role === 'admin' && (
            <NavLink 
              to="/admin" 
              onClick={onClose}
              className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
            >
              <ShieldCheck size={20} />
              <span>Kontrol Admin</span>
            </NavLink>
          )}
        </div>

        <div className={styles.footer}>
          <button onClick={handleSignOut} className={styles.logoutBtn}>
            <LogOut size={20} />
            <span>Keluar Akun</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MobileMenu;
