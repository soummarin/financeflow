"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { Plus, Tag, ArrowUpRight, ArrowDownRight, Trash2, Edit } from "lucide-react";

export default function CategoriesPage() {
    const router = useRouter();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);

    const [name, setName] = useState("");
    const [type, setType] = useState("expense");
    const [errorMsg, setErrorMsg] = useState("");

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        try {
            const token = localStorage.getItem("token");
            if (!token) {
                router.push("/login");
                return;
            }
            const res = await axios.get("http://localhost:8000/api/categories/", {
                headers: { Authorization: `Bearer ${token}` }
            });
            setCategories(res.data);
        } catch (err: any) {
            console.error(err);
            if (err.response?.status === 401) {
                localStorage.removeItem("token");
                router.push("/login");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleAddCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg("");

        try {
            const token = localStorage.getItem("token");
            await axios.post("http://localhost:8000/api/categories/", {
                name,
                type
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setShowForm(false);
            setName("");
            fetchCategories();
        } catch (err: any) {
            console.error(err);
            if (err.response?.status === 401) {
                localStorage.removeItem("token");
                router.push("/login");
            } else {
                setErrorMsg(err.response?.data?.detail || "Failed to create category. Please check your inputs.");
            }
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("Are you sure you want to delete this category?")) return;
        try {
            const token = localStorage.getItem("token");
            await axios.delete(`http://localhost:8000/api/categories/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setCategories(categories.filter((c: any) => c.id !== id));
        } catch (err: any) {
            console.error(err);
            alert(err.response?.data?.detail || "Failed to delete category.");
        }
    };

    if (loading) {
        return (
            <div className="animate-pulse space-y-6">
                <div className="h-10 bg-slate-200 dark:bg-[#1E293B] rounded-lg w-1/4"></div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-24 bg-slate-200 dark:bg-[#1E293B] rounded-2xl w-full"></div>)}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-10">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Categories</h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">Organize and manage your custom spending tags.</p>
                </div>
                <button
                    onClick={() => { setShowForm(!showForm); setErrorMsg(""); }}
                    className="flex items-center px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition shadow-md shadow-indigo-600/20"
                >
                    <Plus size={18} className="mr-2" />
                    {showForm ? "Cancel" : "Add Category"}
                </button>
            </div>

            {/* Error Message */}
            {errorMsg && (
                <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl dark:bg-rose-900/10 dark:border-rose-800 dark:text-rose-400 text-sm font-medium">
                    {errorMsg}
                </div>
            )}

            {showForm && (
                <div className="bg-white dark:bg-[#1E293B] p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 max-w-xl">
                    <h3 className="text-lg font-bold mb-4">Create New Category</h3>
                    <form onSubmit={handleAddCategory} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Category Name</label>
                            <input
                                type="text"
                                value={name} onChange={(e) => setName(e.target.value)} required
                                className="w-full p-2.5 bg-slate-50 dark:bg-[#0F172A]/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white transition-all"
                                placeholder="e.g. Groceries, Gym, Salary"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Transaction Type</label>
                            <select
                                value={type}
                                onChange={(e) => setType(e.target.value)}
                                className="w-full p-2.5 bg-slate-50 dark:bg-[#0F172A]/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:text-white transition-all"
                            >
                                <option value="expense">Expense</option>
                                <option value="income">Income</option>
                            </select>
                        </div>
                        <div className="pt-2">
                            <button type="submit" className="w-full px-4 py-2.5 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 shadow-md shadow-indigo-600/20 transition-all">
                                Save Category
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.map((cat: any) => (
                    <div key={cat.id} className="bg-white dark:bg-[#1E293B] p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex justify-between items-center group hover:shadow-md transition-all">
                        <div className="flex items-center gap-4">
                            <div className={`p-3 rounded-xl flex-shrink-0 ${cat.type === 'income' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                                    : 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400'
                                }`}>
                                {cat.type === 'income' ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-900 dark:text-white">{cat.name}</h3>
                                <p className={`text-xs font-medium uppercase tracking-wider mt-0.5 opacity-80 ${cat.type === 'income' ? 'text-emerald-500' : 'text-rose-500'}`}>
                                    {cat.type}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => handleDelete(cat.id)}
                            className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                        >
                            <Trash2 size={18} />
                        </button>
                    </div>
                ))}

                {categories.length === 0 && (
                    <div className="col-span-full p-8 text-center text-slate-500 dark:text-slate-400 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
                        <Tag className="mx-auto h-8 w-8 text-slate-400 dark:text-slate-600 mb-3" />
                        <p className="font-medium text-slate-700 dark:text-slate-300">No categories found.</p>
                        <p className="text-sm mt-1">Create one to start tracking your finances effectively.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
