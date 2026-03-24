import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../app/hooks";

import {
  fetchTransactionsByAccount,
  addTransaction,
  updateTransaction,
  deleteTransaction
} from "../features/transactions/transactionsSlice";

import api from "../api/axios";
import type { Account, Transaction, TxnType } from "../types/domain";

export default function StatementsPage() {
  const { accountId } = useParams();
  const id = Number(accountId);

  const dispatch = useAppDispatch();

  const txMap = useAppSelector((s) => s.transactions.byAccount);
  const loading = useAppSelector((s) => s.transactions.loading);
  const items = txMap[id] ?? [];

  const [account, setAccount] = useState<Account | null>(null);

  const [form, setForm] = useState<Omit<Transaction, "id" | "accountId">>({
    txnDate: new Date().toISOString().slice(0, 10),
    header: "",
    amount: 0,
    txnType: "Credit"
  });

  const [editingId, setEditingId] = useState<number | null>(null);

  const loadAccount = async () => {
    const res = await api.get<Account>(`/accounts/${id}`);
    setAccount(res.data);
  };

  useEffect(() => {
    dispatch(fetchTransactionsByAccount(id));
    loadAccount();
  }, [dispatch, id]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, accountId: id };

    if (editingId) {
      await dispatch(updateTransaction({ id: editingId, changes: payload }));
    } else {
      await dispatch(addTransaction(payload));
    }

    setForm({
      txnDate: new Date().toISOString().slice(0, 10),
      header: "",
      amount: 0,
      txnType: "Credit"
    });
    setEditingId(null);
    loadAccount();
  };

  const onEdit = (t: Transaction) => {
    setForm({
      txnDate: t.txnDate,
      header: t.header,
      amount: t.amount,
      txnType: t.txnType
    });
    setEditingId(t.id);
  };

  const onDelete = async (t: Transaction) => {
    if (confirm("Delete this transaction?")) {
      await dispatch(deleteTransaction(t.id));
      loadAccount();
    }
  };

  return (
    <main style={{ padding: 24 }}>
      <h2>Statement</h2>

      <Link to="/home">← Back to Customers</Link>

      {account && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>Account Summary</h3>
          <p>
            <strong>Account #:</strong> {account.accountNum}
          </p>
          <p>
            <strong>Type:</strong> {account.type}
          </p>
          <p>
            <strong>Current Balance:</strong>{" "}
            ₹ {account.currentBalance.toLocaleString()}
          </p>
        </div>
      )}

      {/* FORM */}
      <form
        onSubmit={onSubmit}
        className="toolbar"
        style={{
          marginTop: 24,
          display: "flex",
          gap: 10,
          flexWrap: "wrap"
        }}
      >
        <input
          type="date"
          value={form.txnDate}
          onChange={(e) => setForm({ ...form, txnDate: e.target.value })}
          required
        />
        <input
          placeholder="Header"
          value={form.header}
          onChange={(e) => setForm({ ...form, header: e.target.value })}
          required
        />
        <input
          type="number"
          placeholder="Amount"
          value={form.amount}
          onChange={(e) =>
            setForm({ ...form, amount: Number(e.target.value) })
          }
          required
        />

        <select
          value={form.txnType}
          onChange={(e) => setForm({ ...form, txnType: e.target.value as TxnType })}
        >
          <option value="Credit">Credit</option>
          <option value="Debit">Debit</option>
        </select>

        <button className="primary" type="submit">
          {editingId ? "Update" : "Add"}
        </button>

        {editingId && (
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm({
                txnDate: new Date().toISOString().slice(0, 10),
                header: "",
                amount: 0,
                txnType: "Credit"
              });
            }}
          >
            Cancel
          </button>
        )}
      </form>

      {/* Transactions Table */}
      <h3 style={{ marginTop: 24 }}>Transactions</h3>

      {loading && <p>Loading...</p>}

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Date</th>
            <th>Header</th>
            <th style={{ textAlign: "right" }}>Amount</th>
            <th>Type</th>
            <th style={{ width: 160 }}>Actions</th>
          </tr>
        </thead>

        <tbody>
          {items.map((t) => (
            <tr key={t.id}>
              <td>{t.txnDate}</td>
              <td>{t.header}</td>
              <td
                style={{
                  textAlign: "right",
                  color: t.txnType === "Debit" ? "red" : "green"
                }}
              >
                ₹ {t.amount.toLocaleString()}
              </td>
              <td>{t.txnType}</td>
              <td style={{ display: "flex", gap: 8 }}>
                <button onClick={() => onEdit(t)}>Edit</button>
                <button
                  onClick={() => onDelete(t)}
                  style={{ color: "red", borderColor: "red" }}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}

          {items.length === 0 && (
            <tr>
              <td colSpan={5} style={{ textAlign: "center", padding: 16 }}>
                No transactions found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </main>
  );
}