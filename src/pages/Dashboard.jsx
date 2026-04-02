import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

import { transactionService } from '../services/transactionService';
import { budgetService } from '../services/budgetService';
import { accountService } from '../services/accountService';
import { loanService } from '../services/loanService';
import { CATEGORIES } from '../constants/categories';
import BorderGlow from '../components/BorderGlow';
import { 
  HelpCircle,
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  PiggyBank, 
  Target,
  Plus, 
  ChevronLeft, 
  ChevronRight,
  Filter,
  Edit,
  Trash2,
  Banknote,
  History,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRight
} from 'lucide-react';

import { 
  AreaChart,
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import styles from './Dashboard.module.css';

import TransactionModal from '../components/TransactionModal';
import BudgetModal from '../components/BudgetModal';
import BreakdownModal from '../components/BreakdownModal';
import BudgetCard from '../components/BudgetCard';
import { CategoryIcon } from '../components/CategoryIcon';
import { goalService } from '../services/goalService';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loans, setLoans] = useState([]);
  const [goals, setGoals] = useState([]);
  const [config, setConfig] = useState({ show_budgeting: true, show_analytics: true });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  const [breakdownData, setBreakdownData] = useState({ isOpen: false, title: '', items: [] });
  const [dailyChanges, setDailyChanges] = useState({});
  const [areaChartData, setAreaChartData] = useState([]);
  const [donutChartData, setDonutChartData] = useState([]);
  const [activeSegment, setActiveSegment] = useState(null);
  const [weeklyStats, setWeeklyStats] = useState({ thisWeek: 0, lastWeek: 0 });
  const [isChartReady, setIsChartReady] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = React.useRef(null);

  const openAddTransaction = () => {
    setEditingTransaction(null);
    setIsModalOpen(true);
  };


  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1);


  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetchData();

    // Real-time subscription for multiple tables
    const channel = supabase
      .channel('db-changes')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'transactions',
        filter: `user_id=eq.${user.id}`
      }, () => fetchData())
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'accounts',
        filter: `user_id=eq.${user.id}`
      }, () => fetchData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentMonth, currentYear, user]);

  useEffect(() => {
    // Definitive Fix: Use ResizeObserver to get actual container width
    if (containerRef.current) {
      const observer = new ResizeObserver((entries) => {
        if (entries[0].contentRect.width > 0) {
          setContainerWidth(entries[0].contentRect.width);
          setIsChartReady(true);
        }
      });
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    }
  }, []);

  // Midnight Refresh Logic (WIB - UTC+7)
  useEffect(() => {
    const checkMidnight = () => {
      const now = new Date();
      const jakartaTime = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
      
      // Calculate milliseconds until next midnight in Jakarta
      const nextMidnight = new Date(jakartaTime);
      nextMidnight.setHours(24, 0, 1, 0); 
      
      const msUntilMidnight = nextMidnight.getTime() - jakartaTime.getTime();
      
      return setTimeout(() => {
        fetchData();
        // Set next check
        checkMidnight();
      }, msUntilMidnight);
    };

    const timer = checkMidnight();
    return () => clearTimeout(timer);
  }, []);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Get Today in WIB (UTC+7)
      const todayWIB = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());

      const [txData, budgetData, acctData, configData, loanData, goalData, todayTx, insightsTx] = await Promise.all([
        transactionService.getTransactions(user.id, currentMonth, currentYear),
        budgetService.getBudgets(user.id, currentMonth, currentYear),
        accountService.getAccounts(user.id),
        supabase.from('app_config').select('*').eq('key', 'user_features').single(),
        loanService.getLoans(user.id),
        goalService.getGoals(user.id),
        supabase.from('transactions').select('*').eq('user_id', user.id).eq('date', todayWIB),
        transactionService.getInsightsTransactions(user.id, 30)
      ]);
      
      setTransactions(txData || []);
      setBudgets(budgetData || []);
      setAccounts(acctData || []);
      setLoans(loanData || []);
      setGoals(goalData || []);
      if (configData.data) setConfig(configData.data.value);

      // Calculate Daily Changes
      const changes = {
        income: 0,
        expenses: 0,
        balance: 0,
        accounts: {}
      };

      (todayTx.data || []).forEach(tx => {
        const amount = parseFloat(tx.amount);
        if (tx.type === 'income') {
          changes.income += amount;
          changes.balance += amount;
          changes.accounts[tx.account_id] = (changes.accounts[tx.account_id] || 0) + amount;
        } else if (tx.type === 'expense') {
          changes.expenses += amount;
          changes.balance -= amount;
          changes.accounts[tx.account_id] = (changes.accounts[tx.account_id] || 0) - amount;
        } else if (tx.type === 'transfer') {
          changes.accounts[tx.account_id] = (changes.accounts[tx.account_id] || 0) - amount;
          changes.accounts[tx.to_account_id] = (changes.accounts[tx.to_account_id] || 0) + amount;
        } else if (tx.type === 'debt') {
          changes.balance += amount;
          changes.accounts[tx.account_id] = (changes.accounts[tx.account_id] || 0) + amount;
        } else if (tx.type === 'loan') {
          changes.balance -= amount;
          changes.accounts[tx.account_id] = (changes.accounts[tx.account_id] || 0) - amount;
        }
      });
      setDailyChanges(changes);

      // --- Premium Analytics Processing ---
      
      // 1. Area Chart Data (Daily Net Change Trend)
      const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
      const dailyTrendMap = {};
      
      // Initialize all days
      for (let i = 1; i <= daysInMonth; i++) {
        dailyTrendMap[i] = 0;
      }
      
      // Sum net change per day using insights data
      insightsTx.forEach(tx => {
        const txDate = new Date(tx.date);
        // Only include in trend if it's in the current selected month/year
        if (txDate.getMonth() + 1 === currentMonth && txDate.getFullYear() === currentYear) {
          const day = txDate.getDate();
          const amount = parseFloat(tx.amount);
          if (tx.type === 'income') dailyTrendMap[day] += amount;
          else if (tx.type === 'expense') dailyTrendMap[day] -= amount;
        }
      });
      
      let cumulative = 0;
      const areaData = Object.keys(dailyTrendMap).sort((a,b) => parseInt(a)-parseInt(b)).map(day => {
        cumulative += dailyTrendMap[day];
        return {
          day: `${day}`,
          amount: cumulative
        };
      });
      
      setAreaChartData(areaData);

      // 2. Donut Chart Data (Expense Categories - Current Month)
      const expenseMap = {};
      (txData || []).filter(tx => tx.type === 'expense').forEach(tx => {
        const cat = tx.category_name || '(Tanpa Kategori)';
        expenseMap[cat] = (expenseMap[cat] || 0) + parseFloat(tx.amount);
      });

      const donutData = Object.keys(expenseMap)
        .filter(cat => expenseMap[cat] > 0)
        .map(cat => {
          const catClean = cat.toLowerCase().trim();
          const categoryMatch = CATEGORIES.find(c => 
            c.name.toLowerCase().trim() === catClean || 
            c.id.toLowerCase().trim() === catClean
          );
          return {
            name: cat,
            value: expenseMap[cat],
            color: categoryMatch?.color || '#94A3B8'
          };
        });
      
      setDonutChartData(donutData);

      // 3. Weekly Stats using insights data
      const now = new Date();
      now.setHours(23, 59, 59, 999);
      const oneWeekAgo = new Date(now);
      oneWeekAgo.setDate(now.getDate() - 7);
      const twoWeeksAgo = new Date(now);
      twoWeeksAgo.setDate(now.getDate() - 14);

      const thisWeekTx = insightsTx.filter(tx => new Date(tx.date) > oneWeekAgo);
      const lastWeekTx = insightsTx.filter(tx => new Date(tx.date) > twoWeeksAgo && new Date(tx.date) <= oneWeekAgo);

      const calcNet = (txs) => txs.reduce((sum, tx) => {
        const amt = parseFloat(tx.amount);
        return tx.type === 'income' ? sum + amt : (tx.type === 'expense' ? sum - amt : sum);
      }, 0);

      setWeeklyStats({
        thisWeek: calcNet(thisWeekTx),
        lastWeek: calcNet(lastWeekTx)
      });

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
      // Recharts Fix: Force a dimension recalculation after data is set
      // Trigger multiple times to catch various paint frames
      [100, 500, 1000].forEach(delay => {
        setTimeout(() => window.dispatchEvent(new Event('resize')), delay);
      });
    }
  };

  useEffect(() => {
    if (donutChartData.length > 0) {
      window.dispatchEvent(new Event('resize'));
    }
  }, [donutChartData.length]);

  const totalAccountsBalance = accounts.reduce((sum, acc) => sum + parseFloat(acc.balance || 0), 0);
  const totalGoalsBalance = (goals || []).reduce((sum, goal) => sum + parseFloat(goal.current_amount || 0), 0);
  const totalBalance = totalAccountsBalance + totalGoalsBalance;



  const totals = (transactions || []).reduce((acc, tx) => {
    const amount = Number(tx.amount) || 0;
    if (tx && tx.type === 'income') acc.income += amount;
    else if (tx) acc.expenses += amount;
    return acc;
  }, { income: 0, expenses: 0 });

  const balance = totals.income - totals.expenses;

  const totalDebt = loans.filter(l => l.type === 'debt' && l.status === 'active').reduce((sum, l) => sum + parseFloat(l.current_balance), 0);
  const totalReceivable = loans.filter(l => l.type === 'loan' && l.status === 'active').reduce((sum, l) => sum + parseFloat(l.current_balance), 0);




  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(val || 0).replace('Rp', 'Rp\u00A0');
  };

  const formatCompact = (val) => {
    const absVal = Math.abs(val);
    if (absVal >= 1000000000000) return `Rp\u00A0${(val / 1000000000000).toFixed(1).replace('.0', '')} T`;
    if (absVal >= 1000000000) return `Rp\u00A0${(val / 1000000000).toFixed(1).replace('.0', '')} M`;
    if (absVal >= 1000000) return `Rp\u00A0${(val / 1000000).toFixed(1).replace('.0', '')} Jt`;
    if (absVal >= 1000) return `Rp\u00A0${(val / 1000).toFixed(0)} Rb`;
    return `Rp\u00A0${val}`;
  };

  const changeMonth = (offset) => {
    let newMonth = currentMonth + offset;
    let newYear = currentYear;
    if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    } else if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    }
    setCurrentMonth(newMonth);
    setCurrentYear(newYear);
  };

  const handleAddTransaction = async (tx) => {
    await transactionService.addTransaction(tx);
    fetchData();
  };

  const handleUpdateTransaction = async (id, updates) => {
    await transactionService.updateTransaction(id, updates);
    setEditingTransaction(null);
    fetchData();
  };

  const handleDeleteTransaction = async (id) => {
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      await transactionService.deleteTransaction(id);
      fetchData();
    }
  };

  const openEditModal = (tx) => {
    setEditingTransaction(tx);
    setIsModalOpen(true);
  };

  const handleSaveBudget = async (budget) => {
    await budgetService.saveBudget(budget);
    fetchData();
  };


  const openBreakdown = (type) => {
    let title = '';
    let items = [];
    let explanation = '';

    if (type === 'income') {
      title = 'Rincian Pendapatan';
      explanation = 'Total uang masuk yang dicatat pada bulan ini, dikelompokkan berdasarkan kategori.';
      const grouped = {};
      transactions.filter(tx => tx.type === 'income').forEach(tx => {
        const cat = tx.category_name || 'Lainnya';
        grouped[cat] = (grouped[cat] || 0) + parseFloat(tx.amount);
      });
      items = Object.entries(grouped).map(([name, value]) => ({ 
        name, 
        value, 
        type: 'loan', 
        iconType: name 
      }));
    } else if (type === 'expense') {
      title = 'Rincian Pengeluaran';
      explanation = 'Total pengeluaran dan belanja Anda bulan ini, dikelompokkan berdasarkan kategori.';
      const grouped = {};
      transactions.filter(tx => tx.type === 'expense').forEach(tx => {
        const cat = tx.category_name || 'Lainnya';
        grouped[cat] = (grouped[cat] || 0) + parseFloat(tx.amount);
      });
      items = Object.entries(grouped).map(([name, value]) => ({ 
        name, 
        value, 
        type: 'debt', 
        iconType: name 
      }));
    } else if (type === 'cash_flow') {
      title = 'Rincian Arus Kas';
      explanation = 'Selisih antara total pemasukan dan total pengeluaran Anda bulan ini.';
      items = [
        { name: 'Total Pemasukan', value: totals.income, type: 'loan', iconType: 'Gaji' },
        { name: 'Total Pengeluaran', value: totals.expenses, type: 'debt', iconType: 'Makanan' }
      ];
    } else if (type === 'total_balance') {
      title = 'Total Saldo Gabungan';
      explanation = 'Akumulasi seluruh dana cair di akun bank/e-wallet serta dana yang tersimpan di target menabung.';
      const accountItems = accounts.map(acc => ({ 
        name: acc.name, 
        value: acc.balance, 
        subtext: acc.type,
        iconType: acc.type === 'bank' ? 'Landmark' : 'Transfer'
      }));
      const goalItems = (goals || []).map(goal => ({
        name: goal.name,
        value: goal.current_amount,
        subtext: 'Target Menabung',
        iconType: 'goal'
      }));
      items = [...accountItems, ...goalItems];
    } else if (type === 'debt') {
      title = 'Total Hutang Aktif';
      explanation = 'Jumlah kewajiban yang belum dibayar. Klik untuk rincian tiap cicilan atau hutang.';
      items = loans
        .filter(l => l.type === 'debt' && l.status === 'active')
        .map(l => ({ 
          name: l.name, 
          value: l.current_balance, 
          type: 'debt',
          dueDate: l.due_date 
        }));
    } else if (type === 'receivable') {
      title = 'Total Piutang Aktif';
      explanation = 'Dana yang Anda pinjamkan ke orang lain yang statusnya masih aktif/belum lunas.';
      items = loans
        .filter(l => l.type === 'loan' && l.status === 'active')
        .map(l => ({ 
          name: l.name, 
          value: l.current_balance, 
          type: 'loan',
          dueDate: l.due_date 
        }));
    }

    setBreakdownData({ isOpen: true, title, items, explanation });
  };

  if (!user) return null;

  const renderChange = (value, type = 'income') => {
    if (value === undefined || value === null) return null;
    
    const isPositive = value > 0;
    const isNegative = value < 0;
    
    if (value === 0) {
      return <div className={styles.changeContainer}><span className={styles.noChangeIndicator}>-</span></div>;
    }

    // For expenses, a positive increase in amount means "more spending" (bad/red)
    let isBad = (type === 'income' && isNegative) || (type === 'expense' && isPositive) || (type === 'balance' && isNegative);
    if (type === 'debt' && isPositive) isBad = true; // more debt is bad
    if (type === 'loan' && isNegative) isBad = true; // less receivable is bad

    return (
      <div className={styles.changeContainer}>
        <span className={`${styles.changeIndicator} ${isBad ? styles.negativeChange : styles.positiveChange}`}>
          {isPositive ? '+' : ''}{formatCurrency(value)}
        </span>
        <span className={styles.changeLabel}>Dibandingkan kemarin</span>
      </div>
    );
  };

  return (
    <div className={styles.dashboard}>
      <BreakdownModal 
        isOpen={breakdownData.isOpen}
        onClose={() => setBreakdownData({ ...breakdownData, isOpen: false })}
        title={breakdownData.title}
        items={breakdownData.items}
        explanation={breakdownData.explanation}
      />

      <TransactionModal 
        isOpen={isModalOpen} 
        onClose={() => {
          setIsModalOpen(false);
          setEditingTransaction(null);
        }} 
        onAdd={handleAddTransaction}
        onUpdate={handleUpdateTransaction}
        editingTransaction={editingTransaction}
        userId={user.id}
      />

      <BudgetModal
        isOpen={isBudgetModalOpen}
        onClose={() => setIsBudgetModalOpen(false)}
        onSave={handleSaveBudget}
        userId={user.id}
        month={currentMonth}
        year={currentYear}
      />
      <header className={styles.header}>


        <div className={styles.titleSection}>
          <h1>Ikhtisar Keuangan</h1>
          <p>Pelacakan untuk {monthNames[currentMonth-1]} {currentYear}</p>
        </div>
        <div className={styles.headerActions}>
          <div className={styles.monthPicker}>
            <button onClick={() => changeMonth(-1)}><ChevronLeft size={20} /></button>
            <span>{monthNames[currentMonth-1]} {currentYear}</span>
            <button onClick={() => changeMonth(1)}><ChevronRight size={20} /></button>
          </div>
          <button className={styles.addTransactionBtn} onClick={openAddTransaction}>
            <Plus size={18} /> Tambah Transaksi
          </button>
        </div>
      </header>

      <div className={styles.metrics}>
        <BorderGlow 
          backgroundColor="#0B0F2A" 
          borderRadius={20} 
          glowColor="224 79 56" 
          glowIntensity={0.6}
          className="metric-glow"
        >
          <div className={styles.metricCard} onClick={() => openBreakdown('income')}>
            <div className={`${styles.icon} ${styles.incomeIcon}`}><TrendingUp size={24} /></div>
            <div className={styles.metricData}>
              <span>Total Pendapatan</span>
              <h3>{formatCurrency(totals.income)}</h3>
              {renderChange(dailyChanges.income, 'income')}
            </div>
          </div>
        </BorderGlow>
        <BorderGlow 
          backgroundColor="#0B0F2A" 
          borderRadius={20} 
          glowColor="0 84 60" 
          glowIntensity={0.6}
          className="metric-glow"
        >
          <div className={styles.metricCard} onClick={() => openBreakdown('expense')}>
            <div className={`${styles.icon} ${styles.expenseIcon}`}><TrendingDown size={24} /></div>
            <div className={styles.metricData}>
              <span>Total Pengeluaran</span>
              <h3>{formatCurrency(totals.expenses)}</h3>
              {renderChange(dailyChanges.expenses, 'expense')}
            </div>
          </div>
        </BorderGlow>
        <BorderGlow 
          backgroundColor="#0B0F2A" 
          borderRadius={20} 
          glowColor="160 84 39" 
          glowIntensity={0.6}
          className="metric-glow"
        >
          <div className={styles.metricCard} onClick={() => openBreakdown('cash_flow')}>
            <div className={`${styles.icon} ${styles.balanceIcon}`}><Wallet size={24} /></div>
            <div className={styles.metricData}>
              <span>Arus Kas Bulan Ini</span>
              <h3 className={balance >= 0 ? styles.positive : styles.negative}>
                {formatCurrency(balance)}
              </h3>
              {renderChange(dailyChanges.balance, 'balance')}
            </div>
          </div>
        </BorderGlow>
        <BorderGlow 
          backgroundColor="#0B0F2A" 
          borderRadius={20} 
          glowColor="38 92 50" 
          glowIntensity={0.6}
          className="metric-glow"
        >
          <div className={styles.metricCard} onClick={() => openBreakdown('total_balance')}>
            <div className={`${styles.icon} ${styles.savingsIcon}`}><PiggyBank size={24} /></div>
            <div className={styles.metricData}>
              <span>Total Saldo Gabungan</span>
              <h3 className={styles.primaryText}>{formatCurrency(totalBalance)}</h3>
              {renderChange(Object.values(dailyChanges.accounts || {}).reduce((a, b) => a + b, 0), 'balance')}
            </div>
          </div>
        </BorderGlow>
        <BorderGlow 
          backgroundColor="#0B0F2A" 
          borderRadius={20} 
          glowColor="0 84 60" 
          glowIntensity={0.6}
          className="metric-glow"
        >
          <div className={styles.metricCard} onClick={() => openBreakdown('debt')}>
            <div className={`${styles.icon} ${styles.expenseIcon}`}><TrendingDown size={24} /></div>
            <div className={styles.metricData}>
              <span>Total Hutang</span>
              <h3>{formatCurrency(totalDebt)}</h3>
              {renderChange(dailyChanges.debt, 'expense')}
            </div>
          </div>
        </BorderGlow>
        <BorderGlow 
          backgroundColor="#0B0F2A" 
          borderRadius={20} 
          glowColor="160 84 39" 
          glowIntensity={0.6}
          className="metric-glow"
        >
          <div className={styles.metricCard} onClick={() => openBreakdown('receivable')}>
            <div className={`${styles.icon} ${styles.incomeIcon}`}><TrendingUp size={24} /></div>
            <div className={styles.metricData}>
              <span>Total Piutang</span>
              <h3>{formatCurrency(totalReceivable)}</h3>
              {renderChange(dailyChanges.receivable, 'income')}
            </div>
          </div>
        </BorderGlow>
      </div>

      {config.show_budgeting && (
        <BorderGlow 
          backgroundColor="#0B0F2A" 
          borderRadius={24} 
          glowColor="224 79 56" 
          glowIntensity={0.4}
        >
          <div className={styles.budgetCard}>
            <div className={styles.sectionHeader}>
              <div className={styles.titleWithIcon}>
                <Wallet className={styles.primaryIcon} />
                <h3>Anggaran Bulanan</h3>
              </div>
              <button className={styles.viewMore} onClick={() => setIsBudgetModalOpen(true)}>
                Atur <ChevronRight size={16} />
              </button>
            </div>
            
            <div className={styles.budgetList}>
              {(budgets || []).slice(0, 3).map(budget => {
                const spent = transactions
                  .filter(tx => tx.category_name === budget.category_name && tx.type === 'expense')
                  .reduce((sum, tx) => sum + Number(tx.amount), 0);
                const percent = Math.min(100, (spent / budget.amount) * 100);
                
                return (
                  <div key={budget.id} className={styles.budgetMiniItem}>
                    <div className={styles.budgetName}>
                      <span>{budget.category_name}</span>
                      <span>{Math.round(percent)}%</span>
                    </div>
                    <div className={styles.budgetBar}>
                      <div 
                        className={styles.budgetFill} 
                        style={{ 
                          width: `${percent}%`,
                          background: percent > 90 ? 'var(--danger)' : 'var(--accent-gradient)'
                        }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </BorderGlow>
      )}

      <div className={styles.insightBar}>
        <div className={styles.insightCard}>
          <div className={styles.insightIcon}><TrendingUp size={16} /></div>
          <div className={styles.insightLabel}>
            Performa Minggu Ini: 
            <span className={weeklyStats.thisWeek >= 0 ? styles.positive : styles.negative}>
               {formatCurrency(weeklyStats.thisWeek)}
            </span>
          </div>
        </div>
        <div className={styles.insightCard}>
          <div className={styles.insightLabel}>
            Dibandingkan Minggu Lalu: 
            <span className={(weeklyStats.thisWeek - weeklyStats.lastWeek) >= 0 ? styles.positive : styles.negative}>
               {formatCurrency(Math.abs(weeklyStats.thisWeek - weeklyStats.lastWeek))} 
               {(weeklyStats.thisWeek - weeklyStats.lastWeek) >= 0 ? ' Lebih Baik' : ' Lebih Rendah'}
            </span>
          </div>
        </div>
      </div>

      <section className={styles.dualSection}>
        <div className={styles.accountsSection}>
          <div className={styles.sectionHeader}>
            <h3>Akun Saya</h3>
          </div>
          <div className={styles.accountsGrid}>
            {accounts.map(acc => (
              <BorderGlow 
                key={acc.id} 
                backgroundColor="#0B0F2A" 
                borderRadius={16} 
                glowColor="224 79 56" 
                glowIntensity={0.3}
              >
                <div className={styles.accountMiniCard}>
                  <div className={styles.accInfo}>
                    <span className={styles.accType}>{acc.type?.toUpperCase()}</span>
                    <h4>{acc.name}</h4>
                  </div>
                  <div className={styles.accBalanceData}>
                    <div className={styles.accBalance}>
                      {formatCurrency(acc.balance)}
                    </div>
                    {renderChange(dailyChanges.accounts?.[acc.id])}
                  </div>
                </div>
              </BorderGlow>
            ))}
            {accounts.length === 0 && (
              <div className={styles.emptyAccounts}>Belum ada akun terdaftar.</div>
            )}
          </div>
        </div>

        <div className={styles.goalsSection}>
          <div className={styles.sectionHeader}>
            <h3>Target Menabung</h3>
          </div>
          <div className={styles.goalsGrid}>
            {goals.slice(0, 3).map(goal => (
              <BorderGlow 
                key={goal.id} 
                backgroundColor="#0B0F2A" 
                borderRadius={16} 
                glowColor="160 84 39" 
                glowIntensity={0.3}
              >
                <div className={styles.goalMiniCard}>
                  <div className={styles.goalHeader}>
                    <Target size={14} className={styles.goalIcon} />
                    <h4>{goal.name}</h4>
                  </div>
                  <div className={styles.goalProgress}>
                    <div className={styles.goalBar}>
                      <div 
                        className={styles.goalFill} 
                        style={{ width: `${Math.min(100, Math.max(0, (Number(goal.current_amount || 0) / Number(goal.target_amount || 1)) * 100))}%` }}
                      />
                    </div>
                    <div className={styles.goalMeta}>
                      <span>{Math.round((Number(goal.current_amount || 0) / Number(goal.target_amount || 1)) * 100)}%</span>
                      <span>{formatCurrency(goal.target_amount)}</span>
                    </div>
                  </div>
                </div>
              </BorderGlow>
            ))}
            {goals.length === 0 && (
              <div className={styles.emptyGoals}>Belum ada target menabung.</div>
            )}
          </div>
        </div>
      </section>

      <div className={styles.chartsGrid}>
        {config.show_analytics && (
          <BorderGlow 
            backgroundColor="#0B0F2A" 
            borderRadius={32} 
            glowColor="224 79 56" 
            glowIntensity={0.5}
          >
            <div className={styles.chartBox}>
              <div className={styles.chartHeader}>
                <h3>Tren Arus Kas</h3>
                <span className={styles.chartSubtitle}>Kumulatif (Pendapatan - Pengeluaran)</span>
              </div>
              <div className={styles.chartContainer}>
                <ResponsiveContainer width="100%" height={320}>
                  <AreaChart data={areaChartData}>
                    <defs>
                      <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1E5BFF" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#1E5BFF" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.08)" />
                    <XAxis 
                      dataKey="day" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fontSize: 10, fill: 'rgba(255, 255, 255, 0.5)'}} 
                      interval={5}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fontSize: 10, fill: 'rgba(255, 255, 255, 0.5)'}} 
                      tickFormatter={(val) => formatCompact(val)}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        background: 'rgba(15, 23, 42, 0.95)', 
                        backdropFilter: 'blur(8px)',
                        borderRadius: '12px', 
                        border: '1px solid rgba(255, 255, 255, 0.1)', 
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
                        color: '#FFFFFF'
                      }}
                      itemStyle={{ color: '#FFFFFF' }}
                      formatter={(val) => [formatCompact(val), 'Net Change']}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="amount" 
                      stroke="#1E5BFF" 
                      strokeWidth={3}
                      fillOpacity={1} 
                      fill="url(#colorAmount)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </BorderGlow>
        )}

        <BorderGlow 
          backgroundColor="#0B0F2A" 
          borderRadius={32} 
          glowColor="270 95 75" 
          glowIntensity={0.5}
          className={styles.donutCard}
        >
          <div className={styles.chartBox}>
            <h3>Distribusi Pengeluaran</h3>
            <div className={styles.chartContainer}>
              <div className={styles.donutWrapper}>
                {donutChartData.length > 0 ? (
                  <>
                    <div 
                      className={styles.donutChartContainer}
                      onMouseLeave={() => setActiveSegment(null)}
                    >
                      <svg viewBox="0 0 100 100" className={styles.donutSvg}>
                        <defs>
                          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="blur" />
                            <feOffset dx="0" dy="0" result="offsetblur" />
                            <feFlood floodColor="currentColor" floodOpacity="0.3" result="glowColor" />
                            <feComposite in="glowColor" in2="blur" operator="in" result="glow" />
                            <feMerge>
                              <feMergeNode in="glow" />
                              <feMergeNode in="SourceGraphic" />
                            </feMerge>
                          </filter>
                        </defs>
                        
                        {/* Background Chart Trail */}
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          fill="transparent"
                          stroke="rgba(255, 255, 255, 0.05)"
                          strokeWidth="10"
                        />

                        {(() => {
                          let currentOffset = 0;
                          const totalData = donutChartData.reduce((s, d) => s + d.value, 0);
                          const circumference = 2 * Math.PI * 38;

                          return donutChartData.map((entry, i) => {
                            const percentage = (entry.value / totalData) * 100;
                            const dashArray = `${(percentage / 100) * circumference} ${circumference}`;
                            const dashOffset = -(currentOffset / 100) * circumference;
                            currentOffset += percentage;
                            const isActive = activeSegment?.name === entry.name;
                            
                            return (
                              <circle
                                key={i}
                                cx="50"
                                cy="50"
                                r="38"
                                className={`${styles.donutSegment} ${isActive ? styles.donutSegmentActive : ''}`}
                                stroke={entry.color}
                                strokeWidth={isActive ? 12 : 10}
                                strokeDasharray={dashArray}
                                strokeDashoffset={dashOffset}
                                strokeLinecap={percentage > 2 ? "round" : "butt"}
                                onMouseEnter={() => setActiveSegment(entry)}
                                onClick={() => setActiveSegment(isActive ? null : entry)}
                                style={{
                                  opacity: activeSegment && !isActive ? 0.3 : 1,
                                  filter: isActive ? 'url(#glow)' : 'none',
                                  transition: 'stroke-width 0.3s ease, stroke-dashoffset 0.3s ease, opacity 0.3s ease'
                                }}
                              />
                            );
                          });
                        })()}
                      </svg>
                      <div className={styles.donutCenter}>
                        <div className={styles.centerLabel}>
                          {activeSegment ? activeSegment.name : 'Total Keluar'}
                        </div>
                        <div className={styles.centerValue} style={{ 
                          color: activeSegment ? activeSegment.color : '#FFFFFF'
                        }}>
                          {formatCompact(activeSegment ? activeSegment.value : totals.expenses)}
                        </div>
                        {activeSegment && (
                          <div className={styles.centerPercentage}>
                            {((activeSegment.value / (donutChartData.reduce((s, d) => s + d.value, 0) || 1)) * 100).toFixed(1)}%
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className={styles.donutLegend}>
                      {donutChartData.map((entry, i) => (
                        <div 
                          key={i} 
                          className={styles.legendItem}
                          style={{ 
                            '--item-color': entry.color,
                            color: activeSegment?.name === entry.name ? '#FFFFFF' : 'rgba(255, 255, 255, 0.6)',
                            background: activeSegment?.name === entry.name ? 'rgba(255, 255, 255, 0.05)' : 'transparent'
                          }}
                          onMouseEnter={() => setActiveSegment(entry)}
                          onMouseLeave={() => setActiveSegment(null)}
                          onClick={() => setActiveSegment(activeSegment?.name === entry.name ? null : entry)}
                        >
                          <div className={styles.legendDot} style={{ background: entry.color }} />
                          <span className={styles.legendName} title={entry.name}>{entry.name}</span>
                          <span className={styles.legendValue}>{formatCompact(entry.value)}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className={styles.emptyChartContainer}>
                     <svg viewBox="0 0 100 100" className={styles.donutSvg}>
                        <circle cx="50" cy="50" r="38" fill="transparent" stroke="rgba(255, 255, 255, 0.05)" strokeWidth="10" />
                     </svg>
                     <div className={styles.donutCenter}>
                        <div className={styles.centerLabel}>Total Keluar</div>
                        <div className={styles.centerValue}>{formatCompact(totals.expenses)}</div>
                        <div className={styles.emptyNotice}>Tidak ada data pengeluaran</div>
                     </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </BorderGlow>
      </div>

      <BorderGlow 
        backgroundColor="#0B0F2A" 
        borderRadius={32} 
        glowColor="0 0 70" 
        glowIntensity={0.3}
      >
        <div className={styles.recentSection}>
          <div className={styles.sectionHeader}>
            <div className={styles.titleWithIcon}>
              <History className={styles.primaryIcon} />
              <h3>Aktivitas Terkini</h3>
            </div>
            <button className={styles.viewMore} onClick={() => navigate('/history')}>
              Lihat Semua <ChevronRight size={16} />
            </button>
          </div>
          <div className={styles.transactionList}>
            {transactions.slice(0, 8).map(tx => (
                <div key={tx.id} className={styles.transactionItem}>
                  <div className={styles.txIconContainer}>
                    <div className={`${styles.txIcon} ${tx.type === 'income' ? styles.income : (tx.type === 'transfer' ? styles.transfer : styles.expense)}`}>
                      {tx.type === 'income' ? <ArrowUpRight size={18} /> : (tx.type === 'transfer' ? <ArrowRight size={18} /> : <ArrowDownLeft size={18} />)}
                    </div>
                  </div>
                  <div className={styles.txInfo}>
                    <span className={styles.txCategory} title={tx.type === 'transfer' ? `${tx.accounts?.name} → ${tx.to_accounts?.name}` : tx.category_name}>
                      {tx.type === 'transfer' 
                        ? `${tx.accounts?.name} → ${tx.to_accounts?.name}` 
                        : tx.category_name}
                    </span>
                    <span className={styles.txNote} title={tx.note || tx.notes}>{tx.note || tx.notes || 'Tanpa catatan'}</span>
                  </div>
                  <div className={styles.txMeta}>
                    <span className={`${styles.txAmount} ${tx.type === 'income' ? styles.incomeText : (tx.type === 'transfer' ? styles.transferText : styles.expenseText)}`}>
                      {tx.type === 'income' ? '+' : (tx.type === 'transfer' ? '' : '-')}{formatCurrency(tx.amount)}
                    </span>
                    <span className={styles.txDate}>{new Date(tx.date).toLocaleDateString('id-ID')}</span>
                  </div>
                </div>
            ))}
            {transactions.length === 0 && (
              <div className={styles.emptyRecent}>Belum ada transaksi bulan ini.</div>
            )}
          </div>
        </div>
      </BorderGlow>

      {/* Floating Action Button for Mobile */}
      <button className={styles.fab} onClick={openAddTransaction}>
        <Plus size={24} />
      </button>
    </div>
  );
};

export default Dashboard;
