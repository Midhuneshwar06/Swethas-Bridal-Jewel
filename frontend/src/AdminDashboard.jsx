import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  IndianRupee,
  LayoutDashboard,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Tags,
  Trash2,
  Users
} from "lucide-react";

const ORDER_STATUS_OPTIONS = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "orders", label: "Orders & Customers", icon: ShoppingBag },
  { id: "products", label: "Products", icon: Package },
  { id: "categories", label: "Categories", icon: Tags }
];

const formatOrderDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
};

const statusBadgeClass = (status, dark) => {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "confirmed" || normalized === "paid" || normalized === "delivered") {
    return dark
      ? "bg-emerald-950/60 text-emerald-300 border-emerald-800/70"
      : "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
  if (normalized === "processing" || normalized === "shipped") {
    return dark
      ? "bg-sky-950/60 text-sky-300 border-sky-800/70"
      : "bg-sky-50 text-sky-800 border-sky-200";
  }
  if (normalized === "cancelled") {
    return dark
      ? "bg-rose-950/60 text-rose-300 border-rose-800/70"
      : "bg-rose-50 text-rose-800 border-rose-200";
  }
  if (normalized === "pending") {
    return dark
      ? "bg-amber-950/60 text-amber-300 border-amber-800/70"
      : "bg-amber-50 text-amber-800 border-amber-200";
  }
  return dark
    ? "bg-[#2b1117] text-[#e8cfcf] border-[#5a3926]"
    : "bg-[#f8eef0] text-[#5e2a35] border-[#e4cf9f]";
};

const getCustomerName = (order) =>
  order?.customer_name?.trim() ||
  order?.email?.split("@")[0] ||
  "Guest Customer";

const formatItemsSummary = (items) => {
  if (!Array.isArray(items) || items.length === 0) return "No items listed";
  return items
    .map((item) => `${item.quantity || 1}× ${item.name || "Jewelry item"}`)
    .join(", ");
};

const shortOrderId = (id) => {
  const text = String(id || "");
  if (text.length <= 16) return text || "—";
  return `${text.slice(0, 8)}…${text.slice(-4)}`;
};

