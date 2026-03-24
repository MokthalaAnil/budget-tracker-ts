import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "../app/hooks";

import {
  fetchCustomers,
  addCustomer,
  updateCustomer,
  deleteCustomerCascade
} from "../features/customers/customersSlice";

import {
  fetchAccountsByCustomer,
  addAccount,
  updateAccount,
  deleteAccountCascade
} from "../features/accounts/accountsSlice";

import type { Customer, Account } from "../types/domain";
import { useNavigate } from "react-router-dom";

export default function CustomersPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const customers = useAppSelector((s) => s.customers.items);
  const loading = useAppSelector((s) => s.customers.loading);
  const accountsByCustomer = useAppSelector((s) => s.accounts.byCustomer);

  const [expandedCustomerId, setExpandedCustomerId] = useState<number | null>(
    null
  );

  // Customer form state
  const [form, setForm] = useState<Omit<Customer, "id">>({
    crin: "",
    name: "",
    mobile: "",
    mailId: ""
  });
  const [editingId, setEditingId] = useState<number | null>(null);

  useEffect(() => {
    dispatch(fetchCustomers());
  }, [dispatch]);

  const resetForm = () => {
    setForm({
      crin: "",
      name: "",
      mobile: "",
      mailId: ""
    });
    setEditingId(null);
  };

  const onSubmitCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await dispatch(updateCustomer({ id: editingId, changes: form }));
    } else {
      await dispatch(addCustomer(form));
    }
    resetForm();
  };

  const onToggleExpand = async (customerId: number) => {
    if (expandedCustomerId === customerId) {
      setExpandedCustomerId(null);
      return;
    }
    setExpandedCustomerId(customerId);
    await dispatch(fetchAccountsByCustomer(customerId));
  };

  const onEditCustomer = (c: Customer) => {
    setForm({
      crin: c.crin,
      name: c.name,
      mobile: c.mobile,
      mailId: c.mailId
    });
    setEditingId(c.id);
  };

  const onDeleteCustomer = async (id: number) => {
    if (confirm("Delete this customer and all linked accounts + transactions?")) {
      await dispatch(deleteCustomerCascade(id));
    }
  };

  return (
    <main style={{ padding: 24 }}>
      <h2>Customers</h2>

      {/* Customer Form */}
      <form
        onSubmit={onSubmitCustomer}
        className="card"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: 12,
          marginBottom: 24
        }}
      >
        <input
          placeholder="CRIN"
          value={form.crin}
          onChange={(e) => setForm({ ...form, crin: e.target.value })}
          required
        />
        <input
          placeholder="Customer Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          placeholder="Mobile"
          value={form.mobile}
          onChange={(e) => setForm({ ...form, mobile: e.target.value })}
          required
        />
        <input
          placeholder="Mail ID"
          value={form.mailId}
          onChange={(e) => setForm({ ...form, mailId: e.target.value })}
          required
        />

        <div style={{ display: "flex", gap: 8 }}>
          <button className="primary" type="submit">
            {editingId ? "Update" : "Add"}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {loading && <p>Loading customers...</p>}

      {/* Customers Table */}
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={{ width: 40 }} />
            <th>CRIN</th>
            <th>Name</th>
            <th>Mobile</th>
            <th>Mail Id</th>
            <th style={{ width: 220 }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((c) => (
            <CustomerRow
              key={c.id}
              customer={c}
              expanded={expandedCustomerId === c.id}
              accounts={accountsByCustomer[c.id] ?? []}
              onToggle={() => onToggleExpand(c.id)}
              onEdit={() => onEditCustomer(c)}
              onDelete={() => onDeleteCustomer(c.id)}
              navigate={navigate}
              dispatch={dispatch}
            />
          ))}

          {customers.length === 0 && (
            <tr>
              <td colSpan={6} style={{ textAlign: "center", padding: 24 }}>
                No customers added yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </main>
  );
}

