"use client";

import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import {
    PlusCircle, Search, Download, Filter, ArrowUpRight, ArrowDownRight,
    Trash2, Edit, AlertTriangle, Target
} from "lucide-react";

export default function TransactionsPage() {
    const router = useRouter();
    const [transactions, setTransactions] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Filters & Search
    const [searchTerm, setSearchTerm] = useState("");
    const [filterType, setFilterType] = useState("all");
    const [filterCategory, setFilterCategory] = useState("all");

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState({ amount: "", type: "expense", category_id: "", notes: "", date: new Date().toISOString().split('T')[0] });
    const [monthlyBudget, setMonthlyBudget] = useState(2000);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const token = localStorage.getItem("token");
                if (!token) {
                    router.push("/login");
                    return;
                }
                const config = { headers: { Authorization: `Bearer ${token}` } };

                const [txsRes, catsRes] = await Promise.all([
                    axios.get("http://localhost:8000/api/transactions/", config),
                    axios.get("http://localhost:8000/api/categories/", config)
                ]);

                setTransactions(txsRes.data);
                setCategories(catsRes.data);

                if (catsRes.data.length > 0) {
                    setFormData(prev => ({ ...prev, category_id: catsRes.data[0].id.toString() }));
                }
                const savedBudget = localStorage.getItem("monthlyBudget");
                if (savedBudget) setMonthlyBudget(Number(savedBudget));
            } catch (err) {
                console.error("Failed to fetch data", err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem("token");
            const config = { headers: { Authorization: `Bearer ${token}` } };
            const payload = { ...formData, amount: parseFloat(formData.amount), category_id: parseInt(formData.category_id) };

            await axios.post("http://localhost:8000/api/transactions/", payload, config);

            // Refetch
            const res = await axios.get("http://localhost:8000/api/transactions/", config);
            setTransactions(res.data);
            setIsModalOpen(false);
            setFormData({ amount: "", type: "expense", category_id: categories.length > 0 ? categories[0].id.toString() : "", notes: "", date: new Date().toISOString().split('T')[0] });
        } catch (err) {
            console.error("Failed to add transaction", err);
            alert("Failed to add transaction. Check your inputs.");
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("Are you sure you want to delete this transaction?")) return;
        try {
            const token = localStorage.getItem("token");
            const config = { headers: { Authorization: `Bearer ${token}` } };
            await axios.delete(`http://localhost:8000/api/transactions/${id}`, config);
            setTransactions(transactions.filter((t: any) => t.id !== id));
        } catch (err) {
            console.error("Failed to delete transaction", err);
        }
    };

    const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

    // Derived state for filtering
    const filteredTransactions = useMemo(() => {
        return transactions.filter((t: any) => {
            const matchesSearch = t.notes?.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesType = filterType === "all" || t.type === filterType;
            const matchesCategory = filterCategory === "all" || t.category_id.toString() === filterCategory;
            return matchesSearch && matchesType && matchesCategory;
        }).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [transactions, searchTerm, filterType, filterCategory]);

    const currentMonthExpenses = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        return transactions
            .filter((t: any) => t.type === 'expense' &&
                new Date(t.date).getMonth() === currentMonth &&
                new Date(t.date).getFullYear() === currentYear)
            .reduce((sum, t: any) => sum + t.amount, 0);
    }, [transactions]);
    const budgetUsage = (currentMonthExpenses / monthlyBudget) * 100;
    const isOverBudget = currentMonthExpenses > monthlyBudget;

    const exportToCSV = () => {
        const headers = ["Date", "Type", "Category", "Amount", "Notes"];
        const rows = filteredTransactions.map((t: any) => {
            const catName = categories.find((c: any) => c.id === t.category_id)?.name || "Unknown";
            return [
                new Date(t.date).toLocaleDateString(),
                t.type,
                catName,
                t.amount,
                `"${t.notes || ''}"`
            ].join(",");
        });

        const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "transactions_export.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (loading) {
        return <div className="animate-pulse space-y-6">
            <div className="h-10 bg-slate-200 dark:bg-[#1E293B] rounded-lg w-1/4"></div>
            <div className="h-20 bg-slate-200 dark:bg-[#1E293B] rounded-xl w-full"></div>
            <div className="h-[600px] bg-slate-200 dark:bg-[#1E293B] rounded-2xl w-full"></div>
        </div>;
    }

    return (
        <div className="space-y-6 pb-10">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Transactions</h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">Manage, search, and export your financial history.</p>
                </div>

                <div className="flex gap-3 w-full md:w-auto">
                    <button
                        onClick={exportToCSV}
                        className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-2.5 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition shadow-sm text-slate-700 dark:text-slate-300"
                    >
                        <Download size={18} /> <span className="hidden sm:inline">Export CSV</span>
                    </button>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex-1 md:flex-none flex justify-center items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition shadow-md shadow-indigo-600/20"
                    >
                        <PlusCircle size={18} /> <span>New Transaction</span>
                    </button>
                </div>
            </div>

            {/* Budget Alert Widget */}
            <div className={`p-6 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300 ${isOverBudget
                ? "bg-rose-50/50 border-rose-200 dark:bg-rose-900/10 dark:border-rose-800/50"
                : "bg-indigo-50/50 border-indigo-200 dark:bg-indigo-900/10 dark:border-indigo-800/50"
                }`}>
                <div className="flex items-center gap-4">
                    <div className={`h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0 ${isOverBudget ? "bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400" : "bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400"}`}>
                        {isOverBudget ? <AlertTriangle size={24} /> : <Target size={24} />}
                    </div>
                    <div>
                        <h4 className="font-bold text-slate-900 dark:text-white">Monthly Budget Tracking</h4>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Spent <strong>{formatCurrency(currentMonthExpenses)}</strong> of <strong>{formatCurrency(monthlyBudget)}</strong>
                        </p>
                    </div>
                </div>

                <div className="flex flex-col gap-2 w-full md:w-64">
                    <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                        <div
                            className={`h-full rounded-full transition-all duration-1000 ${isOverBudget ? 'bg-rose-500' : budgetUsage > 80 ? 'bg-amber-500' : 'bg-indigo-500'}`}
                            style={{ width: `${Math.min(budgetUsage, 100)}%` }}
                        ></div>
                    </div>
                    <div className="flex justify-between items-center px-0.5">
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${isOverBudget ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'}`}>
                            {isOverBudget ? "Over budget!" : `${Math.round(budgetUsage)}% used`}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {formatCurrency(Math.max(0, monthlyBudget - currentMonthExpenses))} left
                        </span>
                    </div>
                </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="bg-white dark:bg-[#1E293B] p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search transactions by notes..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#0F172A]/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white transition-all"
                    />
                </div>
                <div className="flex gap-4">
                    <select
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value)}
                        className="px-4 py-2.5 bg-slate-50 dark:bg-[#0F172A]/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white"
                    >
                        <option value="all">All Types</option>
                        <option value="income">Income</option>
                        <option value="expense">Expenses</option>
                    </select>
                    <select
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className="px-4 py-2.5 bg-slate-50 dark:bg-[#0F172A]/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white"
                    >
                        <option value="all">All Categories</option>
                        {categories.map((c: any) => (
                            <option key={c.id} value={c.id.toString()}>{c.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Data Table */}
            <div className="bg-white dark:bg-[#1E293B] rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/50 dark:bg-[#1E293B]/50 border-b border-slate-100 dark:border-slate-700 text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                <th className="p-4 pl-6">Details</th>
                                <th className="p-4 hidden md:table-cell">Category</th>
                                <th className="p-4 hidden sm:table-cell">Date</th>
                                <th className="p-4 text-right">Amount</th>
                                <th className="p-4 text-right pr-6">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {filteredTransactions.map((tx: any) => (
                                <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors group">
                                    <td className="p-4 pl-6">
                                        <div className="flex items-center gap-3">
                                            <div className={`p-2 rounded-xl flex-shrink-0 ${tx.type === 'income' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                : 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400'
                                                }`}>
                                                {tx.type === 'income' ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                                            </div>
                                            <div>
                                                <p className="font-semibold text-slate-900 dark:text-white leading-tight">{tx.notes || "No description"}</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 md:hidden">
                                                    {categories.find((c: any) => c.id === tx.category_id)?.name} • {new Date(tx.date).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4 hidden md:table-cell">
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300">
                                            {categories.find((c: any) => c.id === tx.category_id)?.name || "Unknown"}
                                        </span>
                                    </td>
                                    <td className="p-4 hidden sm:table-cell text-sm text-slate-500 dark:text-slate-400">
                                        {new Date(tx.date).toLocaleDateString()}
                                    </td>
                                    <td className="p-4 text-right whitespace-nowrap">
                                        <span className={`font-bold ${tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>
                                            {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                                        </span>
                                    </td>
                                    <td className="p-4 text-right pr-6">
                                        <button
                                            onClick={() => handleDelete(tx.id)}
                                            className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100 inline-block focus:outline-none"
                                            aria-label="Delete transaction"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {filteredTransactions.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="p-8 text-center text-slate-500 dark:text-slate-400">
                                        <div className="flex flex-col items-center justify-center">
                                            <Search className="h-8 w-8 text-slate-300 dark:text-slate-600 mb-3" />
                                            <p>No transactions found matching your criteria.</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal for Adding Transaction */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-white dark:bg-[#1E293B] rounded-2xl shadow-xl w-full max-w-md overflow-hidden transform transition-all">
                        <div className="p-6 border-b border-slate-100 dark:border-slate-700">
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Add Transaction</h2>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Type</label>
                                <select
                                    className="w-full p-2.5 bg-slate-50 dark:bg-[#0F172A]/50 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white"
                                    value={formData.type}
                                    onChange={e => setFormData({ ...formData, type: e.target.value })}
                                >
                                    <option value="expense">Expense</option>
                                    <option value="income">Income</option>
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Amount</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <span className="text-slate-500 sm:text-sm">$</span>
                                    </div>
                                    <input
                                        type="number" step="0.01" required
                                        className="w-full pl-7 p-2.5 bg-slate-50 dark:bg-[#0F172A]/50 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white"
                                        value={formData.amount}
                                        onChange={e => setFormData({ ...formData, amount: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Category</label>
                                <select
                                    required
                                    className="w-full p-2.5 bg-slate-50 dark:bg-[#0F172A]/50 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white"
                                    value={formData.category_id}
                                    onChange={e => setFormData({ ...formData, category_id: e.target.value })}
                                >
                                    {categories.filter((c: any) => c.type === formData.type).map((c: any) => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                    {categories.filter((c: any) => c.type === formData.type).length === 0 && (
                                        <option value="" disabled>No categories available. Please create one.</option>
                                    )}
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Date</label>
                                <input
                                    type="date" required
                                    className="w-full p-2.5 bg-slate-50 dark:bg-[#0F172A]/50 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white"
                                    value={formData.date}
                                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Notes</label>
                                <input
                                    type="text"
                                    className="w-full p-2.5 bg-slate-50 dark:bg-[#0F172A]/50 border border-slate-300 dark:border-slate-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white"
                                    placeholder="e.g. Groceries at Trader Joe's"
                                    value={formData.notes}
                                    onChange={e => setFormData({ ...formData, notes: e.target.value })}
                                />
                            </div>
                            <div className="pt-4 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 dark:text-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-xl font-medium transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl font-medium shadow-md shadow-indigo-600/20 transition-all"
                                >
                                    Add Transaction
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
