import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  BarChart3, 
  History as HistoryIcon, 
  Banknote, 
  Settings as SettingsIcon,
  Wallet,
  Target,
  ShieldAlert
} from 'lucide-react';
import Dock from './Dock';
import BottomNav from './BottomNav';
import styles from './Layout.module.css';

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { 
      icon: <LayoutDashboard size={22} />, 
      label: 'Home', 
      onClick: () => navigate('/dashboard'),
      active: location.pathname === '/dashboard'
    },
    { 
      icon: <BarChart3 size={22} />, 
      label: 'Analitik', 
      onClick: () => navigate('/analytics'),
      active: location.pathname === '/analytics'
    },
    { 
      icon: <Wallet size={22} />, 
      label: 'Akun', 
      onClick: () => navigate('/accounts'),
      active: location.pathname === '/accounts'
    },
    { 
      icon: <HistoryIcon size={22} />, 
      label: 'Aktivitas', 
      onClick: () => navigate('/history'),
      active: location.pathname === '/history'
    },
    { 
      icon: <Target size={22} />, 
      label: 'Target', 
      onClick: () => navigate('/goals'),
      active: location.pathname === '/goals'
    },
    { 
      icon: <Banknote size={22} />, 
      label: 'Hutang & Piutang', 
      onClick: () => navigate('/loans'),
      active: location.pathname === '/loans'
    },
    { 
      icon: <SettingsIcon size={22} />, 
      label: 'Pengaturan', 
      onClick: () => navigate('/settings'),
      active: location.pathname === '/settings'
    },
    { 
      icon: <ShieldAlert size={22} />, 
      label: 'Admin', 
      onClick: () => navigate('/admin'),
      active: location.pathname === '/admin'
    },
  ];

  return (
    <div className={styles.layout}>
      <Dock items={navItems} />
      <main className={styles.main}>
        <div className={styles.content}>
          {children}
        </div>
      </main>
      <BottomNav />
    </div>
  );
};

export default Layout;
