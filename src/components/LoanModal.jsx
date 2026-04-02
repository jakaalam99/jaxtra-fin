import React, { useState, useEffect } from 'react';
import { X, Trash2, Loader2 } from 'lucide-react';
import styles from './Modal.module.css'; // Reusing standard modal styles

const LoanModal = ({ isOpen, onClose, onSave, onDelete, editingLoan, userId }) => {
  const [formData, setFormData] = useState({
    name: '',
    type: 'debt',
    total_amount: '',
    current_balance: '',
    due_date: '',
    description: '',
    responsible_person: '',
    status: 'active'
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editingLoan) {
      setFormData({
        ...editingLoan,
        total_amount: editingLoan.total_amount.toString(),
        current_balance: editingLoan.current_balance.toString(),
        description: editingLoan.description || '',
        responsible_person: editingLoan.responsible_person || '',
      });
    } else {
      setFormData({
        name: '',
        type: 'debt',
        total_amount: '',
        current_balance: '',
        due_date: '',
        description: '',
        responsible_person: '',
        status: 'active'
      });
    }
  }, [editingLoan, isOpen]);

  const handleAmountChange = (field, e) => {
    const value = e.target.value.replace(/\D/g, '');
    const formatted = value ? parseInt(value).toLocaleString('id-ID') : '';
    setFormData({ ...formData, [field]: formatted });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { id, created_at, updated_at, ...cleanFormData } = formData;
      
      const parsedTotal = parseFloat(formData.total_amount.replace(/\./g, ''));
      const parsedBalance = formData.current_balance === '' 
        ? parsedTotal 
        : parseFloat(formData.current_balance.replace(/\./g, ''));

      const payload = {
        ...cleanFormData,
        user_id: userId,
        total_amount: parsedTotal,
        current_balance: parsedBalance,
        due_date: formData.due_date || null
      };
      
      if (editingLoan) payload.id = id;

      await onSave(payload);
      onClose();
    } catch (error) {
      console.error('Save error:', error);
      alert('Gagal menyimpan data: ' + (error.message || 'Error tidak diketahui'));
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>{editingLoan ? 'Edit Hutang/Piutang' : 'Tambah Hutang/Piutang Baru'}</h2>
          <button onClick={onClose} className={styles.closeBtn}><X size={24} /></button>
        </div>

        <form onSubmit={handleSubmit} className={styles.content}>
          <div className={styles.inputGroup}>
            <label>Judul / Nama Pihak</label>
            <input 
              type="text" 
              placeholder="Contoh: Cicilan Motor, Pinjaman Teman"
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label>Penanggung Jawab / Pihak Terkait</label>
            <input 
              type="text" 
              placeholder="Sebutkan nama orang atau instansi"
              value={formData.responsible_person}
              onChange={e => setFormData({...formData, responsible_person: e.target.value})}
            />
          </div>

          <div className={styles.inputGroup}>
            <label>Keterangan / Deskripsi</label>
            <textarea 
              placeholder="Detail tambahan mengenai hutang/piutang ini"
              value={formData.description}
              onChange={e => setFormData({...formData, description: e.target.value})}
            />
          </div>

          <div className={styles.inputGroup}>
            <label>Tipe</label>
            <div className={styles.typeSelector}>
              <button 
                type="button"
                className={formData.type === 'debt' ? styles.active : ''}
                onClick={() => setFormData({...formData, type: 'debt'})}
              >
                Hutang (Saya Berhutang)
              </button>
              <button 
                type="button"
                className={formData.type === 'loan' ? styles.active : ''}
                onClick={() => setFormData({...formData, type: 'loan'})}
              >
                Piutang (Orang Lain Pinjam)
              </button>
            </div>
          </div>

          <div className={styles.grid2}>
            <div className={styles.inputGroup}>
              <label>Jumlah Total</label>
              <input 
                type="text" 
                value={formData.total_amount}
                onChange={e => handleAmountChange('total_amount', e)}
                placeholder="0"
                required
              />
            </div>
            <div className={styles.inputGroup}>
              <label>Tersisa</label>
              <input 
                type="text" 
                value={formData.current_balance}
                onChange={e => handleAmountChange('current_balance', e)}
                placeholder="Biarkan kosong jika sama dengan total"
              />
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label>Jatuh Tempo (Opsional)</label>
            <input 
              type="date" 
              value={formData.due_date}
              onChange={e => setFormData({...formData, due_date: e.target.value})}
            />
          </div>

          <div className={styles.footer}>
            {editingLoan && (
              <button 
                type="button" 
                className={styles.deleteBtn}
                onClick={() => {
                  onDelete(editingLoan.id);
                  onClose();
                }}
              >
                <Trash2 size={20} /> Hapus
              </button>
            )}
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <Loader2 className="spin" /> : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoanModal;
