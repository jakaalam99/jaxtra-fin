import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, History, PieChart, Menu } from 'lucide-react';
import MobileMenu from './MobileMenu';
import styles from './BottomNav.module.css';

const BottomNav = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <>
      <nav className={styles.bottomNav}>
        <NavLink to="/dashboard" className={({ isActive }) => isActive ? styles.active : ''}>
          <LayoutDashboard size={24} />
          <span>Utama</span>
        </NavLink>
        <NavLink to="/history" className={({ isActive }) => isActive ? styles.active : ''}>
          <History size={24} />
          <span>Riwayat</span>
        </NavLink>
        <NavLink to="/analytics" className={({ isActive }) => isActive ? styles.active : ''}>
          <PieChart size={24} />
          <span>Analitik</span>
        </NavLink>
        <button 
          className={styles.menuBtn} 
          onClick={() => setIsMenuOpen(true)}
          aria-label="Menu"
        >
          <Menu size={24} />
          <span>Menu</span>
        </button>
      </nav>

      <MobileMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
    </>
  );
};

export default BottomNav;
