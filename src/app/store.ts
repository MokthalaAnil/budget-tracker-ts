import { configureStore } from "@reduxjs/toolkit";
import customersReducer from "../features/customers/customersSlice";
import accountsReducer from "../features/accounts/accountsSlice";
import transactionsReducer from "../features/transactions/transactionsSlice";

export const store = configureStore({
  reducer: {
    customers: customersReducer,
    accounts: accountsReducer,
    transactions: transactionsReducer
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;