import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Users, CreditCard, Activity, Settings as SettingsIcon, ShieldCheck } from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import styles from './Admin.module.css';

const Admin = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({ users: 0, transactions: 0, volume: 0 });
  const [config, setConfig] = useState({ show_budgeting: true, show_analytics: true });
  const [loading, setLoading] = useState(true);
  
  // User creation state
  const [newUser, setNewUser] = useState({ email: '', password: '', fullName: '', role: 'user' });
  const [isCreating, setIsCreating] = useState(false);
  const [createMsg, setCreateMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setIsCreating(true);
    setCreateMsg({ type: '', text: '' });

    try {
      // NOTE: This uses the standard signup client-side. 
      // For a true "Admin Create", a Supabase Edge Function with Service Role is recommended.
      const { data, error } = await supabase.auth.signUp({
        email: newUser.email,
        password: newUser.password,
        options: {
          data: {
            full_name: newUser.fullName,
          }
        }
      });

      if (error) throw error;

      // If specific role is admin, we update the profile (requires RLS to allow)
      if (newUser.role === 'admin') {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ role: 'admin' })
          .eq('id', data.user.id);
        if (profileError) throw profileError;
      }

      setCreateMsg({ type: 'success', text: `User ${newUser.email} created! (They need to confirm email if enabled)` });
      setNewUser({ email: '', password: '', fullName: '', role: 'user' });
      fetchAdminData();
    } catch (err) {
      setCreateMsg({ type: 'error', text: err.message });
    } finally {
      setIsCreating(false);
    }
  };


  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [usersCount, txsCount, configData] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('transactions').select('*', { count: 'exact', head: true }),
        supabase.from('app_config').select('*').eq('key', 'user_features').single()
      ]);

      const { data: volumeData } = await supabase.rpc('get_total_volume'); // I'll need to add this function to SQL or just fetch all and sum (not scalable but okay for now)
      // Since I can't add RPC easily, I'll sum manually for now
      const { data: allTxs } = await supabase.from('transactions').select('amount');
      const totalVolume = allTxs?.reduce((sum, tx) => sum + Number(tx.amount), 0) || 0;

      setStats({
        users: usersCount.count || 0,
        transactions: txsCount.count || 0,
        volume: totalVolume
      });

      if (configData.data) setConfig(configData.data.value);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFeature = async (feature) => {
    const newConfig = { ...config, [feature]: !config[feature] };
    setConfig(newConfig);
    await supabase.from('app_config').upsert({ key: 'user_features', value: newConfig });
  };

  if (user?.profile?.role !== 'admin') {
    return (
        <div className={styles.error}>Access Denied. Admins Only.</div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.titleInfo}>
          <h1>Admin Control Center</h1>
          <p>System monitoring and configuration</p>
        </div>
        <div className={styles.badge}>
          <ShieldCheck size={18} />
          Administrator
        </div>
      </header>

      <div className={styles.statsGrid}>
        <div className={`${styles.statCard} card`}>
          <div className={styles.statIcon}><Users size={24} /></div>
          <div className={styles.statInfo}>
            <span>Total Users</span>
            <h3>{stats.users}</h3>
          </div>
        </div>
        <div className={`${styles.statCard} card`}>
          <div className={styles.statIcon}><CreditCard size={24} /></div>
          <div className={styles.statInfo}>
            <span>Total Transactions</span>
            <h3>{stats.transactions}</h3>
          </div>
        </div>
        <div className={`${styles.statCard} card`}>
          <div className={styles.statIcon}><Activity size={24} /></div>
          <div className={styles.statInfo}>
            <span>System Volume</span>
            <h3>${stats.volume.toLocaleString()}</h3>
          </div>
        </div>
      </div>

      <div className={styles.mainGrid}>
          <section className={`${styles.configCard} card`}>
            <div className={styles.sectionHeader}>
              <Users size={20} />
              <h3>User Management</h3>
            </div>
            <p className={styles.desc}>Create new user accounts directly.</p>
            <form onSubmit={handleCreateUser} className={styles.userForm}>
              <input 
                type="text" 
                placeholder="Full Name" 
                value={newUser.fullName}
                onChange={e => setNewUser({...newUser, fullName: e.target.value})}
                required 
              />
              <input 
                type="email" 
                placeholder="Email Address" 
                value={newUser.email}
                onChange={e => setNewUser({...newUser, email: e.target.value})}
                required 
              />
              <input 
                type="password" 
                placeholder="Password" 
                value={newUser.password}
                onChange={e => setNewUser({...newUser, password: e.target.value})}
                required 
              />
              <select 
                value={newUser.role}
                onChange={e => setNewUser({...newUser, role: e.target.value})}
              >
                <option value="user">Standard User</option>
                <option value="admin">Administrator</option>
              </select>
              <button type="submit" className="btn-primary" disabled={isCreating}>
                {isCreating ? 'Creating...' : 'Create User'}
              </button>
              {createMsg.text && (
                <div className={`${styles.message} ${styles[createMsg.type]}`}>
                  {createMsg.text}
                </div>
              )}
            </form>
          </section>

          <section className={`${styles.configCard} card`}>

            <div className={styles.sectionHeader}>
              <SettingsIcon size={20} />
              <h3>Feature Management</h3>
            </div>
            <p className={styles.desc}>Enable or disable features for all users.</p>
            <div className={styles.toggleList}>
              <div className={styles.toggleItem}>
                <div className={styles.toggleText}>
                  <h4>Budgeting System</h4>
                  <p>Shows Plan vs Actual tracking on dashboard</p>
                </div>
                <button 
                  className={`${styles.toggle} ${config.show_budgeting ? styles.active : ''}`}
                  onClick={() => handleToggleFeature('show_budgeting')}
                >
                  <div className={styles.knob}></div>
                </button>
              </div>
              <div className={styles.toggleItem}>
                <div className={styles.toggleText}>
                  <h4>Advanced Analytics</h4>
                  <p>Provides 6-month trend visualizations</p>
                </div>
                <button 
                  className={`${styles.toggle} ${config.show_analytics ? styles.active : ''}`}
                  onClick={() => handleToggleFeature('show_analytics')}
                >
                  <div className={styles.knob}></div>
                </button>
              </div>
            </div>
          </section>

          <section className={`${styles.analyticsOverview} card`}>
            <h3>Usage Growth</h3>
            <div className={styles.chart}>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={[{name: 'Users', val: stats.users}, {name: 'TXs', val: stats.transactions}]}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255, 255, 255, 0.1)" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="val" fill="var(--accent-gradient)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
    </div>
  );
};

export default Admin;
