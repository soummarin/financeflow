"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import axios from "axios";
import { useRouter } from "next/navigation";
import {
    ArrowUpRight, ArrowDownRight, Wallet,
    PlusCircle, CreditCard, Tag, TrendingDown,
    TrendingUp, Activity, Bell, Target, ArrowRight
} from "lucide-react";
import {
    PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip,
    LineChart, Line, XAxis, YAxis, CartesianGrid, AreaChart, Area
} from "recharts";

export default function DashboardOverview() {
    const router = useRouter();
    const [stats, setStats] = useState({ balance: 0, income: 0, expenses: 0 });
    const [transactions, setTransactions] = useState([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [monthlyBudget, setMonthlyBudget] = useState(2000); // Default budget
    const [isEditingBudget, setIsEditingBudget] = useState(false);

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

                const txs = txsRes.data;
                const cats = catsRes.data;

                setTransactions(txs);
                setCategories(cats);

                let inc = 0, exp = 0;
                txs.forEach((t: any) => {
                    if (t.type === "income") inc += t.amount;
                    else exp += t.amount;
                });

                setStats({ balance: inc - exp, income: inc, expenses: exp });
            } catch (err) {
                console.error("Failed to fetch dashboard data", err);
            } finally {
                setLoading(false);
            }
        };

        const savedBudget = localStorage.getItem("monthlyBudget");
        if (savedBudget) setMonthlyBudget(Number(savedBudget));
        fetchData();
    }, [router]);

    const handleBudgetChange = (e: React.FormEvent) => {
        e.preventDefault();
        localStorage.setItem("monthlyBudget", monthlyBudget.toString());
        setIsEditingBudget(false);
    };

    // Data Processing for Charts
    const { monthlyData, categoryData, topCategories, currentMonthExpenses, budgetUsage } = useMemo(() => {
        if (!transactions.length) return { monthlyData: [], categoryData: [], topCategories: [], currentMonthExpenses: 0, budgetUsage: 0 };

        const catMap = new Map(categories.map(c => [c.id, c.name]));

        // Group by Month
        const monthlyObj: Record<string, { name: string, income: number, expense: number }> = {};

        // Group by Category (Expenses only)
        const catSpendObj: Record<string, number> = {};

        transactions.forEach((t: any) => {
            const date = new Date(t.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            const monthName = date.toLocaleString('default', { month: 'short' });

            if (!monthlyObj[monthKey]) {
                monthlyObj[monthKey] = { name: monthName, income: 0, expense: 0 };
            }

            if (t.type === 'income') {
                monthlyObj[monthKey].income += t.amount;
            } else {
                monthlyObj[monthKey].expense += t.amount;
                const catName = catMap.get(t.category_id) || "Uncategorized";
                catSpendObj[catName] = (catSpendObj[catName] || 0) + t.amount;
            }
        });

        const monthlyData = Object.keys(monthlyObj).sort().slice(-6).map(k => monthlyObj[k]);

        const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
        const categoryData = Object.entries(catSpendObj)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([name, value], idx) => ({ name, value, color: COLORS[idx % COLORS.length] }));

        const topCategories = categoryData.slice(0, 3);

        const currentMonthExpenses = transactions
            .filter((t: any) => {
                const date = new Date(t.date);
                const now = new Date();
                return t.type === 'expense' &&
                    date.getMonth() === now.getMonth() &&
                    date.getFullYear() === now.getFullYear();
            })
            .reduce((sum: number, t: any) => sum + t.amount, 0);

        const budgetUsage = (currentMonthExpenses / monthlyBudget) * 100;

        return { monthlyData, categoryData, topCategories, currentMonthExpenses, budgetUsage };
    }, [transactions, categories, monthlyBudget]);

    const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

    if (loading) {
        return <div className="animate-pulse space-y-6">
            <div className="h-10 bg-slate-200 dark:bg-[#1E293B] rounded-lg w-1/4"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map(i => <div key={i} className="h-32 bg-slate-200 dark:bg-[#1E293B] rounded-2xl w-full"></div>)}
            </div>
            <div className="h-96 bg-slate-200 dark:bg-[#1E293B] rounded-2xl w-full"></div>
        </div>;
    }

    return (
        <div className="space-y-8 pb-10">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Overview</h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">Welcome back! Here's your financial summary.</p>
                </div>

                {/* Quick Actions */}
                <div className="flex items-center gap-3">
                    <Link href="/dashboard/transactions" className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition shadow-sm">
                        <CreditCard size={16} /> Add Transaction
                    </Link>
                    <Link href="/dashboard/categories" className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition shadow-md shadow-indigo-600/20">
                        <PlusCircle size={16} /> New Category
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-[#1E293B] p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/50 group hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Total Balance</p>
                            <h3 className="text-3xl font-bold mt-2 text-slate-900 dark:text-white tracking-tight">{formatCurrency(stats.balance)}</h3>
                        </div>
                        <div className="h-12 w-12 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
                            <Wallet size={24} />
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-[#1E293B] p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/50 group hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Income</p>
                            <h3 className="text-3xl font-bold mt-2 text-emerald-600 dark:text-emerald-400 tracking-tight">{formatCurrency(stats.income)}</h3>
                        </div>
                        <div className="h-12 w-12 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300">
                            <TrendingUp size={24} />
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-[#1E293B] p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/50 group hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Expenses</p>
                            <h3 className="text-3xl font-bold mt-2 text-rose-600 dark:text-rose-400 tracking-tight">{formatCurrency(stats.expenses)}</h3>
                        </div>
                        <div className="h-12 w-12 bg-rose-50 dark:bg-rose-500/10 rounded-xl flex items-center justify-center text-rose-600 dark:text-rose-400 group-hover:bg-rose-600 group-hover:text-white transition-all duration-300">
                            <TrendingDown size={24} />
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-[#1E293B] p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700/50 group hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                    <div className="flex justify-between mb-4">
                        <div>
                            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Monthly Budget</p>
                            <h3 className="text-xl font-bold mt-1 text-slate-900 dark:text-white">
                                {formatCurrency(currentMonthExpenses)} <span className="text-sm font-normal text-slate-400">/ {formatCurrency(monthlyBudget)}</span>
                            </h3>
                        </div>
                        <button onClick={() => setIsEditingBudget(true)} className="text-slate-400 hover:text-indigo-600 transition-colors">
                            <Target size={20} />
                        </button>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                        <div
                            className={`h-full rounded-full transition-all duration-1000 ${budgetUsage > 100 ? 'bg-rose-500' : budgetUsage > 80 ? 'bg-amber-500' : 'bg-indigo-500'}`}
                            style={{ width: `${Math.min(budgetUsage, 100)}%` }}
                        ></div>
                    </div>
                    <p className="text-[10px] mt-2 font-medium uppercase tracking-wider text-slate-400">
                        {budgetUsage > 100 ? "Over budget!" : budgetUsage > 80 ? "Nearing limit" : `${Math.round(100 - budgetUsage)}% remaining`}
                    </p>
                </div>
            </div>

            {isEditingBudget && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <form onSubmit={handleBudgetChange} className="bg-white dark:bg-[#1E293B] p-8 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-sm">
                        <h3 className="text-2xl font-bold mb-6 text-slate-900 dark:text-white">Set Monthly Budget</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">Budget Amount ($)</label>
                                <input
                                    type="number"
                                    value={monthlyBudget}
                                    onChange={(e) => setMonthlyBudget(Number(e.target.value))}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                                />
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setIsEditingBudget(false)} className="flex-1 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold hover:bg-slate-50 transition">Cancel</button>
                                <button type="submit" className="flex-1 px-4 py-3 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition">Save Budget</button>
                            </div>
                        </div>
                    </form>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* 6-Month Trend Line Chart */}
                <div className="lg:col-span-2 bg-white dark:bg-[#1E293B] p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-lg font-bold">Cash Flow Trends</h3>
                        <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-emerald-500"></div> Income</div>
                            <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-rose-500"></div> Expenses</div>
                        </div>
                    </div>
                    <div className="flex-1 min-h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorInc" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.1} />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} tickFormatter={(val) => `$${val / 1000}k`} />
                                <RechartsTooltip
                                    contentStyle={{ backgroundColor: 'rgba(17, 24, 39, 0.9)', borderRadius: '8px', border: 'none', color: '#fff' }}
                                    itemStyle={{ color: '#fff' }}
                                />
                                <Area type="monotone" dataKey="income" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorInc)" />
                                <Area type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={3} fillOpacity={1} fill="url(#colorExp)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Category Breakdown & Top Spend */}
                <div className="bg-white dark:bg-[#1E293B] p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col">
                    <h3 className="text-lg font-bold mb-4">Top Spending Categories</h3>

                    <div className="h-48 mb-6">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={categoryData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={2} dataKey="value">
                                    {categoryData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <RechartsTooltip
                                    contentStyle={{ backgroundColor: '#1f2937', borderRadius: '8px', border: 'none', color: '#fff' }}
                                    itemStyle={{ color: '#fff' }}
                                    formatter={(value: any) => formatCurrency(value)}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="space-y-4 flex-1">
                        {topCategories.map((cat, i) => (
                            <div key={i} className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }}></div>
                                    <span className="text-sm font-medium">{cat.name}</span>
                                </div>
                                <span className="text-sm font-bold text-slate-900 dark:text-white">{formatCurrency(cat.value)}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Recent Transactions List */}
            <div className="bg-white dark:bg-[#1E293B] rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
                <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/50 dark:bg-[#1E293B]/50">
                    <div className="flex items-center gap-2">
                        <Activity className="h-5 w-5 text-indigo-500" />
                        <h3 className="text-lg font-bold">Recent Activity</h3>
                    </div>
                    <Link href="/dashboard/transactions" className="text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300">
                        View all transactions →
                    </Link>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-700">
                    {transactions.slice(0, 7).map((tx: any) => (
                        <div key={tx.id} className="p-4 sm:p-6 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors flex items-center justify-between group">
                            <div className="flex items-center gap-4">
                                <div className={`flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center ${tx.type === 'income' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                                    : 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400'
                                    }`}>
                                    {tx.type === 'income' ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}
                                </div>
                                <div>
                                    <p className="font-semibold text-sm sm:text-base text-slate-900 dark:text-white">{tx.notes}</p>
                                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                                        <Tag size={12} />
                                        {categories.find(c => c.id === tx.category_id)?.name || "Uncategorized"}
                                        <span className="px-1.5">•</span>
                                        {new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                    </p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className={`font-bold text-sm sm:text-base ${tx.type === 'income' ? 'text-emerald-500 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>
                                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                                </p>
                            </div>
                        </div>
                    ))}
                    {transactions.length === 0 && (
                        <div className="p-8 text-center text-slate-500 dark:text-slate-400">
                            No recent activity found. Add a transaction to get started.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
