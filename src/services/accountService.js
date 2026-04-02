import { supabase } from '../lib/supabase';

export const accountService = {
  async getAccounts(userId) {
    const { data, error } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async addAccount(account) {
    const { data, error } = await supabase
      .from('accounts')
      .insert([account])
      .select();

    if (error) throw error;
    return data[0];
  },

  async updateAccount(id, updates) {
    const { data, error } = await supabase
      .from('accounts')
      .update(updates)
      .eq('id', id)
      .select();

    if (error) throw error;
    return data[0];
  },

  async deleteAccount(id) {
    const { error } = await supabase
      .from('accounts')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
};
