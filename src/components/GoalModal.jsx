import React, { useState, useEffect } from 'react';
import { X, Save, Trash2, Calendar } from 'lucide-react';
import styles from './GoalModal.module.css';

const GoalModal = ({ isOpen, onClose, onSave, onDelete, editingGoal, userId }) => {
  const [formData, setFormData] = useState({
    name: '',
    target_amount: '',
    deadline: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editingGoal) {
      setFormData({
        name: editingGoal.name || '',
        target_amount: editingGoal.target_amount ? editingGoal.target_amount.toLocaleString('id-ID') : '',
        deadline: editingGoal.deadline ? new Date(editingGoal.deadline).toISOString().split('T')[0] : '',
      });
    } else {
      setFormData({
        name: '',
        target_amount: '',
        deadline: '',
      });
    }
  }, [editingGoal, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...formData,
        target_amount: parseFloat(formData.target_amount.toString().replace(/\./g, '')) || 0,
        user_id: userId,
      };
      if (editingGoal?.id) payload.id = editingGoal.id;

      await onSave(payload);
      onClose();
    } catch (error) {
      console.error('Error saving goal:', error);
      alert('Gagal menyimpan target: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Apakah Anda yakin ingin menghapus target menabung ini?')) {
      setLoading(true);
      try {
        await onDelete(editingGoal.id);
        onClose();
      } catch (error) {
        console.error('Error deleting goal:', error);
        alert('Gagal menghapus target: ' + error.message);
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
        target_amount: value ? parseInt(value).toLocaleString('id-ID') : '' 
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          <h2>{editingGoal ? 'Ubah Target' : 'Tambah Target Baru'}</h2>
          <button onClick={onClose} className={styles.closeBtn}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.formGroup}>
            <label>Nama Target</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Contoh: Beli Laptop Baru, Dana Darurat"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label>Jumlah Target</label>
            <div className={styles.numberInput}>
              <span>Rp</span>
              <input
                type="text"
                value={formData.target_amount}
                onChange={handleAmountChange}
                placeholder="0"
                required
              />
            </div>
          </div>

          <div className={styles.formGroup}>
            <label>Deadline (Opsional)</label>
            <div className={styles.dateInput}>
              <Calendar size={18} />
              <input
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
              />
            </div>
          </div>

          <div className={styles.modalActions}>
            {editingGoal && (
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
              <Save size={18} /> {loading ? 'Menyimpan...' : 'Simpan Target'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default GoalModal;
