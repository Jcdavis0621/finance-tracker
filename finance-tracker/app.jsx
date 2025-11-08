import React, { useState, useEffect, useMemo } from 'react';
import { Wallet, TrendingUp, TrendingDown, Plus, Upload, Download, Trash2, AlertCircle, CheckCircle, DollarSign, Calendar, CreditCard } from 'lucide-react';

const DEFAULT_ACCOUNTS = ["Rent & Utilities", "Car", "Gas", "Savings"];

function uid() { return Math.random().toString(36).slice(2, 9); }
function formatCurrency(n) { return (typeof n === 'number' ? n : Number(n)).toLocaleString(undefined, { style: 'currency', currency: 'USD' }); }

function computeRunning(trans) {
  const byAccount = {};
  DEFAULT_ACCOUNTS.forEach(a => byAccount[a] = []);
  const tx = trans.slice().sort((a, b) => new Date(a.date) - new Date(b.date));
  tx.forEach(t => {
    if (!byAccount[t.account]) byAccount[t.account] = [];
    let prev = byAccount[t.account].length ? byAccount[t.account][byAccount[t.account].length - 1].balance : 0;
    if (String(t.type).toUpperCase() === 'START') prev = Number(t.amount);
    else prev = prev + Number(t.amount);
    byAccount[t.account].push({ ...t, balance: prev });
  });
  return byAccount;
}

