import React, { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { accountService } from '../services/accountService';
import { loanService } from '../services/loanService';
import styles from './Modal.module.css';

const RepaymentModal = ({ isOpen, onClose, loan, userId, onComplete }) => {
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && userId) {
      fetchAccounts();
      if (loan) setAmount(Number(loan.current_balance || 0).toLocaleString('id-ID'));
    }
  }, [isOpen, userId, loan]);

  const fetchAccounts = async () => {
    try {
      const data = await accountService.getAccounts(userId);
      setAccounts(data || []);
      if (data && data.length > 0) setAccountId(data[0].id);
    } catch (error) {
      console.error('Error fetching accounts:', error);
    }
  };

  const handleAmountChange = (e) => {
    const value = e.target.value.replace(/\D/g, '');
    setAmount(value ? parseInt(value).toLocaleString('id-ID') : '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || !accountId) return;

    setLoading(true);
    try {
      const repaymentAmount = parseFloat(amount.replace(/\./g, ''));
      
      // Create transaction data
      const transactionData = {
        user_id: userId,
        account_id: accountId,
        amount: repaymentAmount,
        type: loan.type === 'debt' ? 'expense' : 'income', // Pay debt = Expense, Get loan back = Income
        category_name: loan.type === 'debt' ? 'Cicilan' : 'Piutang',
        notes: `Pelunasan/Cicilan: ${loan.name}`,
        date: new Date().toISOString().split('T')[0]
      };

      await loanService.addRepayment(loan.id, transactionData);
      onComplete();
      onClose();
    } catch (error) {
      alert('Gagal memproses pembayaran: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>{loan?.type === 'debt' ? 'Bayar Hutang' : 'Terima Tagihan'}</h2>
          <button onClick={onClose} className={styles.closeBtn}><X size={24} /></button>
        </div>

        <form onSubmit={handleSubmit} className={styles.content}>
          <div className={styles.inputGroup}>
            <label>Pilih Akun Pembayaran</label>
            <select 
              value={accountId} 
              onChange={e => setAccountId(e.target.value)}
              required
            >
              <option value="">Pilih Akun</option>
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} (Saldo: {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(acc.balance)})
                </option>
              ))}
            </select>
          </div>

          <div className={styles.inputGroup}>
            <label>Jumlah Bayar</label>
            <input 
              type="text" 
              value={amount}
              onChange={handleAmountChange}
              required
            />
            <small>Sisa kewajiban: {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(loan?.current_balance)}</small>
          </div>

          <div className={styles.footer}>
            <button type="button" onClick={onClose} className="btn-secondary">Batal</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <Loader2 className="spin" /> : 'Konfirmasi Pembayaran'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RepaymentModal;
