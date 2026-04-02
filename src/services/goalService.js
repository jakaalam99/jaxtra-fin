import { supabase } from '../lib/supabase';

export const goalService = {
  async getGoals(userId) {
    const { data, error } = await supabase
      .from('savings_goals')
      .select('*, goal_allocations(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async addGoal(goal) {
    const { data, error } = await supabase
      .from('savings_goals')
      .insert([goal])
      .select();

    if (error) throw error;
    return data[0];
  },

  async updateGoal(id, updates) {
    const { data, error } = await supabase
      .from('savings_goals')
      .update(updates)
      .eq('id', id)
      .select();

    if (error) throw error;
    return data[0];
  },

  async deleteGoal(id) {
    const { error } = await supabase
      .from('savings_goals')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  async addAllocation(allocation) {
    const { data, error } = await supabase
      .from('goal_allocations')
      .insert([allocation])
      .select();

    if (error) throw error;
    return data[0];
  },

  async deleteAllocation(id) {
    const { error } = await supabase
      .from('goal_allocations')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  async getAllocations(goalId) {
    const { data, error } = await supabase
      .from('goal_allocations')
      .select('*')
      .eq('goal_id', goalId)
      .order('date', { ascending: false });

    if (error) throw error;
    return data || [];
  }
};
