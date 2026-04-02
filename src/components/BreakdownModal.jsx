import { X, Calendar } from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';
import styles from './Modal.module.css';

const BreakdownModal = ({ isOpen, onClose, title, items, explanation }) => {
  if (!isOpen) return null;

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(val || 0).replace('Rp', 'Rp\u00A0');
  };

  const formatValue = (val, type) => {
    if (type === 'percentage') return `${val}%`;
    if (type === 'count') return `${val}`;
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(val || 0).replace('Rp', 'Rp ');
  };

  const getIconName = (item) => {
    if (item.iconType) {
      return item.iconType; // Just pass it through, CategoryIcon handles mapping
    }
    if (item.type === 'debt') return 'Hutang';
    if (item.type === 'loan') return 'Piutang';
    return 'Wallet';
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.headerInfo}>
            <h2>{title}</h2>
            {explanation && <p className={styles.explanation}>{explanation}</p>}
          </div>
          <button onClick={onClose} className={styles.closeBtn}><X size={24} /></button>
        </div>
        <div className={styles.content}>
          <div className={styles.breakdownList}>
            {items.map((item, idx) => (
              <div key={idx} className={styles.breakdownItem}>
                <div className={styles.itemRow}>
                  <div className={styles.itemIcon}>
                    <CategoryIcon name={getIconName(item)} size={18} />
                  </div>
                  <div className={styles.itemMain}>
                    <span className={styles.itemName}>{item.name}</span>
                    <div className={styles.itemMeta}>
                      {item.subtext && <span className={styles.itemSubtext}>{item.subtext}</span>}
                      {item.dueDate && (
                        <span className={styles.deadline}>
                          <Calendar size={12} /> {new Date(item.dueDate).toLocaleDateString('id-ID')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <span className={`${styles.itemValue} ${item.type === 'debt' ? styles.negative : (item.type === 'loan' ? styles.positive : '')}`}>
                  {formatValue(item.value, item.type)}
                </span>
              </div>
            ))}
            {items.length === 0 && <p className={styles.emptyText}>Tidak ada data untuk rincian ini.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BreakdownModal;
