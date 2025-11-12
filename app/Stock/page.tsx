'use client';
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { differenceInDays, isAfter } from 'date-fns'; // Using date-fns for date logic

// --- KIBRAN COLOR CONSTANTS ---
const KIBRAN_COLOR = '#003A70'; // Deeper Blue (Primary)
const KIBRAN_COLOR_LIGHT = '#1A6AA5';

// Utility function to merge Tailwind classes
const clsx = (...classes: (string | boolean | null | undefined)[]) => classes.filter(Boolean).join(' ');

// The backgrounds images and the overlay colors (Reused from SupplierPage)
const LIGHT_MODE_BACKGROUND_IMAGE = '/background1.jpg';
const DARK_MODE_BACKGROUND_IMAGE = '/background2.jpg';
const LIGHT_OVERLAY = 'rgba(255, 255, 255, 0.8)';
const DARK_OVERLAY = 'rgba(0, 0, 0, 0.4)';

// Icon definitions (A minimal set)
const Icons = {
    SearchIcon: (props: React.SVGProps<SVGSVGElement>) => (<svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>),
    PlusIcon: (props: React.SVGProps<SVGSVGElement>) => (<svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>),
    PillsIcon: (props: React.SVGProps<SVGSVGElement>) => (<svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a4 4 0 0 1 4 4v2a4 4 0 0 1-4 4 4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z"/><path d="M21 15v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3"/><path d="M7 16l5-5 5 5"/></svg>),
    ReportIcon: (props: React.SVGProps<SVGSVGElement>) => (<svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>),
    AlertIcon: (props: React.SVGProps<SVGSVGElement>) => (<svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>),
    // Reusing these for consistency
    SunIcon: (props: React.SVGProps<SVGSVGElement>) => (<svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2m-4-8H4m16 0h-2M6.34 6.34l1.41 1.41m12.71 12.71-1.41-1.41M6.34 17.66l1.41-1.41m12.71-12.71-1.41 1.41"/></svg>),
    MoonIcon: (props: React.SVGProps<SVGSVGElement>) => (<svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>),
};

// --- Interfaces ---
// Combination of Medicine and Stock fields for the frontend view
interface StockItem {
    id: number;
    medicineName: string; // From Medicine entity
    manufacturer: string; // Added for context
    current_quantity: number; // Stock level
    availableQty: number; // Qty available for sale (less than or equal to current_quantity)
    unitPrice: number;
    lowStockThreshold: number; // Added for reporting
    expiryDate: string; // Format: YYYY-MM-DD. Added for reporting
    lastUpdated: string; // Format: YYYY-MM-DD
}

type UserRole = 'Admin' | 'Store Keeper' | 'Sales' | 'Cashier';
const canModifyStock = (role: UserRole) => role === 'Admin' || role === 'Store Keeper';

// --- Mock Data ---
const MOCK_STOCK: StockItem[] = [
    {
        id: 101, medicineName: 'Amoxicillin 500mg', manufacturer: 'Global Pharma',
        current_quantity: 45, availableQty: 40, unitPrice: 15.5, lowStockThreshold: 50,
        expiryDate: '2025-10-01', lastUpdated: '2025-09-10'
    },
    {
        id: 102, medicineName: 'Paracetamol 650mg', manufacturer: 'Local Meds',
        current_quantity: 120, availableQty: 118, unitPrice: 5.0, lowStockThreshold: 100,
        expiryDate: '2026-05-20', lastUpdated: '2025-09-15'
    },
    {
        id: 103, medicineName: 'Insulin Pen (Type A)', manufacturer: 'EuroPharm',
        current_quantity: 15, availableQty: 15, unitPrice: 550.0, lowStockThreshold: 20,
        expiryDate: '2025-12-30', lastUpdated: '2025-09-05'
    },
    {
        id: 104, medicineName: 'Lisinopril 10mg', manufacturer: 'Asian Generics',
        current_quantity: 300, availableQty: 295, unitPrice: 20.0, lowStockThreshold: 150,
        expiryDate: '2025-11-25', lastUpdated: '2025-09-01'
    },
    {
        id: 105, medicineName: 'Vitamin C Tabs', manufacturer: 'VitaCorp',
        current_quantity: 500, availableQty: 500, unitPrice: 8.5, lowStockThreshold: 100,
        expiryDate: '2027-01-01', lastUpdated: '2025-09-20'
    },
];

// --- Stock Report Constants ---
const LOW_STOCK_DAYS = 60; // How many days are considered a "low stock period" for expiry
const OVERSTOCK_THRESHOLD = 500; // If current_quantity exceeds this, it's considered overstocked

type Tab = 'Stock List' | 'Stock Reports';

// ----------------------------------------------------------------------
// --- 1. STOCK LIST TABLE COMPONENT ---
// ----------------------------------------------------------------------

interface StockListTableProps {
    stock: StockItem[];
    isDarkMode: boolean;
    userCanModify: boolean;
    searchTerm: string;
    onEdit: (item: StockItem) => void;
    onDelete: (id: number) => void;
}

const StockListTable: React.FC<StockListTableProps> = ({ stock, isDarkMode, userCanModify, searchTerm, onEdit, onDelete }) => {
    const headerClass = clsx("px-4 py-3 text-left text-xs font-medium uppercase tracking-wider", isDarkMode ? 'text-gray-300' : 'text-gray-500');
    const cellClass = clsx("px-4 py-3 whitespace-nowrap text-sm", isDarkMode ? 'text-gray-200' : 'text-gray-900');
    const actionButtonClass = "p-1 rounded-full transition-all duration-200 hover:scale-110 active:scale-95 mx-1";

    const filteredStock = useMemo(() => {
        if (!searchTerm) return stock;
        const lowerSearch = searchTerm.toLowerCase();
        return stock.filter(item =>
            item.medicineName.toLowerCase().includes(lowerSearch) ||
            item.manufacturer.toLowerCase().includes(lowerSearch) ||
            String(item.id).includes(lowerSearch)
        );
    }, [stock, searchTerm]);

    const getStatusColor = useCallback((item: StockItem) => {
        if (item.current_quantity <= 0) return 'bg-red-200 text-red-800';
        if (item.current_quantity < item.lowStockThreshold) return 'bg-yellow-200 text-yellow-800';
        if (differenceInDays(new Date(item.expiryDate), new Date()) < LOW_STOCK_DAYS) return 'bg-red-100 text-red-600';
        if (item.current_quantity > OVERSTOCK_THRESHOLD) return 'bg-blue-100 text-blue-800';
        return isDarkMode ? 'bg-green-700/50 text-green-300' : 'bg-green-100 text-green-800';
    }, [isDarkMode]);

    const getStatusText = useCallback((item: StockItem) => {
        if (item.current_quantity <= 0) return 'Out of Stock';
        const daysToExpiry = differenceInDays(new Date(item.expiryDate), new Date());
        if (daysToExpiry < 0) return 'EXPIRED';
        if (item.current_quantity < item.lowStockThreshold) return 'Low Stock';
        if (daysToExpiry <= LOW_STOCK_DAYS) return 'Expiring Soon';
        if (item.current_quantity > OVERSTOCK_THRESHOLD) return 'Overstocked';
        return 'In Stock';
    }, []);

    return (
        <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-md">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className={clsx(isDarkMode ? 'bg-slate-700' : 'bg-gray-100')}>
                    <tr>
                        <th className={headerClass}>ID</th>
                        <th className={headerClass}>Medicine Name</th>
                        <th className={headerClass}>Manufacturer</th>
                        <th className={headerClass}>Current Qty</th>
                        <th className={headerClass}>Available Qty</th>
                        <th className={headerClass}>Price (ETB)</th>
                        <th className={headerClass}>Expiry Date</th>
                        <th className={headerClass}>Low Threshold</th>
                        <th className={headerClass}>Status</th>
                        <th className={headerClass}>Action</th>
                    </tr>
                </thead>
                <tbody className={clsx("divide-y divide-gray-200", isDarkMode ? 'bg-slate-800' : 'bg-white')}>
                    {filteredStock.length === 0 ? (
                        <tr>
                            <td colSpan={10} className="px-6 py-4 text-center text-sm text-gray-500">
                                No matching stock items found.
                            </td>
                        </tr>
                    ) : (
                        filteredStock.map((item) => (
                            <tr key={item.id} className={clsx("hover:bg-opacity-80 transition-colors", isDarkMode ? 'hover:bg-slate-700' : 'hover:bg-gray-50')}>
                                <td className={cellClass}>{item.id}</td>
                                <td className={cellClass}>{item.medicineName}</td>
                                <td className={cellClass}>{item.manufacturer}</td>
                                <td className={cellClass}>{item.current_quantity}</td>
                                <td className={cellClass}>{item.availableQty}</td>
                                <td className={cellClass}>{item.unitPrice.toFixed(2)}</td>
                                <td className={cellClass}>{item.expiryDate}</td>
                                <td className={cellClass}>{item.lowStockThreshold}</td>
                                <td className={clsx(cellClass)}>
                                    <span className={clsx("px-2 inline-flex text-xs leading-5 font-semibold rounded-full", getStatusColor(item))}>
                                        {getStatusText(item)}
                                    </span>
                                </td>

                                <td className={clsx(cellClass, "text-right font-medium flex items-center")}>
                                    {userCanModify ? (
                                        <>
                                            <button
                                                onClick={() => onEdit(item)}
                                                className={clsx(actionButtonClass, 'text-blue-600 hover:bg-blue-100')}
                                                title="Edit Stock"
                                            >
                                                <Icons.ReportIcon className="w-5 h-5" /> {/* Using report icon for edit to distinguish from supplier page */}
                                            </button>
                                            <button
                                                onClick={() => onDelete(item.id)}
                                                className={clsx(actionButtonClass, 'text-red-600 hover:bg-red-100')}
                                                title="Delete"
                                            >
                                                <Icons.AlertIcon className="w-5 h-5" /> {/* Using alert icon for delete for distinction */}
                                            </button>
                                        </>
                                    ) : (
                                        <span className="text-gray-500 italic">View Only</span>
                                    )}
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
};

// ----------------------------------------------------------------------
// --- 2. STOCK REPORTS COMPONENT ---
// ----------------------------------------------------------------------

interface StockReportsProps {
    stock: StockItem[];
    isDarkMode: boolean;
}

const StockReports: React.FC<StockReportsProps> = ({ stock, isDarkMode }) => {
    const today = new Date();

    const lowStockItems = useMemo(() =>
        stock.filter(item => item.current_quantity < item.lowStockThreshold && differenceInDays(new Date(item.expiryDate), today) > 0)
    , [stock, today]);

    const overstockedItems = useMemo(() =>
        stock.filter(item => item.current_quantity >= OVERSTOCK_THRESHOLD)
    , [stock]);

    const expiringSoonItems = useMemo(() =>
        stock.filter(item => {
            const daysToExpiry = differenceInDays(new Date(item.expiryDate), today);
            return daysToExpiry > 0 && daysToExpiry <= LOW_STOCK_DAYS;
        })
    , [stock, today]);

    const expiredItems = useMemo(() =>
        stock.filter(item => isAfter(today, new Date(item.expiryDate)))
    , [stock, today]);

    const ReportCard: React.FC<{ title: string; count: number; color: string; children: React.ReactNode }> = ({ title, count, color, children }) => (
        <div className={clsx("p-6 rounded-xl shadow-lg transition-transform hover:scale-[1.02] border-t-4", isDarkMode ? 'bg-slate-700/70 border-gray-600' : 'bg-white border-gray-200')} style={{ borderTopColor: color }}>
            <div className="flex justify-between items-center">
                <h3 className={clsx("text-lg font-bold", isDarkMode ? 'text-gray-100' : 'text-slate-800')}>{title}</h3>
                <span className="text-4xl font-extrabold" style={{ color: color }}>{count}</span>
            </div>
            <p className={clsx("mt-2 text-sm", isDarkMode ? 'text-gray-300' : 'text-gray-600')}>{children}</p>
        </div>
    );

    const ReportTable: React.FC<{ items: StockItem[]; title: string; color: string }> = ({ items, title, color }) => (
        <div className={clsx("mt-8 p-6 rounded-xl shadow-xl", isDarkMode ? 'bg-slate-800/80' : 'bg-white')}>
            <h4 className="text-xl font-bold mb-4 flex items-center" style={{ color: color }}>
                <Icons.AlertIcon className="w-5 h-5 mr-2" /> {title} ({items.length} items)
            </h4>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className={clsx(isDarkMode ? 'bg-slate-700' : 'bg-gray-100')}>
                        <tr>
                            <th className={clsx(headerClass, 'text-left')} style={{ color: color }}>Medicine</th>
                            <th className={clsx(headerClass, 'text-left')} style={{ color: color }}>Current Qty</th>
                            <th className={clsx(headerClass, 'text-left')} style={{ color: color }}>Threshold</th>
                            <th className={clsx(headerClass, 'text-left')} style={{ color: color }}>Expiry Date</th>
                        </tr>
                    </thead>
                    <tbody className={clsx("divide-y divide-gray-200", isDarkMode ? 'bg-slate-800' : 'bg-white')}>
                        {items.map(item => (
                            <tr key={item.id} className={clsx("transition-colors", isDarkMode ? 'hover:bg-slate-700' : 'hover:bg-gray-50')}>
                                <td className={cellClass}>{item.medicineName}</td>
                                <td className={cellClass} style={{ fontWeight: 'bold' }}>{item.current_quantity}</td>
                                <td className={cellClass}>{item.lowStockThreshold}</td>
                                <td className={cellClass}>{item.expiryDate}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <ReportCard title="Low Stock Alerts" count={lowStockItems.length} color="#F59E0B">
                    Items with quantity below the minimum threshold.
                </ReportCard>
                <ReportCard title="Expiring Soon" count={expiringSoonItems.length} color="#EF4444">
                    Items expiring in the next {LOW_STOCK_DAYS} days.
                </ReportCard>
                <ReportCard title="Expired Items" count={expiredItems.length} color="#B91C1C">
                    Items that have passed their expiration date.
                </ReportCard>
                <ReportCard title="Overstocked" count={overstockedItems.length} color="#3B82F6">
                    Items with stock exceeding {OVERSTOCK_THRESHOLD}.
                </ReportCard>
            </div>

            {/* Detailed Reports */}
            {lowStockItems.length > 0 && <ReportTable items={lowStockItems} title="Low Stock Inventory" color="#F59E0B" />}
            {expiringSoonItems.length > 0 && <ReportTable items={expiringSoonItems} title={`Expiring in ${LOW_STOCK_DAYS} Days`} color="#EF4444" />}
            {expiredItems.length > 0 && <ReportTable items={expiredItems} title="Expired Inventory" color="#B91C1C" />}
            {overstockedItems.length > 0 && <ReportTable items={overstockedItems} title="Overstocked Inventory" color="#3B82F6" />}
        </div>
    );
};


// ----------------------------------------------------------------------
// --- 3. MAIN STOCK PAGE COMPONENT ---
// ----------------------------------------------------------------------

const StockPage = () => {
    const [userRole] = useState<UserRole>('Admin'); // Mocked user role
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [stockList, setStockList] = useState<StockItem[]>(MOCK_STOCK);
    const [activeTab, setActiveTab] = useState<Tab>('Stock List'); // State for Tabbed view

    const userCanModify = useMemo(() => canModifyStock(userRole), [userRole]);

    // Mock functions for CRUD operations (since there's no form built here)
    const handleEdit = (item: StockItem) => {
        if (!userCanModify) return alert("Permission denied.");
        // In a real app, this would open a StockFormPanel
        alert(`Editing stock for: ${item.medicineName}. ID: ${item.id}`);
    };

    const handleDelete = (id: number) => {
        if (!userCanModify) return alert("Permission denied.");
        if (window.confirm("Are you sure you want to delete this stock record?")) {
            setStockList(prev => prev.filter(item => item.id !== id));
            alert(`Stock ID ${id} deleted.`);
        }
    };

    const toggleTheme = () => setIsDarkMode(prev => !prev);

    const tabClass = (tabName: Tab) => clsx(
        "py-3 px-6 rounded-t-xl font-bold transition duration-300 shadow-md",
        activeTab === tabName
            ? 'shadow-lg'
            : isDarkMode
                ? 'bg-slate-700 text-gray-400 hover:bg-slate-600'
                : 'bg-white text-gray-600 hover:bg-gray-100'
    );
    
    // Style for the active tab, using KIBRAN_COLOR
    const activeTabStyle = {
        backgroundColor: activeTab === 'Stock List' ? KIBRAN_COLOR : (activeTab === 'Stock Reports' ? KIBRAN_COLOR_LIGHT : undefined),
        color: 'white'
    };


    return (
        <div
            className={clsx("min-h-screen flex flex-col p-8 transition-colors duration-700 relative z-0",
                isDarkMode ? 'bg-slate-900' : 'bg-white')}
            style={{
                backgroundImage: `url(${isDarkMode ? DARK_MODE_BACKGROUND_IMAGE : LIGHT_MODE_BACKGROUND_IMAGE})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                backgroundBlendMode: 'multiply',
                backgroundColor: isDarkMode ? DARK_OVERLAY : LIGHT_OVERLAY
            }}
        >
            <div className="absolute inset-0 z-10"></div>

            {/* Theme Toggle Button (Fixed Position) */}
            <button
                onClick={toggleTheme}
                className={clsx(`fixed top-4 right-4 p-3 rounded-full shadow-lg transition-all duration-500 z-50
                    hover:scale-105 active:scale-95`,
                    isDarkMode
                        ? 'bg-slate-700 text-blue-400 hover:bg-slate-600'
                        : 'bg-white text-blue-700 hover:bg-slate-200'
                )}
                style={{ color: isDarkMode ? KIBRAN_COLOR_LIGHT : KIBRAN_COLOR }}
                aria-label="Toggle dark and light mode"
            >
                {isDarkMode ? <Icons.SunIcon className="w-6 h-6" /> : <Icons.MoonIcon className="w-6 h-6" />}
            </button>


            <div className="relative z-20 max-w-7xl mx-auto w-full">
                <h1 className={clsx("text-4xl font-extrabold mb-8 transition-colors duration-500", isDarkMode ? 'text-blue-600' : 'text-indigo-800')}>
                    <Icons.PillsIcon className="w-8 h-8 inline-block mr-2" /> Stock Management & Reports
                </h1>

                {/* Tab Navigation */}
                <div className="flex space-x-3 mb-6 border-b pb-0 border-gray-300">
                    <button
                        onClick={() => setActiveTab('Stock List')}
                        className={clsx(tabClass('Stock List'), activeTab === 'Stock List' && 'text-white')}
                        style={activeTab === 'Stock List' ? activeTabStyle : {}}
                    >
                        Stock List
                    </button>
                    <button
                        onClick={() => setActiveTab('Stock Reports')}
                        className={clsx(tabClass('Stock Reports'), activeTab === 'Stock Reports' && 'text-white')}
                        style={activeTab === 'Stock Reports' ? activeTabStyle : {}}
                    >
                        Stock Reports
                    </button>
                </div>


                {/* Content Area */}
                <div
                    className={clsx("mt-4 p-6 rounded-2xl shadow-2xl transition-colors duration-500",
                        isDarkMode ? "bg-slate-800/80" : "bg-blue-50/70"
                    )}
                >
                    {activeTab === 'Stock List' && (
                        <>
                            {/* Search Bar for Stock List */}
                            <div className="mb-6 flex justify-between items-center space-x-4">
                                <div className="relative flex-grow">
                                    <Icons.SearchIcon className={clsx("absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5", isDarkMode ? 'text-gray-400' : 'text-gray-500')} />
                                    <input
                                        type="text"
                                        placeholder="Search medicine name, manufacturer, or ID..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className={clsx("w-full py-3 pl-10 pr-4 border rounded-xl shadow-inner transition duration-300",
                                            isDarkMode ? 'bg-slate-700 border-slate-600 text-white placeholder-gray-400 focus:ring-blue-500 focus:border-blue-500' : 'bg-white border-gray-300 focus:ring-indigo-500 focus:border-indigo-500'
                                        )}
                                    />
                                </div>
                                {userCanModify && (
                                    <button
                                        onClick={() => alert("Simulating 'Add New Stock' form")}
                                        className="py-3 px-6 rounded-xl font-bold transition duration-300 shadow-md whitespace-nowrap bg-green-600 hover:bg-green-700 text-white"
                                    >
                                        ➕ Add New Stock
                                    </button>
                                )}
                            </div>

                            {/* Stock List Table */}
                            <h2 className={clsx("text-xl font-bold mb-4", isDarkMode ? 'text-blue-300' : 'text-slate-800')}>
                                Current Stock Inventory ({stockList.length} items)
                            </h2>
                            <StockListTable
                                stock={stockList}
                                isDarkMode={isDarkMode}
                                userCanModify={userCanModify}
                                searchTerm={searchTerm}
                                onEdit={handleEdit}
                                onDelete={handleDelete}
                            />
                        </>
                    )}

                    {activeTab === 'Stock Reports' && (
                        <StockReports
                            stock={stockList}
                            isDarkMode={isDarkMode}
                        />
                    )}
                </div>

            </div>
        </div>
    );
};

export default StockPage;