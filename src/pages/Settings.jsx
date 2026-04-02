import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { transactionService } from '../services/transactionService';
import { categoryService } from '../services/categoryService';
import { supabase } from '../lib/supabase';
import { Download, User, LogOut, Shield, Database, Tag, Plus, Trash2 } from 'lucide-react';
import styles from './Settings.module.css';


const Settings = () => {
  const { user, signOut } = useAuth();
  const [categories, setCategories] = React.useState([]);
  const [newCatName, setNewCatName] = React.useState('');
  const [newCatType, setNewCatType] = React.useState('expense');
  const [newCatColor, setNewCatColor] = React.useState('#1E5BFF');
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const cats = await categoryService.getCategories(user.id);
      setCategories(cats);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setLoading(true);
    try {
      await categoryService.addCategory({
        user_id: user.id,
        name: newCatName,
        type: newCatType,
        color: newCatColor,
        is_default: false
      });
      setNewCatName('');
      fetchCategories();
      alert('Kategori berhasil ditambahkan!');
    } catch (err) {
      console.error('Error adding category:', err);
      alert(`Gagal menambah kategori: ${err.message || 'Error tidak diketahui'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!confirm("Apakah Anda yakin? Ini tidak akan menghapus transaksi yang sudah ada, namun kategori ini tidak akan bisa dipilih lagi.")) return;
    try {
      await categoryService.deleteCategory(id);
      fetchCategories();
    } catch (err) {
      alert('Gagal menghapus kategori');
    }
  };

  const exportToCSV = async () => {

    try {
      // Get ALL transactions for the user
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });

      if (error) throw error;
      if (!data || data.length === 0) {
        alert('Tidak ada data untuk diekspor');
        return;
      }

      const headers = ['Tanggal', 'Tipe', 'Kategori', 'Jumlah', 'Catatan'];
      const csvRows = [
        headers.join(','),
        ...data.map(tx => [
          tx.date,
          tx.type === 'income' ? 'Pendapatan' : 'Pengeluaran',
          tx.category_name,
          tx.amount,
          `"${tx.notes || ''}"`
        ].join(','))
      ];

      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `jaxtra_fin_export_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
      alert('Export failed');
    }
  };

  if (!user) return null;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>Pengaturan</h1>
        <p>Manajemen akun dan data</p>
      </header>

      <div className={styles.grid}>
        <section className={`${styles.section} card`}>
          <div className={styles.sectionTitle}>
            <User size={20} />
            <h3>User Profile</h3>
          </div>
          <div className={styles.info}>
            <p>Email: <strong>{user.email}</strong></p>
            <p>User ID: <span className={styles.uid}>{user.id}</span></p>
          </div>
        </section>

        <section className={`${styles.section} card`}>
          <div className={styles.sectionTitle}>
            <Database size={20} />
            <h3>Manajemen Data</h3>
          </div>
          <p className={styles.description}>
            Ekspor riwayat transaksi Anda ke file CSV untuk digunakan di aplikasi spreadsheet.
          </p>
          <button onClick={exportToCSV} className={`${styles.actionBtn} btn-primary`}>
            <Download size={18} /> Ekspor ke CSV
          </button>
        </section>

        <section className={`${styles.section} card`}>
          <div className={styles.sectionTitle}>
            <Tag size={20} />
            <h3>Custom Categories</h3>
          </div>
          <div className={styles.categoryManager}>
            <form onSubmit={handleAddCategory} className={styles.addCategoryForm}>
              <div className={styles.formRow}>
                <input 
                  type="text" 
                  placeholder="Category Name" 
                  value={newCatName}
                  onChange={e => setNewCatName(e.target.value)}
                  required
                />
                <select value={newCatType} onChange={e => setNewCatType(e.target.value)}>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
              <div className={styles.formRow}>
                <input 
                  type="color" 
                  value={newCatColor}
                  onChange={e => setNewCatColor(e.target.value)}
                  className={styles.colorInput}
                />
                <button type="submit" className="btn-primary" disabled={loading} style={{flex: 1}}>
                  <Plus size={18} /> Add Category
                </button>
              </div>
            </form>

            <div className={styles.categoryList}>
              {categories.map(cat => (
                <div key={cat.id} className={styles.categoryItem}>
                  <div className={styles.catInfo}>
                    <div className={styles.catBall} style={{background: cat.color}}></div>
                    <div>
                      <div className={styles.catName}>{cat.name}</div>
                      <div className={styles.catType}>{cat.type === 'income' ? 'Pendapatan' : 'Pengeluaran'}</div>
                    </div>
                  </div>
                  {cat.is_default ? (
                    <span className={styles.catBadge}>Default</span>
                  ) : (
                    <button onClick={() => handleDeleteCategory(cat.id)} className={styles.catDeleteBtn}>
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={`${styles.section} card`}>
          <div className={styles.sectionTitle}>
            <Shield size={20} />
            <h3>Keamanan</h3>
          </div>
          <button className={styles.secondaryBtn}>Ubah Kata Sandi (Segera Hadir)</button>
          <button onClick={() => signOut()} className={styles.dangerBtn}>
            <LogOut size={18} /> Keluar dari Akun
          </button>
        </section>
      </div>
    </div>
  );
};

export default Settings;
