import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { accountService } from '../services/accountService';
import { Plus, Wallet, Building, CreditCard, Trash2, Edit } from 'lucide-react';
import AccountModal from '../components/AccountModal';
import BorderGlow from '../components/BorderGlow';
import styles from './Accounts.module.css';

const Accounts = () => {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);

  useEffect(() => {
    if (user) fetchAccounts();
  }, [user]);

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const data = await accountService.getAccounts(user.id);
      setAccounts(data);
    } catch (error) {
      console.error('Error fetching accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (accountData) => {
    try {
      if (accountData.id) {
        await accountService.updateAccount(accountData.id, accountData);
      } else {
        await accountService.addAccount(accountData);
      }
      fetchAccounts();
    } catch (error) {
      console.error('Error saving account:', error);
      throw error;
    }
  };

  const handleDelete = async (id) => {
    try {
      await accountService.deleteAccount(id);
      fetchAccounts();
    } catch (error) {
      console.error('Error deleting account:', error);
      throw error;
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(val || 0).replace('Rp', 'Rp\u00A0');
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1>Akun & Saldo</h1>
          <p>Kelola rekening bank dan dompet digital Anda</p>
        </div>
        <button 
          className="btn-primary"
          onClick={() => {
            setEditingAccount(null);
            setIsModalOpen(true);
          }}
        >
          <Plus size={20} /> Tambah Akun
        </button>
      </header>

      <div className={styles.statsGrid}>
        <BorderGlow 
          backgroundColor="#0B0F2A" 
          borderRadius={24} 
          glowColor="224 79 56" 
          glowIntensity={0.5}
        >
          <div className={styles.statCard}>
            <span>Total Saldo Gabungan</span>
            <h2>{formatCurrency(accounts.reduce((sum, a) => sum + parseFloat(a.balance), 0))}</h2>
          </div>
        </BorderGlow>
      </div>

      <div className={styles.accountsGrid}>
        {accounts.map(acc => (
          <BorderGlow 
            key={acc.id} 
            backgroundColor="#0B0F2A" 
            borderRadius={20} 
            glowColor={acc.type === 'bank' ? "224 79 56" : (acc.type === 'cash' ? "160 84 39" : "38 92 50")} 
            glowIntensity={0.4}
          >
            <div className={styles.accountCard}>
              <div className={styles.accHeader}>
                <div className={styles.accIcon}>
                  {acc.type === 'bank' ? <Building size={24} /> : (acc.type === 'cash' ? <Wallet size={24} /> : <CreditCard size={24} />)}
                </div>
                <div className={styles.accMeta}>
                  <h3>{acc.name}</h3>
                  <span>{acc.type === 'bank' ? 'Bank' : (acc.type === 'e-wallet' ? 'E-Wallet' : 'Tunai')}</span>
                </div>
                <div className={styles.accActions}>
                  <button 
                    onClick={() => {
                      setEditingAccount(acc);
                      setIsModalOpen(true);
                    }}
                  >
                    <Edit size={16} />
                  </button>
                </div>
              </div>
              <div className={styles.accAmount}>
                {formatCurrency(acc.balance)}
              </div>
            </div>
          </BorderGlow>
        ))}
        {accounts.length === 0 && !loading && (
          <div className={styles.empty}>Belum ada akun. Klik "Tambah Akun" untuk memulai.</div>
        )}
      </div>

      <AccountModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        onDelete={handleDelete}
        editingAccount={editingAccount}
        userId={user?.id}
      />
    </div>
  );
};

export default Accounts;
