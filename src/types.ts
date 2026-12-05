export type TxType = 'income' | 'expense';

/**
 * One money entry.
 * `amount` is whole satang (1 baht = 100) so sums never drift like floats do.
 * `date` is the user's local calendar day, `YYYY-MM-DD`, never a UTC timestamp.
 */
export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  category: string;
  note: string;
  date: string;
  createdAt: number;
  updatedAt: number;
}

export type TxInput = Pick<Transaction, 'type' | 'amount' | 'category' | 'note' | 'date'>;

/** Monthly spending limit per expense category, in satang. Applies to every month. */
export type BudgetLimits = Record<string, number>;

export interface Category {
  id: string;
  name: string;
  type: TxType;
  color: string;
}
