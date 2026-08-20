import React, { useState, useEffect } from 'react';
import api from '../api';

const EMPTY_FORM = {
  name: '',
  phone: '',
  driver_phone: '',
  latitude: '',
  longitude: '',
  status: 'active',
};

export default function BranchesManager() {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchBranches();
  }, []);

  const fetchBranches = async () => {
    try {
      const data = await api.get('/branches');
      setBranches(data);
    } catch (err) {
      console.error('Error fetching branches:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert('المتصفح لا يدعم تحديد الموقع');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setGpsLoading(false);
      },
      (err) => {
        alert('تعذر تحديد الموقع: ' + err.message);
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.latitude || !form.longitude) {
      alert('اسم الفرع والإحداثيات مطلوبة');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        latitude: parseFloat(form.latitude),
        longitude: parseFloat(form.longitude),
      };
      if (editingId) {
        await api.put(`/branches/${editingId}`, payload);
      } else {
        await api.post('/branches', payload);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      fetchBranches();
    } catch (err) {
      alert('حدث خطأ: ' + (err.error || err.message || ''));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (branch) => {
    setEditingId(branch.id);
    setForm({
      name: branch.name,
      phone: branch.phone || '',
      driver_phone: branch.driver_phone || '',
      latitude: String(branch.latitude),
      longitude: String(branch.longitude),
      status: branch.status || 'active',
    });
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const toggleStatus = async (branch) => {
    const newStatus = branch.status === 'active' ? 'disabled' : 'active';
    try {
      await api.put(`/branches/${branch.id}`, { status: newStatus });
      fetchBranches();
    } catch (err) {
      alert('فشل تحديث الحالة');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">إدارة الفروع</h1>
          <p className="text-sm text-gray-500 mt-1">إضافة وتعديل وتفعيل فروع التوصيل</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditingId(null); setForm(EMPTY_FORM); }}
          className="btn-primary"
        >
          + إضافة فرع جديد
        </button>
      </div>

      {/* Add/Edit form */}
      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-gray-900 mb-4">
            {editingId ? 'تعديل الفرع' : 'إضافة فرع جديد'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">اسم الفرع *</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="مثال: فرع أجا"
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">جوال الفرع</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="05XXXXXXXX"
                  className="input-field"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">جوال السائق</label>
                <input
                  name="driver_phone"
                  value={form.driver_phone}
                  onChange={handleChange}
                  placeholder="05XXXXXXXX"
                  className="input-field"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">خط الطول (Longitude) *</label>
                <input
                  name="longitude"
                  value={form.longitude}
                  onChange={handleChange}
                  placeholder="46.6753"
                  className="input-field"
                  dir="ltr"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">خط العرض (Latitude) *</label>
                <input
                  name="latitude"
                  value={form.latitude}
                  onChange={handleChange}
                  placeholder="24.7136"
                  className="input-field"
                  dir="ltr"
                  required
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleGetLocation}
                  disabled={gpsLoading}
                  className="w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-medium py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 border border-emerald-200 disabled:opacity-60"
                >
                  {gpsLoading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></span>
                      جاري التحديد...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      استخدم موقعي الحالي
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">
                {saving ? 'جاري الحفظ...' : editingId ? 'تحديث الفرع' : 'إضافة الفرع'}
              </button>
              <button type="button" onClick={handleCancel} className="btn-secondary">
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="text-center py-8 text-gray-400">
          <div className="inline-block w-6 h-6 border-2 border-brand-400 border-t-transparent rounded-full animate-spin mb-2"></div>
          <p className="text-sm">جاري تحميل الفروع...</p>
        </div>
      )}

      {/* Branches table */}
      {!loading && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="table-header">
                  <th className="px-4 py-3 text-right">#</th>
                  <th className="px-4 py-3 text-right">اسم الفرع</th>
                  <th className="px-4 py-3 text-right">جوال الفرع</th>
                  <th className="px-4 py-3 text-right">جوال السائق</th>
                  <th className="px-4 py-3 text-right">الإحداثيات</th>
                  <th className="px-4 py-3 text-right">الحالة</th>
                  <th className="px-4 py-3 text-right">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {branches.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                      لا توجد فروع بعد. أضف فرعك الأول!
                    </td>
                  </tr>
                )}
                {branches.map((branch, i) => (
                  <tr key={branch.id} className="table-row">
                    <td className="px-4 py-3 text-gray-400">{i + 1}</td>
                    <td className="px-4 py-3 font-semibold">{branch.name}</td>
                    <td className="px-4 py-3" dir="ltr">{branch.phone || '—'}</td>
                    <td className="px-4 py-3" dir="ltr">{branch.driver_phone || '—'}</td>
                    <td className="px-4 py-3 text-xs text-gray-500 font-mono" dir="ltr">
                      {branch.latitude}, {branch.longitude}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                          branch.status === 'active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                        onClick={() => toggleStatus(branch)}
                        title="انقر للتبديل"
                      >
                        {branch.status === 'active' ? 'مفعل' : 'معطل'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleEdit(branch)}
                        className="text-brand-600 hover:text-brand-800 text-sm font-medium ml-2"
                      >
                        تعديل
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
