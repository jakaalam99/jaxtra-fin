import React, { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { categoryService } from '../services/categoryService';
import { accountService } from '../services/accountService';
import styles from './TransactionModal.module.css';

const TransactionModal = ({ isOpen, onClose, onAdd, onUpdate, userId, editingTransaction }) => {
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense'); // expense, income, transfer
  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [category, setCategory] = useState('');
  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchInitialData();
    }
  }, [isOpen, userId]);

  const fetchInitialData = async () => {
    try {
      const [cats, accts] = await Promise.all([
        categoryService.getCategories(userId),
        accountService.getAccounts(userId)
      ]);
      setCategories(cats);
      setAccounts(accts);
      
      if (editingTransaction) {
        setAmount(editingTransaction.amount.toLocaleString('id-ID'));
        setType(editingTransaction.type);
        setCategory(editingTransaction.category_name);
        setAccountId(editingTransaction.account_id);
        setToAccountId(editingTransaction.to_account_id || '');
        setDate(editingTransaction.date);
        setNotes(editingTransaction.notes || '');
      } else {
        const defaultCat = cats.find(c => c.type === (type === 'transfer' ? 'expense' : type))?.name || '';
        setCategory(defaultCat);
        const defaultAcc = accts.find(a => a.is_default)?.id || accts[0]?.id || '';
        setAccountId(defaultAcc);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  const handleAmountChange = (e) => {
    const value = e.target.value.replace(/\./g, '');
    if (value === '' || /^\d+$/.test(value)) {
      setAmount(value ? parseInt(value).toLocaleString('id-ID') : '');
    }
  };

  if (!isOpen) return null;


  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const parsedAmount = parseFloat(amount.replace(/\./g, ''));
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        alert('Mohon masukkan jumlah yang valid (lebih dari 0)');
        setLoading(false);
        return;
      }

      if (!accountId) {
        alert('Mohon pilih akun sumber');
        setLoading(false);
        return;
      }

      if (type === 'transfer' && !toAccountId) {
        alert('Mohon pilih akun tujuan');
        setLoading(false);
        return;
      }

      const txData = {
        user_id: userId,
        amount: parsedAmount,
        type,
        category_name: type === 'transfer' ? 'Transfer' : category,
        account_id: accountId,
        to_account_id: type === 'transfer' ? toAccountId : null,
        date,
        notes: notes || null
      };

      if (editingTransaction) {
        await onUpdate(editingTransaction.id, txData);
      } else {
        await onAdd(txData);
      }
      onClose();
    } catch (error) {
      console.error('Error saving transaction:', error);
      alert(`Gagal menyimpan transaksi: ${error.message || 'Error tidak diketahui'}`);
    } finally {
      setLoading(false);
    }
  };



  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>{editingTransaction ? 'Ubah Transaksi' : 'Tambah Transaksi'}</h2>
          <button onClick={onClose}><X size={24} /></button>
        </div>


        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.typeToggle}>
            <button 
              type="button"
              className={type === 'expense' ? styles.activeExpense : ''} 
              onClick={() => setType('expense')}
            >
              Pengeluaran
            </button>
            <button 
              type="button"
              className={type === 'income' ? styles.activeIncome : ''} 
              onClick={() => setType('income')}
            >
              Pendapatan
            </button>
            <button 
              type="button"
              className={type === 'transfer' ? styles.activeTransfer : ''} 
              onClick={() => setType('transfer')}
            >
              Transfer
            </button>
          </div>

          <div className={styles.inputGroup}>
            <label>Jumlah (Rp)</label>
            <input 
              type="text" 
              placeholder="0" 
              value={amount}
              onChange={handleAmountChange}
              required
              autoFocus
            />
          </div>

          <div className={styles.grid2}>
            <div className={styles.inputGroup}>
              <label>{type === 'transfer' ? 'Dari Akun' : 'Akun'}</label>
              <select value={accountId} onChange={e => setAccountId(e.target.value)} required>
                <option value="">Pilih Akun</option>
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id}>{acc.name} (Rp {parseFloat(acc.balance).toLocaleString('id-ID')})</option>
                ))}
              </select>
            </div>

            {type === 'transfer' && (
              <div className={styles.inputGroup}>
                <label>Ke Akun</label>
                <select value={toAccountId} onChange={e => setToAccountId(e.target.value)} required>
                  <option value="">Pilih Akun Tujuan</option>
                  {accounts.filter(a => a.id !== accountId).map(acc => (
                    <option key={acc.id} value={acc.id}>{acc.name} (Rp {parseFloat(acc.balance).toLocaleString('id-ID')})</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {type !== 'transfer' && (
            <div className={styles.inputGroup}>
              <label>Kategori</label>
              <select value={category} onChange={e => setCategory(e.target.value)} required>
                <option value="">Pilih kategori</option>
                {categories.filter(c => c.type === type).map(cat => (
                  <option key={cat.id} value={cat.name}>{cat.name}</option>
                ))}
              </select>
            </div>
          )}


          <div className={styles.inputGroup}>
            <label>Tanggal</label>
            <input 
              type="date" 
              value={date}
              onChange={e => setDate(e.target.value)}
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label>Catatan (Opsional)</label>
            <textarea 
              placeholder="Keterangan transaksi..." 
              value={notes}
              onChange={e => setNotes(e.target.value)}
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <Loader2 className={styles.spin} /> : (editingTransaction ? 'Simpan Perubahan' : 'Simpan Transaksi')}
          </button>

        </form>
      </div>
    </div>
  );
};

export default TransactionModal;
