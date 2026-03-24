import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/axios";
import type { Transaction, Account } from "../../types/domain";

type Rej = string;

/** ✅ Utility: credits – debits */
const sumFromTxns = (txs: Transaction[]) =>
  txs.reduce(
    (sum, t) => sum + (t.txnType === "Credit" ? t.amount : -t.amount),
    0
  );

/** ✅ Fetch transactions for an account */
export const fetchTransactionsByAccount = createAsyncThunk<
  { accountId: number; items: Transaction[] },
  number,
  { rejectValue: Rej }
>("transactions/fetchByAccount", async (accountId, { rejectWithValue }) => {
  try {
    const res = await api.get<Transaction[]>("/transactions", {
      params: { accountId }
    });
    return { accountId, items: res.data };
  } catch (e: any) {
    return rejectWithValue(e.message ?? "Failed to fetch transactions");
  }
});

/** ✅ Recalculate account balance */
export const recalcAndUpdateBalance = createAsyncThunk<
  { accountId: number; balance: number },
  number,
  { rejectValue: Rej }
>("transactions/recalcBalance", async (accountId, { rejectWithValue }) => {
  try {
    const txs = (
      await api.get<Transaction[]>("/transactions", {
        params: { accountId }
      })
    ).data;

    const balance = sumFromTxns(txs);

    const acc = (await api.get<Account>(`/accounts/${accountId}`)).data;

    await api.put(`/accounts/${accountId}`, {
      ...acc,
      currentBalance: balance
    });

    return { accountId, balance };
  } catch (e: any) {
    return rejectWithValue(e.message ?? "Failed to update balance");
  }
});

/** ✅ Add transaction */
export const addTransaction = createAsyncThunk<
  Transaction,
  Omit<Transaction, "id">,
  { rejectValue: Rej }
>("transactions/add", async (payload, { dispatch, rejectWithValue }) => {
  try {
    const res = await api.post<Transaction>("/transactions", payload);
    await dispatch(recalcAndUpdateBalance(payload.accountId));
    return res.data;
  } catch (e: any) {
    return rejectWithValue(e.message ?? "Failed to add transaction");
  }
});

/** ✅ Update transaction */
export const updateTransaction = createAsyncThunk<
  Transaction,
  { id: number; changes: Partial<Transaction> },
  { rejectValue: Rej }
>("transactions/update", async ({ id, changes }, { dispatch, rejectWithValue }) => {
  try {
    const current = (await api.get<Transaction>(`/transactions/${id}`)).data;
    const updated = { ...current, ...changes };

    const res = await api.put<Transaction>(`/transactions/${id}`, updated);

    await dispatch(recalcAndUpdateBalance(updated.accountId));

    return res.data;
  } catch (e: any) {
    return rejectWithValue(e.message ?? "Failed to update transaction");
  }
});

/** ✅ Delete transaction */
export const deleteTransaction = createAsyncThunk<
  { id: number; accountId: number },
  number,
  { rejectValue: Rej }
>("transactions/delete", async (id, { dispatch, rejectWithValue }) => {
  try {
    const current = (await api.get<Transaction>(`/transactions/${id}`)).data;

    await api.delete(`/transactions/${id}`);

    await dispatch(recalcAndUpdateBalance(current.accountId));

    return { id, accountId: current.accountId };
  } catch (e: any) {
    return rejectWithValue(e.message ?? "Failed to delete transaction");
  }
});

interface TxnState {
  byAccount: Record<number, Transaction[]>;
  loading: boolean;
  error?: string | null;
}

const initialState: TxnState = {
  byAccount: {},
  loading: false,
  error: null
};

const transactionsSlice = createSlice({
  name: "transactions",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTransactionsByAccount.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTransactionsByAccount.fulfilled, (state, action) => {
        state.loading = false;
        state.byAccount[action.payload.accountId] = action.payload.items;
      })
      .addCase(fetchTransactionsByAccount.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to load transactions";
      })

      .addCase(addTransaction.fulfilled, (state, action) => {
        const tx = action.payload;
        state.byAccount[tx.accountId] ??= [];
        state.byAccount[tx.accountId].push(tx);
      })

      .addCase(updateTransaction.fulfilled, (state, action) => {
        const tx = action.payload;
        const list = state.byAccount[tx.accountId] ?? [];
        const idx = list.findIndex((t) => t.id === tx.id);
        if (idx !== -1) list[idx] = tx;
      })

      .addCase(deleteTransaction.fulfilled, (state, action) => {
        const { id, accountId } = action.payload;
        state.byAccount[accountId] =
          (state.byAccount[accountId] ?? []).filter((t) => t.id !== id);
      });
  }
});

export default transactionsSlice.reducer;