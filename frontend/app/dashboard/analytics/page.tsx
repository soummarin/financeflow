"use client";

import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
    PieChart, Pie, Cell, ScatterChart, Scatter, ZAxis, Legend
} from "recharts";
import { Brain, Lightbulb, TrendingUp, Sparkles, Target, AlertCircle } from "lucide-react";

export default function AnalyticsPage() {
    const router = useRouter();
    const [transactions, setTransactions] = useState([]);
    const [categories, setCategories] = useState([]);
    const [mlData, setMlData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const token = localStorage.getItem("token");
                if (!token) {
                    router.push("/login");
                    return;
                }
                const config = { headers: { Authorization: `Bearer ${token}` } };

                const [txsRes, catsRes, mlRes] = await Promise.all([
                    axios.get("http://localhost:8000/api/transactions/", config),
                    axios.get("http://localhost:8000/api/categories/", config),
                    axios.get("http://localhost:8000/api/analytics/clusters", config)
                ]);

                setTransactions(txsRes.data);
                setCategories(catsRes.data);
                setMlData(mlRes.data);

            } catch (err) {
                console.error("Failed to fetch analytics data", err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [router]);

    const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

    const {
        categoryData,
        avgPerDay,
        largestTx,
        totalExpenses,
        totalIncome,
        topCategoryName,
        insightText
    } = useMemo(() => {
        if (!transactions.length) return {};

        const expenses = transactions.filter((t: any) => t.type === 'expense');
        const incomes = transactions.filter((t: any) => t.type === 'income');

        const totalExp = expenses.reduce((sum: number, t: any) => sum + t.amount, 0);
        const totalInc = incomes.reduce((sum: number, t: any) => sum + t.amount, 0);

        const catSpend: Record<string, number> = {};
        const catMap = new Map(categories.map((c: any) => [c.id, c.name]));

        expenses.forEach((t: any) => {
            const catName = catMap.get(t.category_id) || "Uncategorized";
            catSpend[catName] = (catSpend[catName] || 0) + t.amount;
        });

        const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
        const categoryData = Object.entries(catSpend)
            .sort((a, b) => b[1] - a[1])
            .map(([name, value], idx) => ({ name, value, color: COLORS[idx % COLORS.length] }));

        // Find date range
        const dates = transactions.map((t: any) => new Date(t.date).getTime());
        const minDate = Math.min(...dates);
        const maxDate = Math.max(...dates);
        const days = Math.max(1, Math.ceil((maxDate - minDate) / (1000 * 60 * 60 * 24)));
        const avgPerDay = totalExp / days;

        const largestTx = [...expenses].sort((a: any, b: any) => b.amount - a.amount).slice(0, 3).map((t: any) => ({
            ...t, categoryName: catMap.get(t.category_id) || "Uncategorized"
        }));

        // Month over Month
        const currentMonth = new Date().getMonth();
        const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;

        let currTotal = 0, lastTotal = 0;
        expenses.forEach((t: any) => {
            const m = new Date(t.date).getMonth();
            if (m === currentMonth) currTotal += t.amount;
            if (m === lastMonth) lastTotal += t.amount;
        });

        let insightText = "";
        const percentDiff = lastTotal ? ((currTotal - lastTotal) / lastTotal) * 100 : 0;
        const topCategoryName = categoryData.length > 0 ? categoryData[0].name : "None";

        if (percentDiff > 0) {
            insightText = `Your expenses increased by ${percentDiff.toFixed(1)}% compared to last month. Consider reviewing your top spending category (${topCategoryName}).`;
        } else if (percentDiff < 0) {
            insightText = `Great job! Your expenses decreased by ${Math.abs(percentDiff).toFixed(1)}% compared to last month.`;
        } else {
            insightText = `Your expenses are exactly the same as last month. Consistent spending patterns detected.`;
        }

        return {
            categoryData,
            avgPerDay,
            largestTx,
            totalExpenses: totalExp,
            totalIncome: totalInc,
            topCategoryName,
            insightText
        };
    }, [transactions, categories]);

    const categorizedClusters = useMemo(() => {
        if (!mlData || !mlData.clusters) return [];

        const sorted = [...(mlData.clusters || [])].sort((a: any, b: any) => a.avg_amount - b.avg_amount);

        const clusterStyles = [
            {
                label: "Small Frequent Purchases",
                color: "border-emerald-200 bg-emerald-50 dark:bg-emerald-900/10 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400",
                dotColor: "#10b981",
                description: "Everyday items, coffee, small transport fares."
            },
            {
                label: "Regular Essential Spending",
                color: "border-indigo-200 bg-indigo-50 dark:bg-indigo-900/10 dark:border-indigo-800 text-indigo-700 dark:text-indigo-400",
                dotColor: "#6366f1",
                description: "Groceries, moderate shopping, and utilities."
            },
            {
                label: "Large Lifestyle / Fixed Expenses",
                color: "border-rose-200 bg-rose-50 dark:bg-rose-900/10 dark:border-rose-800 text-rose-700 dark:text-rose-400",
                dotColor: "#f43f5e",
                description: "Rent, major purchases, or large bills."
            }
        ];

        return sorted.map((c: any, index: number) => {
            const style = clusterStyles[index % clusterStyles.length];
            return { ...c, ...style };
        });
    }, [mlData]);

    const scatterData = useMemo(() => {
        if (!transactions.length) return [];
        const expenses = transactions.filter((t: any) => t.type === 'expense' && t.cluster !== null);

        // Group by cluster for separate Scatter series
        const clusters: Record<number, any[]> = {};
        expenses.forEach((t: any) => {
            if (!clusters[t.cluster]) clusters[t.cluster] = [];
            clusters[t.cluster].push({
                x: t.amount,
                y: t.category_id,
                name: t.notes
            });
        });
        return clusters;
    }, [transactions]);

    if (loading) {
        return <div className="animate-pulse space-y-6">
            <div className="h-10 bg-slate-200 dark:bg-[#1E293B] rounded-lg w-1/4"></div>
            <div className="h-40 bg-slate-200 dark:bg-[#1E293B] rounded-2xl w-full"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="h-96 bg-slate-200 dark:bg-[#1E293B] rounded-2xl w-full"></div>
                <div className="h-96 bg-slate-200 dark:bg-[#1E293B] rounded-2xl w-full"></div>
            </div>
        </div>;
    }

    return (
        <div className="space-y-8 pb-10">
            <div>
                <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Advanced Analytics</h1>
                <p className="text-slate-500 dark:text-slate-400 mt-1">Deep insights and machine learning analysis of your spending behavior.</p>
            </div>

            {/* Smart Insights Banner */}
            <div className="bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600 rounded-2xl p-6 text-white shadow-lg shadow-indigo-500/20">
                <div className="flex items-start gap-4">
                    <div className="p-3 bg-white/20 rounded-xl">
                        <Sparkles className="h-6 w-6 text-indigo-50" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-white mb-2">AI Spending Insights</h3>
                        <ul className="space-y-2">
                            <li className="flex items-start gap-2">
                                <Lightbulb className="h-5 w-5 text-yellow-300 flex-shrink-0" />
                                <span className="text-indigo-50 leading-tight">Your highest spending category overall is <strong>{topCategoryName}</strong>.</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <TrendingUp className="h-5 w-5 text-emerald-300 flex-shrink-0" />
                                <span className="text-indigo-50 leading-tight">{insightText}</span>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* ML Clusters Section */}
            <div className="bg-white dark:bg-[#1E293B] p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
                <div className="flex items-center gap-2 mb-6">
                    <Brain className="h-6 w-6 text-indigo-500" />
                    <h3 className="text-xl font-bold">K-Means Spending Clusters</h3>
                </div>

                {categorizedClusters.length === 0 ? (
                    <div className="text-center p-8 bg-slate-50 dark:bg-[#1E293B]/50 rounded-xl text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-700">
                        Not enough data to run machine learning clusters. Add more expenses!
                    </div>
                ) : (
                    <div className="space-y-10">
                        {/* Summary Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {categorizedClusters.map((cluster: any, idx: number) => (
                                <div key={idx} className={`p-5 rounded-2xl border transition-all hover:shadow-lg ${cluster.color} flex flex-col justify-between`}>
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-xs font-bold uppercase tracking-wider opacity-80">Cluster {cluster.cluster + 1}</span>
                                            <Target size={16} className="opacity-70" />
                                        </div>
                                        <h4 className="text-lg font-bold mb-1">{cluster.label}</h4>
                                        <p className="text-sm opacity-80 mb-4">{cluster.description}</p>
                                    </div>

                                    <div className="space-y-3">
                                        <div className="flex justify-between items-end border-b border-black/5 dark:border-white/10 pb-2">
                                            <span className="text-sm font-medium opacity-80">Avg. Transaction</span>
                                            <span className="text-xl font-bold">{formatCurrency(cluster.avg_amount)}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-sm">
                                            <span className="font-medium opacity-80">Frequency</span>
                                            <span className="font-bold">{cluster.count} items</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Cluster Scatter Plot */}
                        <div className="h-[350px] w-full bg-slate-50 dark:bg-[#0F172A]/30 rounded-2xl p-6 border border-slate-100 dark:border-slate-800">
                            <h4 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-6">Cluster Distribution (Amount vs. Distribution)</h4>
                            <ResponsiveContainer width="100%" height="90%">
                                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.1} />
                                    <XAxis
                                        type="number"
                                        dataKey="x"
                                        name="Amount"
                                        unit="$"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#64748b', fontSize: 12 }}
                                    />
                                    <YAxis
                                        type="number"
                                        dataKey="y"
                                        hide
                                    />
                                    <ZAxis type="number" range={[100, 400]} />
                                    <RechartsTooltip
                                        cursor={{ strokeDasharray: '3 3' }}
                                        contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', color: '#fff' }}
                                        itemStyle={{ color: '#fff' }}
                                        formatter={(val: any, name: any) => name === 'Amount' ? formatCurrency(val) : val}
                                    />
                                    <Legend iconType="circle" />
                                    {categorizedClusters.map((cluster: any, idx: number) => (
                                        <Scatter
                                            key={idx}
                                            name={cluster.label}
                                            data={scatterData[cluster.cluster] || []}
                                            fill={cluster.dotColor}
                                            fillOpacity={0.7}
                                        />
                                    ))}
                                </ScatterChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}
            </div>

            {/* Core Analytics Grids */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Category Breakdown */}
                <div className="bg-white dark:bg-[#1E293B] p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 min-h-[400px] flex flex-col">
                    <h3 className="text-lg font-bold mb-4">Expense Breakdown by Category</h3>
                    <div className="flex-1">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={categoryData}
                                    cx="50%" cy="50%"
                                    innerRadius={70}
                                    outerRadius={100}
                                    paddingAngle={2}
                                    dataKey="value"
                                    label={({ name, percent }: any) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                                    labelLine={false}
                                >
                                    {categoryData?.map((entry: any, index: number) => (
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
                </div>

                {/* General Stats & Largest Transactions */}
                <div className="space-y-6 flex flex-col">
                    <div className="grid grid-cols-2 gap-6">
                        <div className="bg-white dark:bg-[#1E293B] p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Avg. Daily Spending</p>
                            <h3 className="text-3xl font-bold mt-2 text-slate-900 dark:text-white">{formatCurrency(avgPerDay || 0)}</h3>
                            <p className="text-xs text-slate-500 mt-2">Historical average</p>
                        </div>
                        <div className="bg-white dark:bg-[#1E293B] p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Expenses</p>
                            <h3 className="text-3xl font-bold mt-2 text-rose-600 dark:text-rose-400">{formatCurrency(totalExpenses || 0)}</h3>
                            <p className="text-xs text-slate-500 mt-2">All time tracked</p>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-[#1E293B] p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex-1">
                        <div className="flex items-center gap-2 mb-6">
                            <AlertCircle className="h-5 w-5 text-amber-500" />
                            <h3 className="text-lg font-bold">Largest Transactions</h3>
                        </div>
                        <div className="space-y-4">
                            {largestTx?.map((tx: any, i: number) => (
                                <div key={i} className="flex justify-between items-center p-3 sm:p-4 bg-slate-50 dark:bg-[#1E293B]/50 rounded-xl border border-slate-100 dark:border-slate-700">
                                    <div>
                                        <p className="font-semibold text-slate-900 dark:text-white">{tx.notes || "Unknown"}</p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">{tx.categoryName} • {new Date(tx.date).toLocaleDateString()}</p>
                                    </div>
                                    <span className="font-bold text-rose-600 dark:text-rose-400">-{formatCurrency(tx.amount)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
