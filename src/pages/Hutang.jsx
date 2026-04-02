import React, { useState, useEffect } from 'react';
import { Plus, Wallet, Banknote, Calendar, ChevronRight, AlertCircle, Edit, History as HistoryIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { loanService } from '../services/loanService';
import LoanModal from '../components/LoanModal';
import RepaymentModal from '../components/RepaymentModal';
import BorderGlow from '../components/BorderGlow';
import styles from './Hutang.module.css';

const Hutang = () => {
  const { user } = useAuth();
  const [loans, setLoans] = useState([]);
  const [repayments, setRepayments] = useState({});
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState(null);
  const [isRepayModalOpen, setIsRepayModalOpen] = useState(false);
  const [selectedLoanForRepay, setSelectedLoanForRepay] = useState(null);
  const [expandedLoanId, setExpandedLoanId] = useState(null);

  useEffect(() => {
    if (user) fetchLoans();
  }, [user]);

  const fetchLoans = async () => {
    try {
      setLoading(true);
      const data = await loanService.getLoans(user.id);
      setLoans(data);

      // Fetch repayments for all active loans
      const repayMap = {};
      await Promise.all(data.map(async (loan) => {
        const history = await loanService.getRepayments(user.id, loan.name);
        repayMap[loan.id] = history;
      }));
      setRepayments(repayMap);
    } catch (error) {
      console.error('Error fetching loans:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (loanData) => {
    if (loanData.id) {
      await loanService.updateLoan(loanData.id, loanData);
    } else {
      await loanService.addLoan(loanData);
    }
    fetchLoans();
  };

  const handleDelete = async (id) => {
    if (window.confirm('Hapus data hutang/piutang ini?')) {
      await loanService.deleteLoan(id);
      fetchLoans();
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(val || 0).replace('Rp', 'Rp\u00A0');
  };

  const debts = loans.filter(l => l.type === 'debt');
  const receivables = loans.filter(l => l.type === 'loan');

  const totalDebt = debts.reduce((sum, l) => sum + parseFloat(l.current_balance), 0);
  const totalReceivable = receivables.reduce((sum, l) => sum + parseFloat(l.current_balance), 0);

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1>Hutang & Piutang</h1>
          <p>Kelola kewajiban dan pinjaman Anda di satu tempat</p>
        </div>
        <button 
          className="btn-primary"
          onClick={() => {
            setEditingLoan(null);
            setIsModalOpen(true);
          }}
        >
          <Plus size={20} /> Tambah Baru
        </button>
      </header>

      <div className={styles.summaryGrid}>
        <BorderGlow backgroundColor="#0B0F2A" borderRadius={24} glowColor="0 84 60" glowIntensity={0.5}>
          <div className={`${styles.summaryCard} ${styles.debtSummary}`}>
            <div className={styles.summaryIcon}><Wallet size={24} /></div>
            <div className={styles.summaryData}>
              <span>Total Hutang (Kewajiban)</span>
              <h3>{formatCurrency(totalDebt)}</h3>
            </div>
          </div>
        </BorderGlow>
        <BorderGlow backgroundColor="#0B0F2A" borderRadius={24} glowColor="199 89 48" glowIntensity={0.5}>
          <div className={`${styles.summaryCard} ${styles.loanSummary}`}>
            <div className={styles.summaryIcon}><Banknote size={24} /></div>
            <div className={styles.summaryData}>
              <span>Total Piutang (Aset)</span>
              <h3>{formatCurrency(totalReceivable)}</h3>
            </div>
          </div>
        </BorderGlow>
      </div>

      <div className={styles.contentSections}>
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3>Daftar Hutang & Piutang</h3>
          </div>
          
          <div className={styles.loanGrid}>
            {loans.map(loan => (
            <BorderGlow 
              key={loan.id} 
              backgroundColor="#0B0F2A" 
              borderRadius={28} 
              glowColor={loan.type === 'debt' ? "0 84 60" : "199 89 48"} 
              glowIntensity={0.4}
              className={`${loan.status === 'paid' ? styles.paidGlow : ''}`}
            >
              <div className={`${styles.loanCard} ${loan.status === 'paid' ? styles.paid : ''}`}>
                <div className={styles.loanTop}>
                  <div className={styles.loanInfo}>
                    <div className={`${styles.typeTag} ${styles[loan.type]}`}>
                      {loan.type === 'debt' ? 'HUTANG' : 'PIUTANG'}
                    </div>
                    <h4>{loan.name}</h4>
                    {loan.responsible_person && (
                      <div className={styles.responsible}>
                        <strong>PJ:</strong> {loan.responsible_person}
                      </div>
                    )}
                    {loan.description && (
                      <p className={styles.loanDesc}>{loan.description}</p>
                    )}
                  </div>
                  <button 
                    className={styles.editBtn}
                    onClick={() => {
                      setEditingLoan(loan);
                      setIsModalOpen(true);
                    }}
                  >
                    <Edit size={16} />
                  </button>
                </div>

                <div className={styles.loanProgress}>
                  <div className={styles.progressLabels}>
                    <span>Sisa: {formatCurrency(loan.current_balance)}</span>
                    <span>Total: {formatCurrency(loan.total_amount)}</span>
                  </div>
                  <div className={styles.progressBar}>
                    <div 
                      className={styles.progressFill}
                      style={{ 
                        width: `${(1 - (loan.current_balance / loan.total_amount)) * 100}%`,
                        background: loan.type === 'debt' ? '#EF4444' : '#0EA5E9'
                      }}
                    />
                  </div>
                </div>

                <div className={styles.loanFooter}>
                  <div className={styles.dueDate}>
                    <Calendar size={14} />
                    <span>Jatuh Tempo: {loan.due_date ? new Date(loan.due_date).toLocaleDateString('id-ID') : '-'}</span>
                  </div>
                  {loan.status === 'active' && (
                    <button 
                      className={styles.payBtn}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLoanForRepay(loan);
                        setIsRepayModalOpen(true);
                      }}
                    >
                      {loan.type === 'debt' ? 'Bayar' : 'Terima'} <ChevronRight size={14} />
                    </button>
                  )}
                </div>

                {/* Repayment History Section */}
                <div className={styles.historyToggle}>
                  <button 
                    onClick={() => setExpandedLoanId(expandedLoanId === loan.id ? null : loan.id)}
                    className={styles.historyBtn}
                  >
                    <HistoryIcon size={14} />
                    {expandedLoanId === loan.id ? 'Sembunyikan Riwayat' : 'Lihat Riwayat'}
                  </button>
                </div>

                {expandedLoanId === loan.id && (
                  <div className={styles.historyList}>
                    {repayments[loan.id]?.length > 0 ? (
                      repayments[loan.id].map(rp => (
                        <div key={rp.id} className={styles.historyItem}>
                          <div className={styles.rpInfo}>
                            <span className={styles.rpDate}>{new Date(rp.date).toLocaleDateString('id-ID')}</span>
                            <span className={styles.rpNotes}>{rp.notes}</span>
                          </div>
                          <span className={styles.rpAmount}>
                            {loan.type === 'debt' ? '-' : '+'}{formatCurrency(rp.amount)}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className={styles.noHistory}>Belum ada riwayat pembayaran.</p>
                    )}
                  </div>
                )}
              </div>
            </BorderGlow>
            ))}
            {loans.length === 0 && !loading && (
              <div className={styles.empty}>
                <AlertCircle size={48} />
                <p>Belum ada catatan hutang atau piutang.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      <LoanModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        onDelete={handleDelete}
        editingLoan={editingLoan}
        userId={user?.id}
      />

      <RepaymentModal
        isOpen={isRepayModalOpen}
        onClose={() => setIsRepayModalOpen(false)}
        loan={selectedLoanForRepay}
        userId={user?.id}
        onComplete={fetchLoans}
      />
    </div>
  );
};

export default Hutang;
