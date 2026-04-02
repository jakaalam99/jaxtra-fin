import { supabase } from '../lib/supabase';

export const loanService = {
  async getLoans(userId) {
    const { data, error } = await supabase
      .from('loans')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async addLoan(loan) {
    const { data, error } = await supabase
      .from('loans')
      .insert([loan])
      .select();

    if (error) throw error;
    return data[0];
  },

  async updateLoan(id, updates) {
    const { id: _, ...updateFields } = updates;
    const { data, error } = await supabase
      .from('loans')
      .update(updateFields)
      .eq('id', id)
      .select();

    if (error) throw error;
    return data[0];
  },

  async deleteLoan(id) {
    const { error } = await supabase
      .from('loans')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  async addRepayment(loanId, transactionData) {
    // 1. Create the transaction (which will trigger balance update)
    const { data: tx, error: txError } = await supabase
      .from('transactions')
      .insert([transactionData])
      .select()
      .single();

    if (txError) throw txError;

    // 2. Update the loan balance
    const { data: loan, error: loanFetchError } = await supabase
      .from('loans')
      .select('current_balance, type')
      .eq('id', loanId)
      .single();

    if (loanFetchError) throw loanFetchError;

    // For debts (money you owe), repayment DECREASES current_balance
    // For loans (money others owe you), repayment DECREASES current_balance
    const newBalance = parseFloat(loan.current_balance) - transactionData.amount;
    
    const { error: loanUpdateError } = await supabase
      .from('loans')
      .update({ 
        current_balance: newBalance,
        status: newBalance <= 0 ? 'paid' : 'active'
      })
      .eq('id', loanId);

    if (loanUpdateError) throw loanUpdateError;

    return tx;
  },

  async getRepayments(userId, loanName) {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .ilike('notes', `%${loanName}%`)
      .order('date', { ascending: false });

    if (error) throw error;
    return data || [];
  }
};
