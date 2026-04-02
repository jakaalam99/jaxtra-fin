import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { transactionService } from '../services/transactionService';
import { loanService } from '../services/loanService';
import { goalService } from '../services/goalService';
import { accountService } from '../services/accountService';
import { CATEGORIES } from '../constants/categories';
import BorderGlow from '../components/BorderGlow';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  Legend,
  PieChart,
  Pie
} from 'recharts';
import { TrendingUp, TrendingDown, Target, Zap, PieChart as PieIcon, BarChart3, HelpCircle, ArrowUpRight, ArrowDownLeft, ArrowRight, ChevronRight, History } from 'lucide-react';
import styles from './Analytics.module.css';
import BreakdownModal from '../components/BreakdownModal';

const Analytics = () => {
  const { user } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [summary, setSummary] = useState({ 
    savingsRate: 0, 
    topCategory: '', 
    topCategoryAmount: 0,
    totalDebt: 0,
    activeGoals: [],
    rule: { needs: 0, wants: 0, savings: 0 } 
  });

  const [breakdownData, setBreakdownData] = useState({
    isOpen: false,
    title: '',
    items: [],
    explanation: ''
  });
  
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
    if (newMonth > 12) { newMonth = 1; newYear++; }
    if (newMonth < 1) { newMonth = 12; newYear--; }
    setCurrentMonth(newMonth);
    setCurrentYear(newYear);
  };

  useEffect(() => {
    if (!user) return;
    
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    
    fetchAnalyticsData();
    
    return () => window.removeEventListener('resize', handleResize);
  }, [user, currentMonth, currentYear]);

  const fetchAnalyticsData = async () => {
    setLoading(true);
    try {
      const selectedDate = new Date(currentYear, currentMonth - 1, 1);
      const months = [];
      const idMonths = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des"];
      
      for (let i = 5; i >= 0; i--) {
        const d = new Date(selectedDate.getFullYear(), selectedDate.getMonth() - i, 1);
        months.push({ 
          month: d.getMonth() + 1, 
          year: d.getFullYear(),
          name: idMonths[d.getMonth()]
        });
      }

      const results = await Promise.all(months.map(async (m) => {
        const txs = await transactionService.getTransactions(user.id, m.month, m.year);
        const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
        const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
        
        // Category breakdown for this month
        const catMap = {};
        txs.filter(t => t.type === 'expense').forEach(t => {
          catMap[t.category_name] = (catMap[t.category_name] || 0) + Number(t.amount);
        });

        return { 
          name: m.name, 
          income, 
          expense, 
          balance: income - expense,
          ...catMap 
        };
      }));

      setData(results);

      // Processing for Current Month Summary
      const latest = results[results.length - 1];
      const savingsRate = latest.income > 0 ? (latest.balance / latest.income) * 100 : 0;
      
      // Calculate Rule 50/30/20 (Needs/Wants/Savings)
      let needs = 0, wants = 0;
      let needsDetails = {}, wantsDetails = {};
      const totalIncome = latest.income;

      // We need the full transactions for the current month for rule calculation
      const currentMonthTxs = await transactionService.getTransactions(user.id, currentMonth, currentYear);
      currentMonthTxs.forEach(tx => {
        if (tx.type === 'expense') {
          const catClean = (tx.category_name || '').toLowerCase().trim();
          const cat = CATEGORIES.find(c => 
            c.name.toLowerCase().trim() === catClean ||
            c.id.toLowerCase().trim() === catClean
          );
          const amount = Number(tx.amount);
          if (cat?.group === 'needs') {
            needs += amount;
            needsDetails[tx.category_name] = (needsDetails[tx.category_name] || 0) + amount;
          } else {
            wants += amount;
            wantsDetails[tx.category_name] = (wantsDetails[tx.category_name] || 0) + amount;
          }
        }
      });

      const nPerc = totalIncome > 0 ? (needs / totalIncome) * 100 : 0;
      const wPerc = totalIncome > 0 ? (wants / totalIncome) * 100 : 0;
      const sPerc = totalIncome > 0 ? (latest.balance / totalIncome) * 100 : 0;

      // Find Top Category
      const expenseOnly = Object.keys(latest)
        .filter(key => !['name', 'income', 'expense', 'balance'].includes(key))
        .map(key => ({ name: key, value: latest[key] }))
        .sort((a,b) => b.value - a.value);

      // Fetch Loans for Debt analysis
      const loans = await loanService.getLoans(user.id);
      const totalDebt = loans.filter(l => l.type === 'debt' && l.status === 'active').reduce((s, l) => s + Number(l.current_balance), 0);
      
      // Fetch Goals for Goal analysis
      const activeGoals = await goalService.getGoals(user.id);
      
      const prevMonth = results[results.length - 2];
      const hasPrevMonth = !!prevMonth && (prevMonth.income > 0 || prevMonth.expense > 0);
      const momChange = (hasPrevMonth && prevMonth.expense > 0) ? ((latest.expense - prevMonth.expense) / prevMonth.expense) * 100 : 0;

      setSummary({
        savingsRate: Math.round(savingsRate),
        topCategory: expenseOnly[0]?.name || '-',
        topCategoryAmount: expenseOnly[0]?.value || 0,
        totalDebt,
        activeGoals: activeGoals.filter(g => g.current_amount < g.target_amount),
        momChange: Math.round(momChange),
        hasPrevMonth,
        hasTransactions: currentMonthTxs.length > 0,
        rule: { 
          needs: Math.round(nPerc), 
          wants: Math.round(wPerc), 
          savings: Math.round(sPerc),
          needsAmount: needs,
          wantsAmount: wants,
          savingsAmount: latest.balance,
          income: totalIncome,
          needsTarget: totalIncome * 0.5,
          wantsTarget: totalIncome * 0.3,
          savingsTarget: totalIncome * 0.2,
          needsDetails,
          wantsDetails
        }
      });

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openBreakdown = (type) => {
    let title = '';
    let items = [];
    let explanation = '';

    if (type === 'savings_rate') {
      title = 'Rincian Skor Tabungan';
      explanation = 'Persentase pendapatan Anda yang berhasil disisihkan bulan ini.';
      items = [
        { name: 'Total Pemasukan', value: summary.rule.income, type: 'loan', iconType: 'Gaji' },
        { name: 'Total Pengeluaran', value: summary.rule.needsAmount + summary.rule.wantsAmount, type: 'debt', iconType: 'Makanan' },
        { name: 'Sisa Tabungan', value: summary.rule.savingsAmount, type: 'loan', iconType: 'Tabungan' }
      ];
    } else if (type === 'top_category') {
      title = 'Kategori Terbesar';
      explanation = 'Daftar seluruh pengeluaran Anda bulan ini, diurutkan dari yang terbesar.';
      const allExpenses = { ...summary.rule.needsDetails, ...summary.rule.wantsDetails };
      items = Object.entries(allExpenses)
        .sort((a,b) => b[1] - a[1])
        .map(([name, value]) => ({ 
          name, 
          value, 
          type: 'debt', 
          iconType: name // Pass the name directly (e.g. "Makanan", "Transport")
        }));
    } else if (type === 'health_status') {
      title = 'Kesehatan Arus Kas';
      explanation = 'Evaluasi kondisi finansial berdasarkan rasio tabungan dan arus kas.';
      items = [
        { name: 'Rasio Tabungan', value: summary.savingsRate, subtext: '% dari Pendapatan', type: 'percentage', iconType: 'Tabungan' },
        { name: 'Total Hutang', value: summary.totalDebt, type: 'debt', iconType: 'Hutang' },
        { name: 'Target Menabung Aktif', value: summary.activeGoals.length, subtext: 'Target', type: 'count', iconType: 'Target' }
      ];
    } else if (type === 'needs') {
      title = 'Kebutuhan (Needs)';
      explanation = 'Pengeluaran esensial (Makan, Tagihan, Transport, dll). Idealnya maksimal 50% dari income.';
      items = Object.entries(summary.rule.needsDetails || {}).map(([name, value]) => ({
        name, value, type: 'debt', iconType: name
      }));
    } else if (type === 'wants') {
      title = 'Keinginan (Wants)';
      explanation = 'Pengeluaran gaya hidup (Hobi, Hiburan, Kopi, dll). Idealnya maksimal 30% dari income.';
      items = Object.entries(summary.rule.wantsDetails || {}).map(([name, value]) => ({
        name, value, type: 'debt', iconType: name
      }));
    } else if (type === 'rule_savings') {
      title = 'Tabungan (Savings)';
      explanation = 'Dana yang disisihkan untuk masa depan. Idealnya minimal 20% dari income.';
      items = [
        { name: 'Tabungan Bulan Ini', value: summary.rule.savingsAmount, type: 'loan', iconType: 'Gaji' },
        { name: 'Target Ideal (20%)', value: summary.rule.income * 0.2, subtext: 'Estimasi', iconType: 'Tabungan' }
      ];
    }

    setBreakdownData({ isOpen: true, title, items, explanation });
  };

  if (loading) return <div className={styles.loading}>Menganalisis data Anda...</div>;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1>Wawasan Keuangan</h1>
          <p>Analisis mendalam performa finansial Anda</p>
        </div>
        
        <div className={styles.periodSelector}>
          <button onClick={() => changeMonth(-1)}><ArrowDownLeft size={16} style={{ transform: 'rotate(45deg)' }} /></button>
          <span>{monthNames[currentMonth - 1]} {currentYear}</span>
          <button onClick={() => changeMonth(1)}><ArrowUpRight size={16} style={{ transform: 'rotate(45deg)' }} /></button>
        </div>
      </header>

      <div className={styles.insightsWrapper}>
        <BorderGlow 
          backgroundColor="#0B0F2A" 
          borderRadius={24} 
          glowColor="192 132 252" 
          glowIntensity={0.5}
        >
          <div className={styles.insightsCard}>
            <div className={styles.insightsHeader}>
              <Zap size={20} className={styles.insightIcon} />
              <h3>Ringkasan & Rekomendasi</h3>
            </div>
            <div className={styles.insightsList}>
              <div className={styles.advisorHeader}>
                <p>Halo! Ini hasil pantauan dompet kamu bulan ini:</p>
              </div>

              {!summary.hasTransactions ? (
                <div className={styles.insightNote}>
                  <p><b>👋 BELUM ADA DATA:</b> Sepertinya kamu belum nyatet transaksi apapun bulan ini. Yuk, mulai catat pemasukan dan pengeluaran kamu biar aku bisa kasih saran yang pas!</p>
                  <button className={styles.ctaBtn} onClick={() => navigate('/history')}>Catat Transaksi <ChevronRight size={14} /></button>
                </div>
              ) : (
                <>
                  {/* KEEP - Positive Habits */}
                  <div className={styles.insightSection}>
                    {summary.savingsRate >= 10 && (
                      <div className={styles.insightKeep}>
                        <p><b>✨ KEEP:</b> Kebiasaan nabung kamu udah oke nih! Kamu berhasil nyisihin {summary.savingsRate}% pendapatan (Rp {formatCurrency(summary.rule.savingsAmount)}). Terusin ya!</p>
                      </div>
                    )}
                    {summary.hasPrevMonth && summary.momChange < -1 && (
                      <div className={styles.insightKeep}>
                        <p><b>✨ KEEP:</b> Keren! Pengeluaran kamu turun {Math.abs(summary.momChange)}% dibanding bulan lalu. Managemen pengeluaran kamu makin jempolan!</p>
                      </div>
                    )}
                    {summary.rule.needs <= 50 && summary.rule.income > 0 && (
                      <div className={styles.insightKeep}>
                        <p><b>✨ KEEP:</b> Pengeluaran kebutuhan pokok kamu masih aman di bawah 50%. Strategi belanja kamu udah tepat!</p>
                      </div>
                    )}
                  </div>

                  {/* START - Improvements */}
                  <div className={styles.insightSection}>
                    {summary.rule.income === 0 && (
                      <div className={styles.insightStart}>
                        <p><b>🚀 START:</b> Kamu belum catat pemasukan nih. Yuk catat gaji atau bonus kamu biar target 50/30/20 nya bisa kelihatan!</p>
                      </div>
                    )}
                    {summary.rule.income > 0 && summary.savingsRate < 20 && (
                      <div className={styles.insightStart}>
                        <p><b>🚀 START:</b> Yuk mulai kejar target tabungan ideal 20%. Masih kurang Rp {formatCurrency(Math.max(0, summary.rule.savingsTarget - summary.rule.savingsAmount))} lagi nih buat nyampe sana.</p>
                        <button className={styles.ctaBtn} onClick={() => navigate('/goals')}>Set Target Baru <ChevronRight size={14} /></button>
                      </div>
                    )}
                    {summary.rule.savingsAmount > 0 && summary.activeGoals.length > 0 && (
                      <div className={styles.insightStart}>
                        <p><b>🚀 START:</b> Ada sisa saldo Rp {formatCurrency(summary.rule.savingsAmount)}. Yuk coba alokasin Rp {formatCurrency(summary.rule.savingsAmount * 0.4)} ke target <b>{summary.activeGoals[0].name}</b> biar makin deket!</p>
                        <button className={styles.ctaBtn} onClick={() => navigate('/goals')}>Alokasikan Sekarang <ChevronRight size={14} /></button>
                      </div>
                    )}
                    {summary.totalDebt > 0 && (
                      <div className={styles.insightStart}>
                        <p><b>🚀 START:</b> Mulai fokus lunasin hutang Rp {formatCurrency(summary.totalDebt)} pelan-pelan yuk. Makin cepet lunas, makin tenang tidurnya!</p>
                        <button className={styles.ctaBtn} onClick={() => navigate('/loans')}>Cicil Hutang <ChevronRight size={14} /></button>
                      </div>
                    )}
                  </div>

                  {/* STOP - Warning/Critical */}
                  <div className={styles.insightSection}>
                    {summary.rule.income > 0 && summary.savingsRate < 0 && (
                      <div className={styles.insightStop}>
                        <p><b>🛑 STOP:</b> Waduh, bulan ini "besar pasak daripada tiang" nih. Kamu defisit Rp {formatCurrency(Math.abs(summary.rule.savingsAmount))}. Stop dulu belanja konsumtif ya!</p>
                        <button className={styles.ctaBtn} onClick={() => navigate('/history')}>Cek Transaksi <ChevronRight size={14} /></button>
                      </div>
                    )}
                    {summary.hasPrevMonth && summary.momChange > 15 && (
                      <div className={styles.insightStop}>
                        <p><b>🛑 STOP:</b> Bahaya! Spending kamu naik tajam {summary.momChange}% dibanding bulan lalu. Rem dulu belanjanya sebelum kebablasan.</p>
                      </div>
                    )}
                    {summary.rule.income > 0 && summary.totalDebt > summary.rule.income * 0.3 && (
                      <div className={styles.insightStop}>
                        <p><b>🛑 STOP:</b> Total hutang kamu udah tembus {Math.round((summary.totalDebt / summary.rule.income) * 100)}% dari income bulan ini. Plis, jangan nambah hutang baru dulu ya.</p>
                      </div>
                    )}
                    {summary.rule.income > 0 && summary.topCategoryAmount > summary.rule.income * 0.2 && (
                      <div className={styles.insightStop}>
                        <p><b>🛑 STOP:</b> Pengeluaran di <b>{summary.topCategory}</b> kegedean banget ({formatCurrency(summary.topCategoryAmount)}). Mending dialokasin buat yang lebih urgent.</p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </BorderGlow>
      </div>

      <div className={styles.summaryGrid}>
        <BorderGlow backgroundColor="#0B0F2A" borderRadius={20} glowColor="224 79 56" glowIntensity={0.5}>
          <div className={styles.summaryCard} onClick={() => openBreakdown('savings_rate')}>
            <span>Skor Tabungan</span>
            <h2>{summary.savingsRate}%</h2>
            <div className={styles.cardFooter}>
              <p>Rasio pendapatan disisihkan.</p>
            </div>
            <div className={styles.healthBar} style={{ background: summary.savingsRate >= 20 ? 'var(--success)' : (summary.savingsRate >= 0 ? 'var(--warning)' : 'var(--danger)') }} />
          </div>
        </BorderGlow>
        <BorderGlow backgroundColor="#0B0F2A" borderRadius={20} glowColor="270 95 75" glowIntensity={0.5}>
          <div className={styles.summaryCard} onClick={() => openBreakdown('top_category')}>
            <span>Pengeluaran Terbesar</span>
            <h2>{summary.topCategory}</h2>
            <div className={styles.cardFooter}>
              <p>Alokasi dana tertinggi.</p>
            </div>
          </div>
        </BorderGlow>
        <BorderGlow backgroundColor="#0B0F2A" borderRadius={20} glowColor={summary.savingsRate >= 20 ? "160 84 39" : "0 84 60"} glowIntensity={0.5}>
          <div className={styles.summaryCard} onClick={() => openBreakdown('health_status')}>
            <span>Kesehatan Arus Kas</span>
            <h2 className={summary.savingsRate >= 20 ? styles.positive : styles.negative}>
              {summary.savingsRate >= 20 ? 'Sangat Baik' : (summary.savingsRate >= 0 ? 'Cukup' : 'Kritis')}
            </h2>
            <div className={styles.cardFooter}>
              <p>Stabilitas finansial saat ini.</p>
            </div>
            <div className={styles.healthBar} style={{ background: summary.savingsRate >= 20 ? 'var(--success)' : (summary.savingsRate >= 0 ? 'var(--warning)' : 'var(--danger)') }} />
          </div>
        </BorderGlow>
      </div>

      <div className={styles.mainGrid}>
        <BorderGlow backgroundColor="#0B0F2A" borderRadius={32} glowColor="160 84 39" glowIntensity={0.4}>
          <div className={styles.chartCard}>
            <h3>
              <TrendingUp size={20} /> Tren Pendapatan & Pengeluaran
            </h3>
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.08)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: 'rgba(255, 255, 255, 0.5)'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: 'rgba(255, 255, 255, 0.5)'}} tickFormatter={val => formatCompact(val)} />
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
                  formatter={(val) => formatCurrency(val)} 
                />
                <Legend iconType="circle" />
                <Area name="Masuk" type="monotone" dataKey="income" stroke="#10B981" fillOpacity={1} fill="url(#colorIncome)" strokeWidth={3} />
                <Area name="Keluar" type="monotone" dataKey="expense" stroke="#EF4444" fillOpacity={1} fill="url(#colorExpense)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </BorderGlow>

        <BorderGlow backgroundColor="#0B0F2A" borderRadius={32} glowColor="38 92 50" glowIntensity={0.4}>
          <div className={styles.chartCard}>
            <h3>
              <PieIcon size={20} /> Aturan 50/30/20
            </h3>
            <p style={{fontSize: '13px', color: 'rgba(255, 255, 255, 0.5)', marginBottom: '20px'}}>
              Alokasi ideal: 50% Kebutuhan, 30% Keinginan, 20% Tabungan.
            </p>
            <div className={styles.ruleSection}>
              <div className={styles.ruleItem} onClick={() => openBreakdown('needs')}>
                <div className={styles.ruleLabel}>
                  <span>Kebutuhan (Needs)</span>
                  <span>{summary.rule.needs}% / 50%</span>
                </div>
                <div className={styles.ruleBar}>
                  <div className={styles.ruleFill} style={{ width: `${summary.rule.needs}%`, background: '#EF4444' }} />
                </div>
                <div className={styles.ruleDetails}>
                  {Object.entries(summary.rule.needsDetails || {}).map(([name, amount]) => (
                    <div key={name} className={styles.detailRow}>
                      <span>{name}</span>
                      <span>{formatCurrency(amount)}</span>
                    </div>
                  ))}
                  {(!summary.rule.needsDetails || Object.keys(summary.rule.needsDetails).length === 0) && <p className={styles.emptyDetail}>Belum ada pengeluaran kebutuhan</p>}
                </div>
              </div>
              
              <div className={styles.ruleItem} onClick={() => openBreakdown('wants')}>
                <div className={styles.ruleLabel}>
                  <span>Keinginan (Wants)</span>
                  <span>{summary.rule.wants}% / 30%</span>
                </div>
                <div className={styles.ruleBar}>
                  <div className={styles.ruleFill} style={{ width: `${summary.rule.wants}%`, background: '#F59E0B' }} />
                </div>
                <div className={styles.ruleDetails}>
                  {Object.entries(summary.rule.wantsDetails || {}).map(([name, amount]) => (
                    <div key={name} className={styles.detailRow}>
                      <span>{name}</span>
                      <span>{formatCurrency(amount)}</span>
                    </div>
                  ))}
                  {(!summary.rule.wantsDetails || Object.keys(summary.rule.wantsDetails).length === 0) && <p className={styles.emptyDetail}>Belum ada pengeluaran keinginan</p>}
                </div>
              </div>

              <div className={styles.ruleItem} onClick={() => openBreakdown('rule_savings')}>
                <div className={styles.ruleLabel}>
                  <span>Tabungan (Savings)</span>
                  <span>{summary.rule.savings}% / 20%</span>
                </div>
                <div className={styles.ruleBar}>
                  <div className={styles.ruleFill} style={{ width: `${summary.rule.savings}%`, background: '#10B981' }} />
                </div>
                <div className={styles.ruleDetails}>
                  <div className={styles.detailRow}>
                    <span>Sisa Saldo</span>
                    <span>{formatCurrency(summary.rule.savingsAmount)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </BorderGlow>

        <BorderGlow backgroundColor="#0B0F2A" borderRadius={32} glowColor="224 79 56" glowIntensity={0.4} className={styles.categoryTrendSection}>
          <div className={styles.chartCard}>
            <h3>
              <BarChart3 size={20} /> Tren Pengeluaran per Kategori
            </h3>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.08)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: 'rgba(255, 255, 255, 0.5)'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: 'rgba(255, 255, 255, 0.5)'}} tickFormatter={val => formatCompact(val)} />
                <Tooltip 
                  cursor={{fill: 'rgba(255, 255, 255, 0.05)'}}
                  contentStyle={{ 
                    background: 'rgba(15, 23, 42, 0.95)', 
                    backdropFilter: 'blur(8px)',
                    borderRadius: '12px', 
                    border: '1px solid rgba(255, 255, 255, 0.1)', 
                    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
                    color: '#FFFFFF'
                  }}
                  itemStyle={{ color: '#FFFFFF' }}
                  formatter={(val) => formatCurrency(val)} 
                />
                <Legend iconType="circle" />
                {CATEGORIES.filter(c => c.type === 'expense').map((cat) => (
                  <Bar 
                    key={cat.id} 
                    dataKey={cat.name} 
                    stackId="a" 
                    fill={cat.color} 
                    radius={[0, 0, 0, 0]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </BorderGlow>
      </div>

      {summary.activeGoals.length > 0 && (
        <div className={styles.goalsProgress}>
          <h3>Target Menabung Aktif</h3>
          <div className={styles.goalsGrid}>
            {summary.activeGoals.map(goal => (
              <div key={goal.id} className={styles.goalCard}>
                <div className={styles.goalInfo}>
                  <span>{goal.name}</span>
                  <span>{Math.round((goal.current_amount / goal.target_amount) * 100)}%</span>
                </div>
                <div className={styles.goalBar}>
                  <div className={styles.goalFill} style={{ width: `${(goal.current_amount / goal.target_amount) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <BreakdownModal 
        isOpen={breakdownData.isOpen}
        onClose={() => setBreakdownData({ ...breakdownData, isOpen: false })}
        title={breakdownData.title}
        items={breakdownData.items}
        explanation={breakdownData.explanation}
      />
    </div>
  );
};

export default Analytics;
