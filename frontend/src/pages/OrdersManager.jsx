import React, { useState, useEffect, useCallback } from 'react';
import api from '../api';

const STATUS_MAP = {
  pending: { label: 'مرسل', color: 'bg-blue-100 text-blue-700' },
  preparing: { label: 'قيد التجهيز', color: 'bg-amber-100 text-amber-700' },
  out_for_delivery: { label: 'في الطريق', color: 'bg-purple-100 text-purple-700' },
  delivered: { label: 'تم التوصيل', color: 'bg-emerald-100 text-emerald-700' },
  cancelled: { label: 'ملغي', color: 'bg-red-100 text-red-700' },
};

const STATUS_FLOW = ['pending', 'preparing', 'out_for_delivery', 'delivered'];

export default function OrdersManager() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      const params = {};
      if (filter) params.status = filter;
      const data = await api.get('/orders', { params });
      setOrders(data);
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 15000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  const updateStatus = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    try {
      await api.put(`/orders/${orderId}/status`, { status: newStatus });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
    } catch (err) {
      console.error('Error updating status:', err);
      alert('فشل تحديث الحالة');
    } finally {
      setUpdatingId(null);
    }
  };

  const getNextStatus = (current) => {
    const idx = STATUS_FLOW.indexOf(current);
    if (idx >= 0 && idx < STATUS_FLOW.length - 1) return STATUS_FLOW[idx + 1];
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">الطلبات الحية</h1>
          <p className="text-sm text-gray-500 mt-1">إدارة وتتبع الطلبات الواردة</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-gray-400">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
            تحديث تلقائي كل 15 ثانية
          </span>
          <button onClick={fetchOrders} className="btn-secondary text-sm">
            🔄 تحديث
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilter('')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            filter === '' ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          الكل ({orders.length})
        </button>
        {Object.entries(STATUS_MAP).map(([key, val]) => {
          const count = orders.filter((o) => o.status === key).length;
          return (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === key ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {val.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Loading */}
      {loading && (
        <div className="text-center py-8 text-gray-400">
          <div className="inline-block w-6 h-6 border-2 border-brand-400 border-t-transparent rounded-full animate-spin mb-2"></div>
          <p className="text-sm">جاري تحميل الطلبات...</p>
        </div>
      )}

      {/* Orders table */}
      {!loading && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-header">
                  <th className="px-4 py-3 text-right">رقم الطلب</th>
                  <th className="px-4 py-3 text-right">اسم العميل</th>
                  <th className="px-4 py-3 text-right">الجوال</th>
                  <th className="px-4 py-3 text-right">الحي</th>
                  <th className="px-4 py-3 text-right">الفرع</th>
                  <th className="px-4 py-3 text-right">المبلغ</th>
                  <th className="px-4 py-3 text-right">الدفع</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                  <th className="px-4 py-3 text-right">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center text-gray-400">
                      لا توجد طلبات حالياً
                    </td>
                  </tr>
                )}
                {orders.map((order) => {
                  const next = getNextStatus(order.status);
                  const st = STATUS_MAP[order.status] || STATUS_MAP.pending;
                  const paymentLabel = order.payment_method === 'card' ? '💳 بطاقة' : '💵 نقدي';

                  return (
                    <tr key={order.id} className="table-row">
                      <td className="px-4 py-3 font-mono font-semibold text-brand-600">
                        {order.order_number}
                      </td>
                      <td className="px-4 py-3 font-medium">{order.customer_name}</td>
                      <td className="px-4 py-3" dir="ltr">{order.customer_phone}</td>
                      <td className="px-4 py-3">{order.district || '—'}</td>
                      <td className="px-4 py-3">{order.branch_name || '—'}</td>
                      <td className="px-4 py-3 font-semibold text-emerald-600">
                        {order.total_price?.toFixed(2)} ر.س
                      </td>
                      <td className="px-4 py-3">{paymentLabel}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${st.color}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {next ? (
                          <div className="flex gap-1">
                            <button
                              onClick={() => updateStatus(order.id, next)}
                              disabled={updatingId === order.id}
                              className="btn-success disabled:opacity-50"
                            >
                              {updatingId === order.id ? '...' : STATUS_MAP[next].label}
                            </button>
                            {order.status !== 'cancelled' && order.status !== 'delivered' && (
                              <button
                                onClick={() => updateStatus(order.id, 'cancelled')}
                                disabled={updatingId === order.id}
                                className="btn-danger disabled:opacity-50"
                              >
                                إلغاء
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