function App() {
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState({ 
    account: DEFAULT_ACCOUNTS[0], 
    date: new Date().toISOString().slice(0, 10), 
    type: 'START', 
    amount: '0' 
  });
  const [selectedAccount, setSelectedAccount] = useState('all');

  useEffect(() => {
    try {
      const stored = localStorage.getItem('finance_transactions');
      if (stored) setTransactions(JSON.parse(stored));
    } catch (e) {}
  }, []);

  useEffect(() => {
    localStorage.setItem('finance_transactions', JSON.stringify(transactions));
  }, [transactions]);

  const byAccount = useMemo(() => computeRunning(transactions), [transactions]);
  const summary = DEFAULT_ACCOUNTS.map(a => {
    const arr = byAccount[a] || [];
    return { account: a, balance: arr.length ? arr[arr.length - 1].balance : 0 };
  });
  const total = summary.reduce((s, x) => s + x.balance, 0);

  function addTx() {
    if (!form.date || form.amount === '') return alert('Enter date and amount');
    const tx = { ...form, id: uid(), amount: Number(form.amount) };
    const merged = transactions.concat([tx]).sort((a, b) => new Date(a.date) - new Date(b.date));
    setTransactions(merged);
    setForm({ ...form, amount: '0', type: 'DEPOSIT' });
  }

  function importCSV(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target.result;
      const rows = text.split(/\r?\n/).filter(r => r.trim());
      const header = rows.shift().split(',');
      const data = rows.map(r => {
        const cols = r.split(',');
        const obj = {};
        header.forEach((h, i) => obj[h.trim().toLowerCase()] = cols[i] ? cols[i].trim() : '');
        return {
          id: uid(),
          account: obj.account || DEFAULT_ACCOUNTS[0],
          date: obj.date || new Date().toISOString().slice(0, 10),
          type: (obj.type || 'DEPOSIT').toUpperCase(),
          amount: Number(obj.amount) || 0
        };
      });
      const merged = transactions.concat(data).sort((a, b) => new Date(a.date) - new Date(b.date));
      setTransactions(merged);
    };
    reader.readAsText(file);
  }

  function exportCSV() {
    const header = ['account', 'date', 'type', 'amount'];
    const rows = transactions.map(t => [t.account, t.date, t.type, t.amount].join(','));
    const csv = header.join(',') + '\n' + rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'transactions.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  function clearAll() {
    if (confirm('Clear all transactions?')) setTransactions([]);
  }

  function getInsights() {
    const low = summary.filter(s => s.balance < 100);
    const msgs = [];
    if (low.length) msgs.push({ type: 'warning', text: `Low balances detected in: ${low.map(x => x.account).join(', ')}` });
    if (total < 0) msgs.push({ type: 'error', text: 'Combined balance is negative' });
    if (!msgs.length) msgs.push({ type: 'success', text: 'All accounts look healthy!' });
    return msgs;
  }

  const filteredTransactions = selectedAccount === 'all' 
    ? transactions 
    : byAccount[selectedAccount] || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-400 rounded-xl flex items-center justify-center">
              <Wallet className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-white">Finance Tracker</h1>
          </div>
          <p className="text-purple-200">Track your accounts, analyze spending, stay on budget</p>
        </div>

        {/* Total Balance Card */}
        <div className="mb-6 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium mb-1">Total Balance</p>
              <p className="text-5xl font-bold text-white">{formatCurrency(total)}</p>
            </div>
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
              <DollarSign className="w-8 h-8 text-white" />
            </div>
          </div>
        </div>

        {/* Account Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {summary.map(s => (
            <div 
              key={s.account}
              onClick={() => setSelectedAccount(s.account)}
              className={`bg-white/10 backdrop-blur-lg rounded-xl p-5 cursor-pointer transition-all hover:bg-white/15 hover:scale-105 ${
                selectedAccount === s.account ? 'ring-2 ring-purple-400' : ''
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <CreditCard className="w-5 h-5 text-purple-300" />
                {s.balance >= 0 ? (
                  <TrendingUp className="w-5 h-5 text-green-400" />
                ) : (
                  <TrendingDown className="w-5 h-5 text-red-400" />
                )}
              </div>
              <p className="text-purple-200 text-xs mb-1">{s.account}</p>
              <p className={`text-2xl font-bold ${s.balance >= 0 ? 'text-white' : 'text-red-300'}`}>
                {formatCurrency(s.balance)}
              </p>
            </div>
          ))}
        </div>

        {/* Insights */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {getInsights().map((insight, i) => (
            <div 
              key={i}
              className={`rounded-xl p-4 flex items-start gap-3 ${
                insight.type === 'success' ? 'bg-green-500/20 border border-green-500/30' :
                insight.type === 'warning' ? 'bg-yellow-500/20 border border-yellow-500/30' :
                'bg-red-500/20 border border-red-500/30'
              }`}
            >
              {insight.type === 'success' ? (
                <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
              )}
              <p className="text-sm text-white">{insight.text}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Add Transaction Form */}
          <div className="lg:col-span-2 bg-white/10 backdrop-blur-lg rounded-xl p-6">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Add Transaction
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-purple-200 text-sm mb-2">Account</label>
                <select 
                  value={form.account}
                  onChange={(e) => setForm({ ...form, account: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                >
                  {DEFAULT_ACCOUNTS.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-purple-200 text-sm mb-2">Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>
              <div>
                <label className="block text-purple-200 text-sm mb-2">Type</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                >
                  {['START', 'DEPOSIT', 'BILL', 'PURCHASE', 'TRANSFER OUT', 'CORRECTION'].map(t => 
                    <option key={t} value={t}>{t}</option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-purple-200 text-sm mb-2">Amount</label>
                <input
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>
            </div>
            <button
              onClick={addTx}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold py-3 rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Add Transaction
            </button>
          </div>

          {/* Actions */}
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6">
            <h2 className="text-xl font-bold text-white mb-4">Actions</h2>
            <div className="space-y-3">
              <label className="block">
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => importCSV(e.target.files[0])}
                  className="hidden"
                  id="csv-upload"
                />
                <div 
                  onClick={() => document.getElementById('csv-upload').click()}
                  className="w-full bg-blue-500/20 border border-blue-400/30 text-blue-200 font-semibold py-3 rounded-lg hover:bg-blue-500/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-5 h-5" />
                  Import CSV
                </div>
              </label>
              <button
                onClick={exportCSV}
                className="w-full bg-green-500/20 border border-green-400/30 text-green-200 font-semibold py-3 rounded-lg hover:bg-green-500/30 transition-all flex items-center justify-center gap-2"
              >
                <Download className="w-5 h-5" />
                Export CSV
              </button>
              <button
                onClick={clearAll}
                className="w-full bg-red-500/20 border border-red-400/30 text-red-200 font-semibold py-3 rounded-lg hover:bg-red-500/30 transition-all flex items-center justify-center gap-2"
              >
                <Trash2 className="w-5 h-5" />
                Clear All
              </button>
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Transactions</h2>
            <select
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-400"
            >
              <option value="all">All Accounts</option>
              {DEFAULT_ACCOUNTS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left text-purple-200 font-medium py-3 px-4">Date</th>
                  <th className="text-left text-purple-200 font-medium py-3 px-4">Account</th>
                  <th className="text-left text-purple-200 font-medium py-3 px-4">Type</th>
                  <th className="text-right text-purple-200 font-medium py-3 px-4">Amount</th>
                  <th className="text-right text-purple-200 font-medium py-3 px-4">Balance</th>
                </tr>
              </thead>
              <tbody>
                {(selectedAccount === 'all' 
                  ? transactions.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 20)
                  : filteredTransactions.slice().reverse().slice(0, 20)
                ).map(tx => (
                  <tr key={tx.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4 text-white">{tx.date}</td>
                    <td className="py-3 px-4 text-purple-200">{tx.account}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        tx.type === 'DEPOSIT' || tx.type === 'START' ? 'bg-green-500/20 text-green-300' :
                        'bg-red-500/20 text-red-300'
                      }`}>
                        {tx.type}
                      </span>
                    </td>
                    <td className={`py-3 px-4 text-right font-medium ${
                      Number(tx.amount) >= 0 ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="py-3 px-4 text-right text-white font-medium">
                      {tx.balance !== undefined ? formatCurrency(tx.balance) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

const Wallet = (props) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/></svg>;
const TrendingUp = (props) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>;
const TrendingDown = (props) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>;
const Plus = (props) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const Upload = (props) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const Download = (props) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const Trash2 = (props) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const AlertCircle = (props) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;
const CheckCircle = (props) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>;
const DollarSign = (props) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>;
const CreditCard = (props) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>;

ReactDOM.createRoot(document.getElementById('root')).render(<App />);