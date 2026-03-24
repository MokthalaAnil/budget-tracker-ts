export type AccountType = "Savings" | "Current";
export type TxnType = "Credit" | "Debit";

export interface Customer {
  id: number;
  crin: string;
  name: string;
  mobile: string;
  mailId: string;
}

export interface Account {
  id: number;
  customerId: number;
  accountNum: string;
  type: AccountType;
  currentBalance: number;
}

export interface Transaction {
  id: number;
  accountId: number;
  txnDate: string;
  header: string;
  amount: number;
  txnType: TxnType;
}