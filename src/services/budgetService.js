import { supabase } from '../lib/supabase';

export const budgetService = {
  async getBudgets(userId, month, year) {
    const { data, error } = await supabase
      .from('budgets')
      .select('*')
      .eq('user_id', userId)
      .eq('month', month)
      .eq('year', year);

    if (error) throw error;
    return data;
  },

  async saveBudget(budget) {
    const { data, error } = await supabase
      .from('budgets')
      .upsert(budget, { onConflict: 'user_id, category_name, month, year' })
      .select();

    if (error) throw error;
    return data[0];
  }
};