function CustomerRow({
  customer,
  expanded,
  accounts,
  onToggle,
  onEdit,
  onDelete,
  navigate,
  dispatch
}: {
  customer: Customer;
  expanded: boolean;
  accounts: Account[];
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  navigate: (path: string) => void;
  dispatch: any;
}) {
  return (
    <>
      <tr style={{ background: expanded ? "#fafafa" : "transparent" }}>
        <td>
          <button onClick={onToggle}>{expanded ? "▾" : "▸"}</button>
        </td>
        <td>{customer.crin}</td>
        <td>{customer.name}</td>
        <td>{customer.mobile}</td>
        <td>{customer.mailId}</td>
        <td style={{ display: "flex", gap: 8 }}>
          <button onClick={onEdit}>Edit</button>
          <button
            onClick={onDelete}
            style={{ color: "#d64545", borderColor: "#d64545" }}
          >
            Delete
          </button>
        </td>
      </tr>

      {expanded && (
        <tr>
          <td></td>
          <td colSpan={5}>
            <AccountsNested
              customerId={customer.id}
              accounts={accounts}
              navigate={navigate}
              dispatch={dispatch}
            />
          </td>
        </tr>
      )}
    </>
  );
}

function AccountsNested({
  customerId,
  accounts,
  navigate,
  dispatch
}: {
  customerId: number;
  accounts: Account[];
  navigate: (path: string) => void;
  dispatch: any;
}) {
  const [form, setForm] = useState<Omit<Account, "id" | "customerId">>({
    accountNum: "",
    type: "Savings",
    currentBalance: 0
  });

  const [editingAccountId, setEditingAccountId] = useState<number | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingAccountId) {
      await dispatch(
        updateAccount({
          id: editingAccountId,
          changes: { ...form, customerId }
        })
      );
    } else {
      await dispatch(addAccount({ ...form, customerId }));
    }
    setForm({
      accountNum: "",
      type: "Savings",
      currentBalance: 0
    });
    setEditingAccountId(null);
  };

  const onEditAccount = (a: Account) => {
    setForm({
      accountNum: a.accountNum,
      type: a.type,
      currentBalance: a.currentBalance
    });
    setEditingAccountId(a.id);
  };

  const onDeleteAccount = async (a: Account) => {
    if (confirm("Delete this account and all transactions?")) {
      await dispatch(deleteAccountCascade({ id: a.id, customerId }));
    }
  };

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h4>Accounts</h4>

      <form
        onSubmit={onSubmit}
        className="toolbar"
        style={{
          display: "flex",
          gap: 8,
          marginBottom: 12,
          flexWrap: "wrap"
        }}
      >
        <input
          placeholder="Account Number"
          value={form.accountNum}
          onChange={(e) => setForm({ ...form, accountNum: e.target.value })}
          required
        />
        <select
          value={form.type}
          onChange={(e) =>
            setForm({ ...form, type: e.target.value as Account["type"] })
          }
        >
          <option value="Savings">Savings</option>
          <option value="Current">Current</option>
        </select>
        <input
          type="number"
          placeholder="Opening Balance"
          value={form.currentBalance}
          onChange={(e) =>
            setForm({ ...form, currentBalance: Number(e.target.value) })
          }
        />

        <button className="primary" type="submit">
          {editingAccountId ? "Update" : "Add"}
        </button>

        {editingAccountId && (
          <button
            type="button"
            onClick={() => {
              setEditingAccountId(null);
              setForm({
                accountNum: "",
                type: "Savings",
                currentBalance: 0
              });
            }}
          >
            Cancel
          </button>
        )}
      </form>

      {/* Accounts table */}
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Account #</th>
            <th>Type</th>
            <th style={{ textAlign: "right" }}>Balance</th>
            <th style={{ width: 260 }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((a) => (
            <tr key={a.id}>
              <td>{a.accountNum}</td>
              <td>{a.type}</td>
              <td style={{ textAlign: "right" }}>
                ₹ {a.currentBalance.toLocaleString()}
              </td>
              <td style={{ display: "flex", gap: 8 }}>
                <button onClick={() => onEditAccount(a)}>Edit</button>
                <button
                  onClick={() => onDeleteAccount(a)}
                  style={{ color: "#d64545", borderColor: "#d64545" }}
                >
                  Delete
                </button>
                <button
                  className="primary"
                  onClick={() => navigate(`/statements/${a.id}`)}
                >
                  Statement
                </button>
              </td>
            </tr>
          ))}

          {accounts.length === 0 && (
            <tr>
              <td colSpan={4} style={{ padding: 16, textAlign: "center" }}>
                No accounts yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}