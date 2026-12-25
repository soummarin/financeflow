"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, Receipt, Tag, BarChart3, LogOut, Menu, X, Settings, Moon, Sun } from "lucide-react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token) {
            router.push("/login");
        }

        // Check initial dark mode preference
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            setIsDarkMode(true);
            document.documentElement.classList.add('dark');
        }
    }, [router]);

    const toggleDarkMode = () => {
        setIsDarkMode(!isDarkMode);
        if (!isDarkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        router.push("/login");
    };

    const navItems = [
        { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { name: "Transactions", href: "/dashboard/transactions", icon: Receipt },
        { name: "Categories", href: "/dashboard/categories", icon: Tag },
        { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
    ];

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#0F172A] flex transition-colors duration-200">
            {/* Desktop Sidebar */}
            <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-[#1E293B] border-r border-slate-200 dark:border-slate-700/50 shadow-sm z-10 transition-colors duration-200">
                <div className="h-16 flex items-center px-6 border-b border-slate-100 dark:border-slate-700/50">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                            <span className="text-white font-bold text-xl">F</span>
                        </div>
                        <span className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">FinDash</span>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-6">
                    <p className="px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Main Menu</p>
                    <nav className="space-y-1.5">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = pathname === item.href;
                            return (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    className={`group relative flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${isActive
                                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400"
                                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-white"
                                        }`}
                                >
                                    {isActive && (
                                        <div className="absolute left-0 w-1 h-6 bg-indigo-600 dark:bg-indigo-400 rounded-r-full" />
                                    )}
                                    <Icon className={`mr-3 h-5 w-5 transition-colors ${isActive ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"}`} />
                                    {item.name}
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                <div className="p-4 border-t border-slate-100 dark:border-slate-700/50 space-y-2">
                    <button
                        onClick={toggleDarkMode}
                        className="flex items-center w-full px-3 py-2.5 text-sm font-medium text-slate-600 rounded-xl hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700/50 dark:hover:text-white transition-colors"
                    >
                        {isDarkMode ? <Sun className="mr-3 h-5 w-5 text-slate-400" /> : <Moon className="mr-3 h-5 w-5 text-slate-400" />}
                        {isDarkMode ? "Light Mode" : "Dark Mode"}
                    </button>

                    <button
                        onClick={handleLogout}
                        className="flex items-center w-full px-3 py-2.5 text-sm font-medium text-rose-600 rounded-xl hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-900/20 transition-colors"
                    >
                        <LogOut className="mr-3 h-5 w-5 text-rose-500 dark:text-rose-400" />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden text-slate-900 dark:text-slate-100">
                {/* Mobile Header */}
                <header className="md:hidden h-16 bg-white dark:bg-[#1E293B] border-b border-slate-200 dark:border-slate-700/50 flex items-center justify-between px-4 z-20">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                            <span className="text-white font-bold text-xl">F</span>
                        </div>
                        <span className="text-xl font-extrabold text-slate-900 dark:text-white">FinDash</span>
                    </div>
                    <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors">
                        {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                    </button>
                </header>

                {/* Mobile Menu Dropdown */}
                {isMobileMenuOpen && (
                    <div className="md:hidden absolute top-16 left-0 right-0 bg-white dark:bg-[#1E293B] border-b border-slate-200 dark:border-slate-700/50 z-50 shadow-xl">
                        <nav className="px-4 pt-3 pb-6 space-y-1">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                const isActive = pathname === item.href;
                                return (
                                    <Link
                                        key={item.name}
                                        href={item.href}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className={`flex items-center px-4 py-3 rounded-xl text-base font-medium transition-colors ${isActive
                                            ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400"
                                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700/50 dark:hover:text-white"
                                            }`}
                                    >
                                        <Icon className={`mr-4 h-6 w-6 ${isActive ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400 dark:text-slate-500"}`} />
                                        {item.name}
                                    </Link>
                                );
                            })}

                            <div className="my-2 border-t border-slate-100 dark:border-slate-700"></div>

                            <button
                                onClick={() => { toggleDarkMode(); setIsMobileMenuOpen(false); }}
                                className="flex w-full items-center px-4 py-3 rounded-xl text-base font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700/50 dark:hover:text-white"
                            >
                                {isDarkMode ? <Sun className="mr-4 h-6 w-6 text-slate-400" /> : <Moon className="mr-4 h-6 w-6 text-slate-400" />}
                                {isDarkMode ? "Light Mode" : "Dark Mode"}
                            </button>

                            <button
                                onClick={handleLogout}
                                className="flex w-full items-center px-4 py-3 rounded-xl text-base font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-900/20"
                            >
                                <LogOut className="mr-4 h-6 w-6" />
                                Sign Out
                            </button>
                        </nav>
                    </div>
                )}

                {/* Content Wrapper */}
                <div className="flex-1 overflow-auto p-4 md:p-8 xl:px-12 w-full max-w-7xl mx-auto">
                    {children}
                </div>
            </main>
        </div>
    );
}
