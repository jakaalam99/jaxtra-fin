import React, { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { categoryService } from '../services/categoryService';
import styles from './BudgetModal.module.css';

const BudgetModal = ({ isOpen, onClose, onSave, userId, month, year, existingBudgets }) => {
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      fetchCategories();
    }
  }, [isOpen, userId]);

  const fetchCategories = async () => {
    try {
      const cats = await categoryService.getCategories(userId);
      const expenseCats = cats.filter(c => c.type === 'expense');
      setCategories(expenseCats);
      if (expenseCats.length > 0) setCategory(expenseCats[0].name);
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;


  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSave({
        user_id: userId,
        category_name: category,
        amount: parseFloat(amount),
        month,
        year
      });
      onClose();
      setAmount('');
    } catch (error) {
      console.error(error);
      alert('Failed to save budget');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>Set Category Budget</h2>
          <button onClick={onClose}><X size={24} /></button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputGroup}>
            <label>Category</label>
            <select value={category} onChange={e => setCategory(e.target.value)}>
              {categories.map(cat => (
                <option key={cat.id} value={cat.name}>{cat.name}</option>
              ))}
            </select>

          </div>

          <div className={styles.inputGroup}>
            <label>Monthly Limit</label>
            <input 
              type="number" 
              placeholder="0.00" 
              value={amount}
              onChange={e => setAmount(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <Loader2 className={styles.spin} /> : 'Save Budget'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default BudgetModal;
