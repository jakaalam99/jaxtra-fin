import React, { useState, useEffect } from 'react';
import { X, Save, Trash2 } from 'lucide-react';
import styles from './AccountModal.module.css';

const AccountModal = ({ isOpen, onClose, onSave, onDelete, editingAccount, userId }) => {
  const [formData, setFormData] = useState({
    name: '',
    type: 'bank',
    balance: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editingAccount) {
      setFormData({
        name: editingAccount.name || '',
        type: editingAccount.type || 'bank',
        balance: editingAccount.balance ? editingAccount.balance.toLocaleString('id-ID') : '',
      });
    } else {
      setFormData({
        name: '',
        type: 'bank',
        balance: '',
      });
    }
  }, [editingAccount, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...formData,
        balance: parseFloat(formData.balance.toString().replace(/\./g, '')) || 0,
        user_id: userId,
      };
      if (editingAccount?.id) payload.id = editingAccount.id;

      await onSave(payload);
      onClose();
    } catch (error) {
      console.error('Error saving account:', error);
      alert('Gagal menyimpan akun: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Apakah Anda yakin ingin menghapus akun ini? Semua transaksi terkait akan tetap ada tetapi akun tidak akan tersedia lagi.')) {
      setLoading(true);
      try {
        await onDelete(editingAccount.id);
        onClose();
      } catch (error) {
        console.error('Error deleting account:', error);
        alert('Gagal menghapus akun: ' + error.message);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleAmountChange = (e) => {
    const value = e.target.value.replace(/\./g, '');
    if (value === '' || /^\d+$/.test(value)) {
      setFormData({ 
        ...formData, 
        balance: value ? parseInt(value).toLocaleString('id-ID') : '' 
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          <h2>{editingAccount ? 'Ubah Akun' : 'Tambah Akun Baru'}</h2>
          <button onClick={onClose} className={styles.closeBtn}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGroup}>
            <label>Nama Akun</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Contoh: BCA, Mandiri, Pocket"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label>Tipe Akun</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
            >
              <option value="bank">Bank</option>
              <option value="e-wallet">E-Wallet</option>
              <option value="cash">Tunai (Cash)</option>
            </select>
          </div>

          <div className={styles.formGroup}>
            <label>Saldo Awal</label>
            <div className={styles.numberInput}>
              <span>Rp</span>
              <input
                type="text"
                value={formData.balance}
                onChange={handleAmountChange}
                placeholder="0"
                required
              />
            </div>
          </div>

          <div className={styles.modalActions}>
            {editingAccount && (
              <button 
                type="button" 
                onClick={handleDelete} 
                className={styles.deleteBtn}
                disabled={loading}
              >
                <Trash2 size={18} /> Hapus
              </button>
            )}
            <button 
              type="submit" 
              className="btn-primary" 
              disabled={loading}
              style={{ marginLeft: 'auto' }}
            >
              <Save size={18} /> {loading ? 'Menyimpan...' : 'Simpan Akun'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AccountModal;
