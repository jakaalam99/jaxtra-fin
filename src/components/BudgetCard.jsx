import React from 'react';
import styles from './BudgetCard.module.css';

const BudgetCard = ({ category, amount, spent }) => {
  const percentage = Math.min((spent / amount) * 100, 100);
  const remaining = amount - spent;
  
  let statusClass = styles.under;
  if (percentage >= 100) statusClass = styles.over;
  else if (percentage >= 85) statusClass = styles.near;

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(val || 0).replace('Rp', 'Rp\u00A0');
  };

  return (
    <div className={`${styles.card} ${statusClass}`}>
      <div className={styles.header}>
        <div className={styles.catInfo}>
          <span className={styles.name}>{category}</span>
          <span className={styles.remaining}>
            {remaining >= 0 ? `Sisa ${formatCurrency(remaining)}` : `Berlebih ${formatCurrency(Math.abs(remaining))}`}
          </span>
        </div>
        <span className={styles.total}>{formatCurrency(amount)}</span>
      </div>
      
      <div className={styles.progressContainer}>
        <div 
          className={styles.progressBar} 
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
      
      <div className={styles.footer}>
        <span>{formatCurrency(spent)} terpakai</span>
        <span>{Math.round(percentage)}%</span>
      </div>
    </div>
  );
};

export default BudgetCard;
