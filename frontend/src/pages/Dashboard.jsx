import React, { useState, useEffect, useCallback } from 'react';
import api from '../api';

export default function Dashboard() {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [stats, setStats] = useState({
    todayOrders: 0,
    todaySales: 0,
    openOrders: 0,
    totalSales: 0,
    totalOrders: 0,
    avgOrder: 0,
  });
  const [topItems, setTopItems] = useState([]);
  const [districtStats, setDistrictStats] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;

      const orders = await api.get('/orders', { params });

      const today = new Date().toISOString().split('T')[0];
      const todayOrdersList = orders.filter((o) => o.created_at && o.created_at.startsWith(today));

      const totalSales = orders.reduce((s, o) => s + (o.total_price || 0), 0);
      const openOrders = orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled');
      const todaySales = todayOrdersList.reduce((s, o) => s + (o.total_price || 0), 0);

      setStats({
        todayOrders: todayOrdersList.length,
        todaySales,
        openOrders: openOrders.length,
        totalSales,
        totalOrders: orders.length,
        avgOrder: orders.length > 0 ? totalSales / orders.length : 0,
      });

      // Top selling items
      const itemMap = {};
      orders.forEach((order) => {
        (order.items || []).forEach((item) => {
          const key = item.product_name || `منتج #${item.product_id}`;
          if (!itemMap[key]) itemMap[key] = { name: key, qty: 0, value: 0 };
          itemMap[key].qty += item.quantity;
          itemMap[key].value += item.price * item.quantity;
        });
      });
      setTopItems(Object.values(itemMap).sort((a, b) => b.qty - a.qty));

      // District distribution
      const distMap = {};
      orders.forEach((order) => {
        const d = order.district || 'غير محدد';
        if (!distMap[d]) distMap[d] = { district: d, count: 0, total: 0 };
        distMap[d].count += 1;
        distMap[d].total += order.total_price || 0;
      });
      setDistrictStats(Object.values(distMap).sort((a, b) => b.count - a.count));
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleFilter = () => {
    fetchDashboard();
  };

  return (
    <div className="space-y-6">
      {/* Page title */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">لوحة التحكم</h1>
        <p className="text-sm text-gray-500 mt-1">نظرة عامة على أداء المبيعات والطلبات</p>
      </div>

      {/* Date filter bar */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs font-medium text-gray-500 mb-1">من تاريخ</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs font-medium text-gray-500 mb-1">إلى تاريخ</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="input-field"
            />
          </div>
          <button onClick={handleFilter} className="btn-primary">
            تطبيق
          </button>
        </div>
      </div>

      {/* Quick stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="text-sm text-gray-500 mb-1">طلبات اليوم</p>
          <p className="text-3xl font-bold text-brand-600">{stats.todayOrders}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-gray-500 mb-1">مبيعات اليوم</p>
          <p className="text-3xl font-bold text-emerald-600">{stats.todaySales.toLocaleString()} ر.س</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-gray-500 mb-1">الطلبات المفتوحة</p>
          <p className="text-3xl font-bold text-amber-600">{stats.openOrders}</p>
        </div>
      </div>

      {/* Main stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="stat-card bg-brand-50 border-brand-100">
          <p className="text-sm text-brand-600 mb-1">إجمالي المبيعات</p>
          <p className="text-2xl font-bold text-brand-700">{stats.totalSales.toLocaleString()} ر.س</p>
        </div>
        <div className="stat-card bg-brand-50 border-brand-100">
          <p className="text-sm text-brand-600 mb-1">عدد الطلبات الإجمالي</p>
          <p className="text-2xl font-bold text-brand-700">{stats.totalOrders}</p>
        </div>
        <div className="stat-card bg-brand-50 border-brand-100">
          <p className="text-sm text-brand-600 mb-1">متوسط قيمة الطلب</p>
          <p className="text-2xl font-bold text-brand-700">{stats.avgOrder.toFixed(2)} ر.س</p>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="text-center py-8 text-gray-400">
          <div className="inline-block w-6 h-6 border-2 border-brand-400 border-t-transparent rounded-full animate-spin mb-2"></div>
          <p className="text-sm">جاري تحميل البيانات...</p>
        </div>
      )}

      {/* Tables row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Top selling items */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-900">الأصناف الأكثر مبيعاً</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-header">
                  <th className="px-6 py-3 text-right">الصنف</th>
                  <th className="px-6 py-3 text-right">الكمية</th>
                  <th className="px-6 py-3 text-right">القيمة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {topItems.length === 0 && !loading && (
                  <tr>
                    <td colSpan={3} className="px-6 py-8 text-center text-gray-400">لا توجد بيانات بعد</td>
                  </tr>
                )}
                {topItems.map((item, i) => (
                  <tr key={i} className="table-row">
                    <td className="px-6 py-3 font-medium">{item.name}</td>
                    <td className="px-6 py-3">{item.qty}</td>
                    <td className="px-6 py-3 text-emerald-600 font-semibold">{item.value.toFixed(2)} ر.س</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* District distribution */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-900">توزيع الطلبات على الأحياء</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-header">
                  <th className="px-6 py-3 text-right">الحي</th>
                  <th className="px-6 py-3 text-right">عدد الطلبات</th>
                  <th className="px-6 py-3 text-right">الإجمالي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {districtStats.length === 0 && !loading && (
                  <tr>
                    <td colSpan={3} className="px-6 py-8 text-center text-gray-400">لا توجد بيانات بعد</td>
                  </tr>
                )}
                {districtStats.map((d, i) => (
                  <tr key={i} className="table-row">
                    <td className="px-6 py-3 font-medium">{d.district}</td>
                    <td className="px-6 py-3">{d.count}</td>
                    <td className="px-6 py-3 text-emerald-600 font-semibold">{d.total.toFixed(2)} ر.س</td>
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
