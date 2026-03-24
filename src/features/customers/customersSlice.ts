import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import api from "../../api/axios";
import type { Customer, Account, Transaction } from "../../types/domain";

type Rej = string;

/** ✅ Fetch all customers */
export const fetchCustomers = createAsyncThunk<
  Customer[],
  void,
  { rejectValue: Rej }
>("customers/fetchAll", async (_, { rejectWithValue }) => {
  try {
    const res = await api.get<Customer[]>("/customers");
    return res.data;
  } catch (e: any) {
    return rejectWithValue(e.message ?? "Failed to load customers");
  }
});

/** ✅ Add customer */
export const addCustomer = createAsyncThunk<
  Customer,
  Omit<Customer, "id">,
  { rejectValue: Rej }
>("customers/add", async (payload, { rejectWithValue }) => {
  try {
    const res = await api.post<Customer>("/customers", payload);
    return res.data;
  } catch (e: any) {
    return rejectWithValue(e.message ?? "Failed to add customer");
  }
});

/** ✅ Update customer */
export const updateCustomer = createAsyncThunk<
  Customer,
  { id: number; changes: Partial<Customer> },
  { rejectValue: Rej }
>("customers/update", async ({ id, changes }, { rejectWithValue }) => {
  try {
    const res = await api.put<Customer>(`/customers/${id}`, {
      id,
      ...changes,
    });
    return res.data;
  } catch (e: any) {
    return rejectWithValue(e.message ?? "Failed to update customer");
  }
});

/** ✅ Delete customer → cascade delete accounts + transactions */
export const deleteCustomerCascade = createAsyncThunk<
  number,
  number,
  { rejectValue: Rej }
>("customers/deleteCascade", async (customerId, { rejectWithValue }) => {
  try {
    // Delete accounts + transactions linked to this customer
    const accounts = (
      await api.get<Account[]>("/accounts", {
        params: { customerId },
      })
    ).data;

    for (const acc of accounts) {
      const txns = (
        await api.get<Transaction[]>("/transactions", {
          params: { accountId: acc.id },
        })
      ).data;

      for (const t of txns) {
        await api.delete(`/transactions/${t.id}`);
      }

      await api.delete(`/accounts/${acc.id}`);
    }

    await api.delete(`/customers/${customerId}`);
    return customerId;
  } catch (e: any) {
    return rejectWithValue(e.message ?? "Failed to delete customer");
  }
});

interface CustomersState {
  items: Customer[];
  loading: boolean;
  error?: string | null;
}

const initialState: CustomersState = {
  items: [],
  loading: false,
  error: null,
};

const customersSlice = createSlice({
  name: "customers",
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchCustomers.pending, (s) => {
      s.loading = true;
      s.error = null;
    });
    b.addCase(fetchCustomers.fulfilled, (s, a) => {
      s.loading = false;
      s.items = a.payload;
    });
    b.addCase(fetchCustomers.rejected, (s, a) => {
      s.loading = false;
      s.error = a.payload ?? "Error loading customers";
    });

    b.addCase(addCustomer.fulfilled, (s, a) => {
      s.items.push(a.payload);
    });

    b.addCase(updateCustomer.fulfilled, (s, a) => {
      const idx = s.items.findIndex((c) => c.id === a.payload.id);
      if (idx !== -1) s.items[idx] = a.payload;
    });

    b.addCase(deleteCustomerCascade.fulfilled, (s, a) => {
      s.items = s.items.filter((c) => c.id !== a.payload);
    });
  },
});

export default customersSlice.reducer;