export default function AdminDashboard({
  dark,
  card,
  money,
  products,
  categories,
  selectableCategories,
  selectedAdminCategory,
  newCategory,
  setNewCategory,
  categoryBusy,
  addCategory,
  deleteCategory,
  adminForm,
  setAdminForm,
  imagePreview,
  setImageFile,
  setImagePreview,
  addJewelry,
  removeJewelry,
  editingProductId,
  startEditProduct,
  cancelEditProduct,
  adminOrders,
  adminProfiles = [],
  adminOrdersLoading,
  adminOrdersError,
  refreshAdminOrders,
  onChangeOrderStatus
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [orderSearch, setOrderSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusBusyId, setStatusBusyId] = useState(null);

  const border = dark ? "border-[#5a3926]" : "border-[#e4cf9f]";
  const subtleSurface = dark ? "bg-[#1a090d]" : "bg-[#f8eef0]";
  const mutedText = dark ? "text-[#cbb0b5]" : "text-[#6d4f55]";
  const inputClass = `w-full border px-3.5 py-2.5 text-sm bg-transparent focus:outline-none focus:border-[#d4af37] ${border}`;

  const totalRevenue = useMemo(
    () => adminOrders.reduce((sum, order) => sum + Number(order.subtotal || 0), 0),
    [adminOrders]
  );

  const customers = useMemo(() => {
    const map = new Map();

    // Start with every registered profile from the backend (including users with 0 orders)
    for (const profile of adminProfiles) {
      const key = profile.id || `${String(profile.email || "").toLowerCase()}::${String(profile.name || "").toLowerCase()}`;
      map.set(key, {
        key,
        name: profile.name?.trim() || profile.email?.split("@")[0] || "Unnamed User",
        email: profile.email || "—",
        role: profile.role || "customer",
        orderCount: 0,
        totalSpent: 0,
        lastOrderAt: null,
        createdAt: profile.created_at || null
      });
    }

    // Merge order counts and spend onto matching accounts (or add guest/order-only buyers)
    for (const order of adminOrders) {
      const name = getCustomerName(order);
      const email = order.email || "—";
      const key = order.user_id || `${email.toLowerCase()}::${name.toLowerCase()}`;
      const existing = map.get(key) || {
        key,
        name,
        email,
        role: "customer",
        orderCount: 0,
        totalSpent: 0,
        lastOrderAt: null,
        createdAt: order.created_at || null
      };
      existing.orderCount += 1;
      existing.totalSpent += Number(order.subtotal || 0);
      if (existing.email === "—" && email !== "—") existing.email = email;
      if (
        (existing.name === "Guest Customer" || existing.name === "Unnamed User") &&
        name !== "Guest Customer"
      ) {
        existing.name = name;
      }
      if (
        order.created_at &&
        (!existing.lastOrderAt || new Date(order.created_at) > new Date(existing.lastOrderAt))
      ) {
        existing.lastOrderAt = order.created_at;
      }
      map.set(key, existing);
    }

    return [...map.values()].sort((a, b) => {
      if (b.orderCount !== a.orderCount) return b.orderCount - a.orderCount;
      const dateA = new Date(a.lastOrderAt || a.createdAt || 0);
      const dateB = new Date(b.lastOrderAt || b.createdAt || 0);
      return dateB - dateA;
    });
  }, [adminOrders, adminProfiles]);

  const filteredCustomers = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return customers.filter((customer) => {
      if (roleFilter !== "all" && customer.role !== roleFilter) return false;
      if (!q) return true;
      return (
        customer.name.toLowerCase().includes(q) ||
        String(customer.email || "").toLowerCase().includes(q) ||
        String(customer.role || "").toLowerCase().includes(q)
      );
    });
  }, [customers, roleFilter, orderSearch]);

  const buyerCount = useMemo(
    () => customers.filter((c) => c.orderCount > 0).length,
    [customers]
  );
  const adminAccountCount = useMemo(
    () => customers.filter((c) => c.role === "admin").length,
    [customers]
  );

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    if (!q) return adminOrders;
    return adminOrders.filter((order) => {
      const itemsText = formatItemsSummary(order.items).toLowerCase();
      return (
        getCustomerName(order).toLowerCase().includes(q) ||
        String(order.email || "").toLowerCase().includes(q) ||
        String(order.id || "").toLowerCase().includes(q) ||
        String(order.status || "").toLowerCase().includes(q) ||
        String(order.payment_status || "").toLowerCase().includes(q) ||
        itemsText.includes(q)
      );
    });
  }, [adminOrders, orderSearch]);

  const categoryCounts = useMemo(() => {
    const counts = new Map();
    for (const product of products) {
      counts.set(product.category, (counts.get(product.category) || 0) + 1);
    }
    return counts;
  }, [products]);

  const uncategorizedCount = categoryCounts.get("Uncategorized") || 0;

  const kpis = [
    {
      label: "Total Orders",
      value: adminOrders.length,
      detail: adminOrders.length === 1 ? "1 order placed" : `${adminOrders.length} orders placed`,
      icon: ShoppingBag,
      onClick: () => setActiveTab("orders")
    },
    {
      label: "Total Revenue",
      value: money(totalRevenue),
      detail: adminOrders.length ? `Avg ${money(totalRevenue / adminOrders.length)}` : "No sales yet",
      icon: IndianRupee,
      onClick: () => setActiveTab("orders")
    },
    {
      label: "Users & Customers",
      value: customers.length,
      detail: `${buyerCount} ordered · ${adminAccountCount} ${adminAccountCount === 1 ? "admin" : "admins"}`,
      icon: Users,
      onClick: () => setActiveTab("orders")
    },
    {
      label: "Catalog Pieces",
      value: products.length,
      detail: `${Math.max(0, categories.length - 1)} active categories`,
      icon: Package,
      onClick: () => setActiveTab("products")
    }
  ];

  const renderOrdersTable = (rows) => (
    <div className={`overflow-x-auto border ${border}`}>
      <table className="w-full text-left border-collapse min-w-[760px]">
        <thead className={`text-[10px] uppercase tracking-[0.18em] ${subtleSurface} ${mutedText}`}>
          <tr className={`border-b ${border}`}>
            <th className="px-4 py-3.5 font-medium">Order</th>
            <th className="px-4 py-3.5 font-medium">Customer</th>
            <th className="px-4 py-3.5 font-medium">Items</th>
            <th className="px-4 py-3.5 font-medium">Amount</th>
            <th className="px-4 py-3.5 font-medium">Status</th>
            <th className="px-4 py-3.5 font-medium">Date</th>
          </tr>
        </thead>
        <tbody className={`divide-y ${dark ? "divide-[#3e1e23]" : "divide-[#eddcc0]"}`}>
          {rows.map((order) => (
            <tr key={order.id} className={dark ? "hover:bg-[#2b1117]" : "hover:bg-[#fbf1f3]"}>
              <td className="px-4 py-3.5 text-xs font-mono" title={String(order.id)}>
                {shortOrderId(order.id)}
              </td>
              <td className="px-4 py-3.5">
                <p className="text-sm font-medium">{getCustomerName(order)}</p>
                <p className={`text-xs ${mutedText}`}>{order.email || "No email"}</p>
              </td>
              <td className="px-4 py-3.5 text-xs max-w-[260px]">
                <p className="line-clamp-2">{formatItemsSummary(order.items)}</p>
              </td>
              <td className="px-4 py-3.5 text-sm font-semibold whitespace-nowrap">
                {money(Number(order.subtotal || 0))}
              </td>
              <td className="px-4 py-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {onChangeOrderStatus ? (
                    <select
                      aria-label={`Order status for ${shortOrderId(order.id)}`}
                      disabled={statusBusyId === order.id}
                      value={String(order.status || "confirmed").toLowerCase()}
                      onChange={async (e) => {
                        setStatusBusyId(order.id);
                        try {
                          await onChangeOrderStatus(order.id, e.target.value);
                        } finally {
                          setStatusBusyId(null);
                        }
                      }}
                      className={`border px-2 py-1 text-[10px] uppercase tracking-wider cursor-pointer disabled:opacity-60 focus:outline-none focus:border-[#d4af37] ${statusBadgeClass(order.status, dark)}`}
                    >
                      {ORDER_STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status} className={dark ? "bg-[#200c11] text-[#f8f1e4]" : "bg-white text-[#240c11]"}>
                          {status}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className={`inline-block border px-2 py-0.5 text-[10px] uppercase tracking-wider ${statusBadgeClass(order.status, dark)}`}>
                      {order.status || "confirmed"}
                    </span>
                  )}
                  {order.payment_status && (
                    <span className={`inline-block border px-2 py-0.5 text-[10px] uppercase tracking-wider ${statusBadgeClass(order.payment_status, dark)}`}>
                      {order.payment_status}
                    </span>
                  )}
                </div>
              </td>
              <td className={`px-4 py-3.5 text-xs whitespace-nowrap ${mutedText}`}>
                {formatOrderDate(order.created_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <section id="admin" className="max-w-[1480px] mx-auto px-5 py-12">
      <div className={`border p-6 sm:p-8 lg:p-10 shadow-sm ${card}`}>
        {/* Top Header */}
        <div className={`flex flex-wrap items-end justify-between gap-4 border-b pb-6 mb-7 ${border}`}>
          <div>
            <p className={`uppercase tracking-[0.26em] text-[11px] mb-2 ${dark ? "text-[#ebd27c]" : "text-[#c41e3a]"}`}>
              Store Administration
            </p>
            <h2
              className="text-3xl sm:text-5xl font-normal"
              style={{ fontFamily: "Cormorant Garamond, serif" }}
            >
              Admin Dashboard
            </h2>
          </div>
          <button
            type="button"
            onClick={refreshAdminOrders}
            disabled={adminOrdersLoading}
            className={`inline-flex items-center gap-2 border px-4 py-2.5 text-xs uppercase tracking-[0.14em] hover:border-[#d4af37] hover:text-[#c41e3a] disabled:opacity-60 transition-colors ${border}`}
          >
            <RefreshCw size={14} className={adminOrdersLoading ? "animate-spin" : ""} />
            {adminOrdersLoading ? "Refreshing…" : "Refresh Orders"}
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {kpis.map(({ label, value, detail, icon: KpiIcon, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className={`text-left border p-5 transition-colors hover:border-[#d4af37] ${border} ${subtleSurface}`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className={`text-[10px] uppercase tracking-[0.18em] ${mutedText}`}>
                  {label}
                </span>
                <KpiIcon size={16} className={dark ? "text-[#ebd27c]" : "text-[#a67c1a]"} />
              </div>
              <p
                className="text-3xl sm:text-4xl font-normal tracking-tight"
                style={{ fontFamily: "Cormorant Garamond, serif" }}
              >
                {value}
              </p>
              <p className={`text-xs mt-1.5 ${mutedText}`}>{detail}</p>
            </button>
          ))}
        </div>

        {/* Orders Error Banner */}
        {adminOrdersError && (
          <div
            className={`mb-7 flex items-start gap-3 border p-4 text-xs leading-relaxed ${
              dark
                ? "border-amber-800/70 bg-amber-950/40 text-amber-200"
                : "border-amber-300 bg-amber-50 text-amber-900"
            }`}
          >
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Could not load all orders</p>
              <p className="opacity-85 mt-0.5">
                {adminOrdersError} — if you are connected to Supabase, apply migration{" "}
                <code className="font-mono">005_admin_orders.sql</code> so admins can read all
                orders and customer profile names.
              </p>
            </div>
          </div>
        )}

        {/* Tab Bar */}
        <div className={`flex flex-wrap gap-2 border-b pb-4 mb-8 ${border}`}>
          {TABS.map(({ id, label, icon: TabIcon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-[0.14em] border transition-colors ${
                  active
                    ? "bg-[#c41e3a] text-[#fff8ee] border-[#c41e3a]"
                    : `${border} hover:border-[#d4af37] hover:text-[#c41e3a]`
                }`}
              >
                <TabIcon size={14} />
                {label}
                {id === "orders" && (
                  <span
                    className={`ml-1 px-1.5 py-0.5 text-[10px] rounded-full ${
                      active ? "bg-white/20 text-white" : `${subtleSurface} ${mutedText}`
                    }`}
                  >
                    {adminOrders.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-2xl" style={{ fontFamily: "Cormorant Garamond, serif" }}>
                    Recent Orders
                  </h3>
                  <p className={`text-xs ${mutedText}`}>
                    Showing the latest {Math.min(5, adminOrders.length)} of {adminOrders.length} total orders.
                  </p>
                </div>
                {adminOrders.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("orders")}
                    className={`text-xs uppercase tracking-[0.14em] hover:underline ${dark ? "text-[#ebd27c]" : "text-[#c41e3a]"}`}
                  >
                    View all orders →
                  </button>
                )}
              </div>
              {adminOrders.length === 0 ? (
                <div className={`border border-dashed p-10 text-center ${border} ${subtleSurface}`}>
                  <ShoppingBag size={26} className={`mx-auto mb-3 opacity-80 ${dark ? "text-[#ebd27c]" : "text-[#a67c1a]"}`} />
                  <p className="text-sm font-medium">No orders yet</p>
                  <p className={`text-xs mt-1 ${mutedText}`}>
                    Customer orders and names will appear here automatically after checkout.
                  </p>
                </div>
              ) : (
                renderOrdersTable(adminOrders.slice(0, 5))
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-2xl" style={{ fontFamily: "Cormorant Garamond, serif" }}>
                    Registered Users & Customer Spend
                  </h3>
                  <p className={`text-xs ${mutedText}`}>
                    {customers.length} {customers.length === 1 ? "account" : "accounts"} loaded ({buyerCount} with orders).
                  </p>
                </div>
                {customers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("orders")}
                    className={`text-xs uppercase tracking-[0.14em] hover:underline ${dark ? "text-[#ebd27c]" : "text-[#c41e3a]"}`}
                  >
                    View all users →
                  </button>
                )}
              </div>
              {customers.length === 0 ? (
                <div className={`border border-dashed p-8 text-center ${border} ${subtleSurface}`}>
                  <p className={`text-xs ${mutedText}`}>No accounts loaded yet.</p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {customers.slice(0, 6).map((customer) => (
                    <div key={customer.key} className={`border p-4 ${border} ${subtleSurface}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium truncate">{customer.name}</p>
                            {customer.role === "admin" && (
                              <span className={`shrink-0 text-[9px] uppercase tracking-wider px-1.5 py-0.5 border ${dark ? "bg-[#d4af37]/15 text-[#ebd27c] border-[#d4af37]/40" : "bg-[#f8eef0] text-[#c41e3a] border-[#c41e3a]/30"}`}>
                                admin
                              </span>
                            )}
                          </div>
                          <p className={`text-xs truncate ${mutedText}`}>{customer.email}</p>
                        </div>
                        <span className={`shrink-0 text-[10px] uppercase tracking-wider px-2 py-0.5 border ${dark ? "border-[#d4af37]/50 text-[#ebd27c]" : "border-[#d4af37] text-[#a67c1a]"}`}>
                          {customer.orderCount} {customer.orderCount === 1 ? "order" : "orders"}
                        </span>
                      </div>
                      <div className={`mt-4 pt-3 border-t flex items-center justify-between text-xs ${border}`}>
                        <span className={mutedText}>Total Spent</span>
                        <b className="text-sm">{money(customer.totalSpent)}</b>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ORDERS & CUSTOMERS TAB */}
        {activeTab === "orders" && (
          <div className="space-y-9">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h3 className="text-2xl" style={{ fontFamily: "Cormorant Garamond, serif" }}>
                    All Orders ({filteredOrders.length}
                    {orderSearch.trim() ? ` of ${adminOrders.length}` : ""})
                  </h3>
                  <p className={`text-xs ${mutedText}`}>
                    Track every order with customer name, contact email, items, and payment status.
                  </p>
                </div>
                <div className="relative w-full sm:w-80">
                  <Search
                    size={14}
                    className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                  />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search customer, email, order ID…"
                    className={`w-full border pl-9 pr-3.5 py-2.5 text-sm bg-transparent focus:outline-none focus:border-[#d4af37] ${border}`}
                  />
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className={`border border-dashed p-10 text-center ${border} ${subtleSurface}`}>
                  <p className="text-sm font-medium">
                    {orderSearch.trim() ? "No matching orders found" : "No orders placed yet"}
                  </p>
                  <p className={`text-xs mt-1 ${mutedText}`}>
                    {orderSearch.trim()
                      ? "Try searching with a different customer name, email, or order ID."
                      : "Completed orders will appear here with the customer's name and details."}
                  </p>
                </div>
              ) : (
                renderOrdersTable(filteredOrders)
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="text-2xl" style={{ fontFamily: "Cormorant Garamond, serif" }}>
                  Users & Customers ({filteredCustomers.length}
                  {roleFilter !== "all" || orderSearch.trim() ? ` of ${customers.length}` : ""})
                </h3>
                <div className="flex gap-1.5">
                  {[
                    ["all", "All"],
                    ["customer", "Customers"],
                    ["admin", "Admins"]
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setRoleFilter(id)}
                      className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] border ${
                        roleFilter === id
                          ? "bg-[#c41e3a] text-[#fff8ee] border-[#c41e3a]"
                          : `${border} hover:border-[#d4af37]`
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {filteredCustomers.length === 0 ? (
                <div className={`border border-dashed p-8 text-center ${border} ${subtleSurface}`}>
                  <p className={`text-xs ${mutedText}`}>No matching accounts found.</p>
                </div>
              ) : (
                <div className={`overflow-x-auto border ${border}`}>
                  <table className="w-full text-left border-collapse min-w-[680px]">
                    <thead className={`text-[10px] uppercase tracking-[0.18em] ${subtleSurface} ${mutedText}`}>
                      <tr className={`border-b ${border}`}>
                        <th className="px-4 py-3.5 font-medium">Name</th>
                        <th className="px-4 py-3.5 font-medium">Role</th>
                        <th className="px-4 py-3.5 font-medium">Email</th>
                        <th className="px-4 py-3.5 font-medium">Orders</th>
                        <th className="px-4 py-3.5 font-medium">Total Spent</th>
                        <th className="px-4 py-3.5 font-medium">Last Activity</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${dark ? "divide-[#3e1e23]" : "divide-[#eddcc0]"}`}>
                      {filteredCustomers.map((customer) => (
                        <tr key={customer.key} className={dark ? "hover:bg-[#2b1117]" : "hover:bg-[#fbf1f3]"}>
                          <td className="px-4 py-3.5 text-sm font-medium">{customer.name}</td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-block border px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                                customer.role === "admin"
                                  ? dark
                                    ? "border-[#d4af37]/50 bg-[#d4af37]/15 text-[#ebd27c]"
                                    : "border-[#c41e3a]/40 bg-[#c41e3a]/10 text-[#c41e3a]"
                                  : statusBadgeClass("default", dark)
                              }`}
                            >
                              {customer.role}
                            </span>
                          </td>
                          <td className={`px-4 py-3.5 text-xs ${mutedText}`}>{customer.email}</td>
                          <td className="px-4 py-3.5 text-sm">{customer.orderCount}</td>
                          <td className="px-4 py-3.5 text-sm font-semibold">
                            {money(customer.totalSpent)}
                          </td>
                          <td className={`px-4 py-3.5 text-xs ${mutedText}`}>
                            {customer.lastOrderAt
                              ? formatOrderDate(customer.lastOrderAt)
                              : customer.createdAt
                                ? `Joined ${formatOrderDate(customer.createdAt)}`
                                : "No orders yet"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === "products" && (
          <div className="space-y-9">
            <div className={`border p-5 sm:p-6 ${border} ${subtleSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h3 className="text-2xl" style={{ fontFamily: "Cormorant Garamond, serif" }}>
                  {editingProductId ? "Edit Piece" : "Add New Piece"}
                </h3>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={cancelEditProduct}
                    className={`border px-3.5 py-1.5 text-[11px] uppercase tracking-wider hover:border-[#c41e3a] hover:text-[#c41e3a] ${border}`}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
              <form onSubmit={addJewelry} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {["name", "price", "material", "description"].map((key) => (
                  <label key={key} className="text-[11px] uppercase tracking-[0.16em]">
                    {key}
                    <input
                      required
                      value={adminForm[key]}
                      onChange={(e) => setAdminForm({ ...adminForm, [key]: e.target.value })}
                      type={key === "price" ? "number" : "text"}
                      className={`mt-2 ${inputClass}`}
                    />
                  </label>
                ))}
                <label className="text-[11px] uppercase tracking-[0.16em]">
                  Category
                  <select
                    required
                    value={selectedAdminCategory}
                    onChange={(e) => setAdminForm({ ...adminForm, category: e.target.value })}
                    className={`mt-2 ${inputClass}`}
                  >
                    {selectableCategories.length === 0 ? (
                      <option value="" disabled className={dark ? "bg-[#200c11]" : "bg-white"}>
                        No categories available
                      </option>
                    ) : (
                      selectableCategories.map((c) => (
                        <option key={c} value={c} className={dark ? "bg-[#200c11]" : "bg-white"}>
                          {c}
                        </option>
                      ))
                    )}
                  </select>
                </label>
                <label className="text-[11px] uppercase tracking-[0.16em]">
                  {editingProductId ? "Replace Image (optional)" : "Upload Image"}
                  <input
                    required={!editingProductId}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      setImageFile(file || null);
                      setImagePreview(file ? URL.createObjectURL(file) : (editingProductId ? adminForm.image : ""));
                    }}
                    className={`mt-2 w-full border px-3 py-2 text-xs bg-transparent file:bg-[#c41e3a] file:text-[#fff8ee] file:border-0 file:px-3.5 file:py-1.5 file:mr-3 file:cursor-pointer ${border}`}
                  />
                </label>
                {imagePreview && (
                  <img
                    src={imagePreview}
                    alt="Product preview"
                    className={`w-full h-36 object-cover border ${border}`}
                  />
                )}
                <button
                  disabled={selectableCategories.length === 0}
                  className="inline-flex items-center justify-center gap-2 btn-metallic-gold py-3 px-6 text-xs uppercase tracking-[0.16em] font-medium self-end disabled:opacity-60"
                >
                  {editingProductId ? <Pencil size={14} /> : <Plus size={14} />}
                  {editingProductId ? "Save Changes" : "Add Jewelry"}
                </button>
              </form>
            </div>

            <div>
              <h3 className="text-2xl mb-4" style={{ fontFamily: "Cormorant Garamond, serif" }}>
                Catalog Inventory ({products.length})
              </h3>
              <div className="space-y-2.5">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className={`flex flex-wrap sm:flex-nowrap items-center gap-4 border p-3.5 ${
                      String(editingProductId) === String(product.id)
                        ? "border-[#d4af37] ring-1 ring-[#d4af37]/40"
                        : border
                    }`}
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-14 h-14 object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-[160px]">
                      <p className="font-medium text-sm">{product.name}</p>
                      <span className={`inline-block mt-1 text-[10px] uppercase tracking-wider ${dark ? "text-[#ebd27c]" : "text-[#a67c1a]"}`}>
                        {product.category}
                      </span>
                    </div>
                    <span className="text-sm font-semibold">{money(product.price)}</span>
                    <button
                      type="button"
                      onClick={() => startEditProduct(product)}
                      className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] uppercase tracking-wider hover:border-[#d4af37] hover:text-[#c41e3a] transition-colors ${border}`}
                    >
                      <Pencil size={13} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => removeJewelry(product.id)}
                      className="inline-flex items-center gap-1.5 text-red-500 border border-red-500/70 hover:bg-red-500 hover:text-white px-3 py-1.5 text-[11px] uppercase tracking-wider transition-colors"
                    >
                      <Trash2 size={13} />
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CATEGORIES TAB */}
        {activeTab === "categories" && (
          <div className="space-y-7">
            <div className={`border p-5 sm:p-6 ${border} ${subtleSurface}`}>
              <h3 className="text-2xl mb-2" style={{ fontFamily: "Cormorant Garamond, serif" }}>
                Manage Categories
              </h3>
              <p className={`text-xs mb-5 ${mutedText}`}>
                Changes update the product category dropdown, navigation links, and collection filter pills immediately.
              </p>
              <form onSubmit={addCategory} className="grid sm:grid-cols-[1fr_auto] gap-3">
                <input
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="New collection category (e.g. Bangles, Bridal Sets)"
                  disabled={categoryBusy}
                  className={`${inputClass} disabled:opacity-60`}
                />
                <button
                  type="submit"
                  disabled={categoryBusy}
                  className="inline-flex items-center justify-center gap-2 btn-metallic-gold px-6 py-2.5 text-xs uppercase tracking-[0.16em] font-medium disabled:opacity-60"
                >
                  <Plus size={14} />
                  {categoryBusy ? "Saving…" : "Create Category"}
                </button>
              </form>
            </div>

            {selectableCategories.length === 0 ? (
              <div className={`border border-dashed p-10 text-center ${border} ${subtleSurface}`}>
                <p className="text-sm font-medium">No categories yet</p>
                <p className={`text-xs mt-1 ${mutedText}`}>
                  Create a category above to start adding jewelry.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {selectableCategories.map((cat) => {
                  const count = categoryCounts.get(cat) || 0;
                  return (
                    <div
                      key={cat}
                      className={`flex items-center justify-between gap-3 border p-4 ${border}`}
                    >
                      <div>
                        <p className="font-medium text-sm">{cat}</p>
                        <p className={`text-xs mt-0.5 ${mutedText}`}>
                          {count} {count === 1 ? "piece" : "pieces"}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={categoryBusy}
                        onClick={() => deleteCategory(cat)}
                        className="inline-flex items-center gap-1.5 text-red-500 border border-red-500/50 hover:bg-red-500 hover:text-white px-2.5 py-1.5 text-[10px] uppercase tracking-wider disabled:opacity-40 transition-colors"
                        title={`Delete ${cat}`}
                        aria-label={`Delete ${cat}`}
                      >
                        <Trash2 size={12} />
                        Delete
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {uncategorizedCount > 0 && (
              <p className={`text-xs ${mutedText}`}>
                Note: {uncategorizedCount} {uncategorizedCount === 1 ? "piece is" : "pieces are"} currently
                marked as <b className="font-medium">Uncategorized</b> after previous category deletions.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
