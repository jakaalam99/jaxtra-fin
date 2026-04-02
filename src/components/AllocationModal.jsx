import React, { useState, useEffect } from 'react';
import { X, Loader2, Plus, Calendar, Trash2 } from 'lucide-react';
import { goalService } from '../services/goalService';
import { accountService } from '../services/accountService';
import styles from './AllocationModal.module.css';

const AllocationModal = ({ isOpen, onClose, goal, userId }) => {
  const [allocations, setAllocations] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  
  // New allocation form
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (isOpen && goal) {
      fetchData();
    }
  }, [isOpen, goal]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [allocs, accts] = await Promise.all([
        goalService.getAllocations(goal.id),
        accountService.getAccounts(userId)
      ]);
      setAllocations(allocs);
      setAccounts(accts);
      if (accts.length > 0) setAccountId(accts[0].id);
    } catch (error) {
      console.error('Error fetching allocations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAmountChange = (e) => {
    const value = e.target.value.replace(/\D/g, '');
    setAmount(value ? parseInt(value).toLocaleString('id-ID') : '');
  };

  const handleAddAllocation = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const parsedAmount = parseFloat(amount.replace(/\./g, ''));
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        alert('Masukkan jumlah yang valid');
        return;
      }

      await goalService.addAllocation({
        goal_id: goal.id,
        amount: parsedAmount,
        date,
        name: `Menabung ke ${goal.name}`,
        account_id: accountId // We might need to add account_id to goal_allocations or handle it as a transaction
      });

      // Reset form
      setAmount('');
      setIsAdding(false);
      fetchData();
    } catch (error) {
      console.error('Error adding allocation:', error);
      alert('Gagal menambah alokasi: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAllocation = async (id) => {
    if (window.confirm('Hapus riwayat menabung ini?')) {
      try {
        setLoading(true);
        await goalService.deleteAllocation(id);
        fetchData();
      } catch (error) {
        console.error('Error deleting allocation:', error);
      } finally {
        setLoading(false);
      }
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

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h2>Detail Alokasi</h2>
            <p>{goal?.name}</p>
          </div>
          <button onClick={onClose} className={styles.closeBtn}><X size={24} /></button>
        </div>

        <div className={styles.content}>
          <div className={styles.summary}>
            <div className={styles.sumItem}>
              <span>Terkumpul</span>
              <h4>{formatCurrency(goal?.current_amount)}</h4>
            </div>
            <div className={styles.sumItem}>
              <span>Target</span>
              <h4>{formatCurrency(goal?.target_amount)}</h4>
            </div>
          </div>

          <div className={styles.sectionHeader}>
            <h3>Riwayat Menabung</h3>
            {!isAdding && (
              <button 
                className={styles.addBtn}
                onClick={() => setIsAdding(true)}
              >
                <Plus size={16} /> Tabung Sekarang
              </button>
            )}
          </div>

          {isAdding && (
            <form onSubmit={handleAddAllocation} className={styles.addForm}>
              <div className={styles.inputGroup}>
                <label>Jumlah Tabungan (Rp)</label>
                <input 
                  type="text" 
                  value={amount} 
                  onChange={handleAmountChange} 
                  required 
                  autoFocus
                />
              </div>
              <div className={styles.grid2}>
                <div className={styles.inputGroup}>
                  <label>Dari Akun</label>
                  <select value={accountId} onChange={e => setAccountId(e.target.value)} required>
                    {accounts.map(acc => (
                      <option key={acc.id} value={acc.id}>{acc.name} ({formatCurrency(acc.balance)})</option>
                    ))}
                  </select>
                </div>
                <div className={styles.inputGroup}>
                  <label>Tanggal</label>
                  <input type="date" value={date} onChange={e => setDate(e.target.value)} required />
                </div>
              </div>
              <div className={styles.formActions}>
                <button type="button" onClick={() => setIsAdding(false)} className={styles.cancelBtn}>Batal</button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? <Loader2 className={styles.spin} /> : 'Simpan Tabungan'}
                </button>
              </div>
            </form>
          )}

          <div className={styles.allocationList}>
            {allocations.map(alloc => (
              <div key={alloc.id} className={styles.allocItem}>
                <div className={styles.allocInfo}>
                  <div className={styles.allocDate}>
                    <Calendar size={14} />
                    {new Date(alloc.date).toLocaleDateString('id-ID')}
                  </div>
                  <div className={styles.allocAmount}>{formatCurrency(alloc.amount)}</div>
                </div>
                <button 
                  className={styles.deleteBtn}
                  onClick={() => handleDeleteAllocation(alloc.id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            {allocations.length === 0 && !loading && (
              <div className={styles.empty}>Belum ada riwayat menabung untuk target ini.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AllocationModal;
