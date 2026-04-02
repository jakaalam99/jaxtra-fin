import React, { useState, useEffect } from 'react';
import { Search, Tag, Calendar, Edit2, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { transactionService } from '../services/transactionService';
import { categoryService } from '../services/categoryService';
import TransactionModal from '../components/TransactionModal';
import { CategoryIcon } from '../components/CategoryIcon';
import styles from './History.module.css';
import BorderGlow from '../components/BorderGlow';

const History = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(val || 0).replace('Rp', 'Rp\u00A0');
  };

  useEffect(() => {
    if (!user) return;
    fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch all transactions (for history, we fetch all relevant to the user)
      const { data: txs, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });
        
      if (error) throw error;
      setTransactions(txs || []);

      const cats = await categoryService.getCategories(user.id);
      setCategories(cats || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (deletingId !== id) {
      setDeletingId(id);
      // Reset after 3 seconds if not confirmed
      setTimeout(() => setDeletingId(prev => prev === id ? null : prev), 3000);
      return;
    }

    try {
      setLoading(true);
      await transactionService.deleteTransaction(id);
      setTransactions(transactions.filter(t => t.id !== id));
      setDeletingId(null);
    } catch (err) {
      console.error('Delete error for ID:', id, err);
      alert('Gagal menghapus transaksi. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (tx) => {
    setEditingTransaction(tx);
    setIsModalOpen(true);
  };

  const handleUpdate = async (id, updates) => {
    try {
      await transactionService.updateTransaction(id, updates);
      await fetchData();
      setIsModalOpen(false);
      setEditingTransaction(null);
    } catch (err) {
      alert('Update failed');
    }
  };


  const filteredTransactions = transactions.filter(t => {
    const searchStr = searchTerm.toLowerCase();
    const matchesSearch = 
      (t.notes || '').toLowerCase().includes(searchStr) || 
      (t.category_name || '').toLowerCase().includes(searchStr) ||
      (t.amount || '').toString().includes(searchStr);
      
    const matchesType = filterType === 'all' || t.type === filterType;
    const matchesCategory = filterCategory === 'all' || t.category_name === filterCategory;
    
    let matchesDate = true;
    if (startDate) matchesDate = matchesDate && new Date(t.date) >= new Date(startDate);
    if (endDate) matchesDate = matchesDate && new Date(t.date) <= new Date(endDate);
    
    return matchesSearch && matchesType && matchesCategory && matchesDate;
  });


  if (!user) return null;

  return (
    <div className={styles.container}>
        <header className={styles.header}>
          <h1>Riwayat Transaksi</h1>
          <div className={styles.filterSection}>
            <div className={styles.topFilters}>
              <div className={styles.searchBox}>
                <Search size={18} />
                <input 
                  type="text" 
                  placeholder="Cari transaksi..." 
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
              <div className={styles.typeSelector}>
                <select value={filterType} onChange={e => setFilterType(e.target.value)}>
                  <option value="all">Semua Tipe</option>
                  <option value="income">Pendapatan</option>
                  <option value="expense">Pengeluaran</option>
                </select>
              </div>
              <div className={styles.categorySelector}>
                <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
                  <option value="all">Semua Kategori</option>
                  {categories.map(cat => (
                    <option key={cat.id || cat.name} value={cat.name}>{cat.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className={styles.dateFilters}>
              <div className={styles.dateInput}>
                <span>Dari:</span>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
              </div>
              <div className={styles.dateInput}>
                <span>Sampai:</span>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
              </div>
              <button 
                className={styles.resetBtn} 
                onClick={() => { setStartDate(''); setEndDate(''); setFilterCategory('all'); setFilterType('all'); setSearchTerm(''); }}
              >
                Reset
              </button>
            </div>
          </div>
        </header>

        <div className={styles.tableCardContainer}>
          <BorderGlow
            glowColor="224 79 56"
            backgroundColor="#0B0F2A"
            borderRadius={24}
            glowRadius={60}
          >
            <div className={styles.tableCard}>
              <div className={styles.tableHeader}>
                <span>Transaksi</span>
                <span>Kategori</span>
                <span>Tanggal</span>
                <span>Jumlah</span>
                <span>Aksi</span>
              </div>
              <div className={styles.list}>
                {filteredTransactions.map(tx => {
                  const category = categories.find(c => c.name === tx.category_name);
                  return (
                    <div key={tx.id} className={styles.row}>
                      <div className={styles.txInfo}>
                        <div className={styles.categoryIcon} style={{ background: (category?.color || '#94A3B8') + '20', color: category?.color || '#94A3B8' }}>
                          <CategoryIcon name={tx.category_name} size={16} />
                        </div>
                        <div className={styles.txDetails}>
                          <p className={styles.notes} title={tx.notes}>{tx.notes || 'Tanpa catatan'}</p>
                          <span className={styles.type}>{tx.type === 'income' ? 'Pendapatan' : 'Pengeluaran'}</span>
                        </div>
                      </div>
                  <div className={styles.category}>{tx.category_name}</div>
                  <div className={styles.date}>
                    <Calendar size={14} />
                    {new Date(tx.date).toLocaleDateString('id-ID')}
                  </div>
                  <div className={`${styles.amount} ${tx.type === 'income' ? styles.income : styles.expense}`}>
                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                  </div>
                  <div className={styles.rowActions}>
                    <button onClick={() => handleEdit(tx)} className={styles.editBtn}>
                      <Edit2 size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(tx.id)} 
                      className={`${styles.deleteBtn} ${deletingId === tx.id ? styles.confirmDelete : ''}`}
                      title={deletingId === tx.id ? "Konfirmasi Hapus" : "Hapus Transaksi"}
                    >
                      {deletingId === tx.id ? <span className={styles.confirmText}>Yakin?</span> : <Trash2 size={18} />}
                    </button>
                  </div>
                </div>
              );
            })}
            {filteredTransactions.length === 0 && (
              <div className={styles.empty}>Tidak ada transaksi ditemukan</div>
            )}
          </div>
        </div>
      </BorderGlow>
    </div>

        <TransactionModal 
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingTransaction(null);
          }}
          onUpdate={handleUpdate}
          editingTransaction={editingTransaction}
          userId={user.id}
        />
      </div>
  );
};

export default History;
