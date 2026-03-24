import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/axios";
import type { Account, Transaction } from "../../types/domain";

type Rej = string;

/** ✅ Fetch accounts by customer */
export const fetchAccountsByCustomer = createAsyncThunk<
  { customerId: number; accounts: Account[] },
  number,
  { rejectValue: Rej }
>("accounts/fetchByCustomer", async (customerId, { rejectWithValue }) => {
  try {
    const res = await api.get<Account[]>("/accounts", {
      params: { customerId },
    });
    return { customerId, accounts: res.data };
  } catch (e: any) {
    return rejectWithValue(e.message ?? "Failed to load accounts");
  }
});

/** ✅ Add account */
export const addAccount = createAsyncThunk<
  Account,
  Omit<Account, "id">,
  { rejectValue: Rej }
>("accounts/add", async (payload, { rejectWithValue }) => {
  try {
    const res = await api.post<Account>("/accounts", payload);
    return res.data;
  } catch (e: any) {
    return rejectWithValue(e.message ?? "Failed to add account");
  }
});

/** ✅ Update account */
export const updateAccount = createAsyncThunk<
  Account,
  { id: number; changes: Partial<Account> },
  { rejectValue: Rej }
>("accounts/update", async ({ id, changes }, { rejectWithValue }) => {
  try {
    const current = (await api.get<Account>(`/accounts/${id}`)).data;
    const updated = { ...current, ...changes };
    const res = await api.put<Account>(`/accounts/${id}`, updated);
    return res.data;
  } catch (e: any) {
    return rejectWithValue(e.message ?? "Failed to update account");
  }
});

/** ✅ Delete account → cascade delete transactions */
export const deleteAccountCascade = createAsyncThunk<
  { id: number; customerId: number },
  { id: number; customerId: number },
  { rejectValue: Rej }
>("accounts/deleteCascade", async ({ id, customerId }, { rejectWithValue }) => {
  try {
    const txns = (
      await api.get<Transaction[]>("/transactions", {
        params: { accountId: id },
      })
    ).data;

    for (const t of txns) {
      await api.delete(`/transactions/${t.id}`);
    }

    await api.delete(`/accounts/${id}`);

    return { id, customerId };
  } catch (e: any) {
    return rejectWithValue(e.message ?? "Failed to delete account");
  }
});

interface AccountsState {
  byCustomer: Record<number, Account[]>;
  loading: boolean;
  error?: string | null;
}

const initialState: AccountsState = {
  byCustomer: {},
  loading: false,
  error: null,
};

const accountsSlice = createSlice({
  name: "accounts",
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchAccountsByCustomer.pending, (s) => {
      s.loading = true;
    });

    b.addCase(fetchAccountsByCustomer.fulfilled, (s, a) => {
      s.loading = false;
      s.byCustomer[a.payload.customerId] = a.payload.accounts;
    });

    b.addCase(addAccount.fulfilled, (s, a) => {
      const acc = a.payload;
      s.byCustomer[acc.customerId] ??= [];
      s.byCustomer[acc.customerId].push(acc);
    });

    b.addCase(updateAccount.fulfilled, (s, a) => {
      const acc = a.payload;
      const list = s.byCustomer[acc.customerId] ?? [];
      const idx = list.findIndex((x) => x.id === acc.id);
      if (idx !== -1) list[idx] = acc;
    });

    b.addCase(deleteAccountCascade.fulfilled, (s, a) => {
      const { id, customerId } = a.payload;
      s.byCustomer[customerId] = (s.byCustomer[customerId] ?? []).filter(
        (x) => x.id !== id
      );
    });
  },
});

export default accountsSlice.reducer;