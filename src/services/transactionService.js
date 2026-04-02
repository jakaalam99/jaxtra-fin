import { supabase } from '../lib/supabase';

export const transactionService = {
  async getTransactions(userId, month, year, accountId = null) {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

    let query = supabase
      .from('transactions')
      .select('*, accounts!account_id(name), to_accounts:accounts!to_account_id(name)')
      .eq('user_id', userId)
      .gte('date', startDate)
      .lte('date', endDate);

    if (accountId) {
      query = query.or(`account_id.eq.${accountId},to_account_id.eq.${accountId}`);
    }

    const { data, error } = await query.order('date', { ascending: false });

    if (error) throw error;
    return data;
  },

  async getRecentTransactions(userId, limit = 5) {
    const { data, error } = await supabase
      .from('transactions')
      .select('*, accounts!account_id(name), to_accounts:accounts!to_account_id(name)')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data;
  },

  async addTransaction(transaction) {
    const { data, error } = await supabase
      .from('transactions')
      .insert([transaction])
      .select();

    if (error) throw error;
    return data[0];
  },

  async deleteTransaction(id) {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  async updateTransaction(id, updates) {
    const { data, error } = await supabase
      .from('transactions')
      .update(updates)
      .eq('id', id)
      .select();

    if (error) throw error;
    return data[0];
  },

  async getInsightsTransactions(userId, days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const startDateWIB = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(startDate);
    
    const { data, error } = await supabase
      .from('transactions')
      .select('*, accounts!account_id(name)')
      .eq('user_id', userId)
      .gte('date', startDateWIB);

    if (error) throw error;
    return data;
  }
};
