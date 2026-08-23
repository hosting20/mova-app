import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

// ==========================================
// Constants
// ==========================================
const STEPS = {
  LOCATION: 'location',
  MENU: 'menu',
  CHECKOUT: 'checkout',
  SUCCESS: 'success',
};

const PAYMENT_METHODS = [
  { key: 'cash', label: 'نقدي', icon: '💵' },
  { key: 'card', label: 'بطاقة ائتمان', icon: '💳' },
  { key: 'mada', label: 'مدى', icon: '🏦' },
  { key: 'apple_pay', label: 'Apple Pay', icon: '🍎' },
];

const STATUS_ICONS = {
  pending: '⏳',
  preparing: '👨‍🍳',
  out_for_delivery: '🛵',
  delivered: '✅',
  cancelled: '❌',
};

const STATUS_LABELS = {
  pending: 'قيد الانتظار',
  preparing: 'جاري التحضير',
  out_for_delivery: 'خرج للتوصيل',
  delivered: 'تم التوصيل',
  cancelled: 'تم الإلغاء',
};

function formatDistance(km) {
  if (km == null) return '';
  if (km < 1) return `${Math.round(km * 1000)} متر`;
  return `${km.toFixed(1)} كم`;
}

// ==========================================
// Header Component
// ==========================================
function StoreHeader({ cartCount, onCartClick, currentStep, onBack }) {
  return (
    <header className="store-header sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {currentStep !== STEPS.LOCATION && (
            <button onClick={onBack} className="text-gray-500 hover:text-gray-700 p-1 -mr-1">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">M</div>
            <span className="text-lg font-bold text-gray-900">MOVA</span>
          </Link>
        </div>

        <button
          onClick={onCartClick}
          className="relative flex items-center gap-2 hover:bg-gray-100 rounded-lg px-3 py-2 transition-colors"
        >
          <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
          </svg>
          <span className="text-sm font-medium text-gray-700 hidden sm:inline">السلة</span>
          {cartCount > 0 && (
            <span className="absolute -top-1 -left-1 w-5 h-5 bg-brand-600 text-white text-xs rounded-full flex items-center justify-center font-bold">
              {cartCount > 99 ? '99+' : cartCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}

// ==========================================
// Step 1: Location Picker
// ==========================================
function LocationStep({ onLocationSet }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [district, setDistrict] = useState('');
  const [gpsCoords, setGpsCoords] = useState(null);
  const [gpsConfirmed, setGpsConfirmed] = useState(false);

  const requestGPS = () => {
    if (!navigator.geolocation) {
      setError('متصفحك لا يدعم تحديد الموقع الجغرافي');
      return;
    }
    setLoading(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setGpsCoords({ lat: latitude, lon: longitude });
        setGpsConfirmed(true);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        if (err.code === 1) {
          setError('تم رفض إذن الموقع. يرجى تفعيل خدمات الموقع من إعدادات المتصفح');
        } else if (err.code === 2) {
          setError('تعذر تحديد موقعك بالدقة. حاول مرة أخرى أو أدخل المنطقة يدوياً');
        } else {
          setError('انتهت مهلة تحديد الموقع. حاول مرة أخرى');
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  };

  const handleSubmit = () => {
    if (!canProceed) return;
    onLocationSet({
      lat: gpsCoords.lat,
      lon: gpsCoords.lon,
      district: district.trim(),
    });
  };

  const canProceed = gpsConfirmed && district.trim().length > 0;

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full space-y-8 animate-fade-in">
        {/* Hero */}
        <div className="text-center space-y-4">
          <div className="text-7xl">🍽️</div>
          <h1 className="text-3xl font-extrabold text-gray-900">مرحباً بك في MOVA</h1>
          <p className="text-gray-400 text-base">اطلب وجبتك المفضلة وتوصيل سريع ل上门</p>
        </div>

        {/* GPS Section */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            <span className="text-xl">📍</span>
            تحديد موقع التوصيل
          </h2>

          {/* GPS Button */}
          <button
            onClick={requestGPS}
            disabled={loading}
            className="store-btn-primary w-full text-base py-3.5 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                جاري تحديد موقعك...
              </>
            ) : gpsConfirmed ? (
              <>
                <span className="text-green-500">✓</span>
                تم تحديد موقعك بنجاح
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                تحديد موقع التوصيل الحالي تلقائياً
              </>
            )}
          </button>

          {/* Hidden coordinates display */}
          {gpsCoords && (
            <div className="bg-green-50 border border-green-100 rounded-lg px-4 py-2.5 text-sm text-green-700 flex items-center gap-2">
              <span>✅</span>
              <div className="flex-1">
                <p className="font-medium">تم تحديد الموقع بنجاح</p>
                <p className="text-xs text-green-600 font-mono mt-0.5">
                  خط العرض: {gpsCoords.lat.toFixed(6)} | خط الطول: {gpsCoords.lon.toFixed(6)}
                </p>
              </div>
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="bg-red-50 border border-red-100 rounded-lg px-4 py-2.5 text-sm text-red-700 flex items-center gap-2">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200" /></div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-gray-400">بيانات المنطقة</span>
            </div>
          </div>

          {/* District input */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">اسم الحي / المنطقة</label>
            <input
              type="text"
              placeholder="مثال: حي النزهة، الرياض"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="store-input"
              autoFocus
            />
          </div>

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={!canProceed}
            className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${
              canProceed
                ? 'store-btn-primary'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            التابع إلى القائمة
          </button>
          {!gpsConfirmed && (
            <p className="text-xs text-gray-400 text-center">
              يرجى الضغط على زر تحديد الموقع أعلاه للمتابعة
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// Step 2: Menu Grid (Products & Categories)
// ==========================================
function MenuStep({ categories, products, cart, onAddToCart, onRemoveFromCart, onOpenCart }) {
  const [activeCategory, setActiveCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = products.filter(p => {
    const matchesCategory = activeCategory ? p.category_id === activeCategory : true;
    const matchesSearch = !searchQuery || p.name.includes(searchQuery);
    return matchesCategory && matchesSearch;
  });

  const cartTotal = Object.entries(cart).reduce((sum, [pid, qty]) => {
    const product = products.find(p => p.id === parseInt(pid));
    return sum + (product ? product.price * qty : 0);
  }, 0);
  const cartCount = Object.values(cart).reduce((s, qty) => s + qty, 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Section title */}
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-gray-900">اختر وجبتك</h2>
        <p className="text-sm text-gray-400">تصفح القائمة واختر ما يناسبك</p>
      </div>

      {/* Search */}
      <div className="relative">
        <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          placeholder="ابحث عن منتج..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="store-input pr-10"
        />
      </div>

      {/* Category pills */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide">
        <button
          onClick={() => setActiveCategory(null)}
          className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-all shrink-0 ${
            !activeCategory
              ? 'bg-brand-600 text-white shadow-md shadow-brand-200'
              : 'bg-white text-gray-600 border border-gray-200 hover:border-brand-300'
          }`}
        >
          الكل ({products.length})
        </button>
        {categories.map(cat => {
          const count = products.filter(p => p.category_id === cat.id).length;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-all shrink-0 ${
                activeCategory === cat.id
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-200'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-brand-300'
              }`}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Products grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProducts.map(product => {
          const qty = cart[product.id] || 0;
          return (
            <div key={product.id} className="store-product-card">
              {/* Image placeholder */}
              <div className="h-36 bg-gradient-to-br from-brand-50 via-brand-100 to-blue-50 flex items-center justify-center text-5xl relative">
                {product.image_url || '🍔'}
                {product.category_name && (
                  <span className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-xs font-medium text-brand-700 px-2 py-1 rounded-full">
                    {product.category_name}
                  </span>
                )}
              </div>

              {/* Info */}
              <div className="p-4 space-y-3">
                <div>
                  <h3 className="font-bold text-gray-900 text-base">{product.name}</h3>
                  {product.description && (
                    <p className="text-xs text-gray-400 mt-1 line-clamp-2">{product.description}</p>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-lg font-extrabold text-brand-700">{product.price} ر.س</span>

                  {qty === 0 ? (
                    <button
                      onClick={() => onAddToCart(product.id)}
                      className="store-add-btn"
                    >
                      أضف للسلة
                      <span className="text-lg">+</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 store-qty-controls">
                      <button onClick={() => onRemoveFromCart(product.id)} className="store-qty-btn store-qty-minus">−</button>
                      <span className="w-7 text-center font-bold text-sm">{qty}</span>
                      <button onClick={() => onAddToCart(product.id)} className="store-qty-btn store-qty-plus">+</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-16 space-y-3">
          <div className="text-5xl">🔍</div>
          <p className="text-gray-400">لا توجد منتجات تطابق البحث</p>
        </div>
      )}

      {/* Floating cart bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 p-4 sm:p-6">
          <div className="max-w-md mx-auto store-floating-cart animate-slide-up">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <p className="text-sm text-gray-500">{cartCount} منتج في السلة</p>
                <p className="text-lg font-bold text-brand-700">{cartTotal} ر.س</p>
              </div>
              <button onClick={onOpenCart} className="store-btn-primary px-8 py-3 text-base">
                مراجعة السلة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// Step 3: Checkout (Cart + Form + Submit)
// ==========================================
function CheckoutStep({ cart, products, district, gpsCoords, onSubmit, onBack, loading }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [payment, setPayment] = useState('cash');
  const [notes, setNotes] = useState('');

  const cartItems = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([pid, qty]) => {
      const p = products.find(x => x.id === parseInt(pid));
      return { product_id: p.id, name: p.name, quantity: qty, price: p.price, subtotal: p.price * qty };
    });
  const total = cartItems.reduce((s, i) => s + i.subtotal, 0);

  const canSubmit = name.trim().length >= 2 && phone.trim().length >= 10 && !loading;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({
      customer_name: name.trim(),
      customer_phone: phone.trim(),
      district,
      payment_method: payment,
      items: cartItems.map(i => ({ product_id: i.product_id, quantity: i.quantity })),
      customer_lat: gpsCoords?.lat,
      customer_lon: gpsCoords?.lon,
    });
  };

  return (
    <div className="max-w-lg mx-auto space-y-5 animate-fade-in">
      {/* Back + title */}
      <div className="space-y-1">
        <button onClick={onBack} className="text-sm text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1">
          <span>→</span> العودة للقائمة
        </button>
        <h2 className="text-xl font-bold text-gray-900">إتمام الطلب</h2>
      </div>

      {/* Cart summary */}
      <div className="store-section">
        <h3 className="font-bold text-sm text-gray-700 mb-3 flex items-center gap-2">
          <span>🛒</span> ملخص الطلب
        </h3>
        <div className="space-y-2">
          {cartItems.map(item => (
            <div key={item.product_id} className="flex items-center justify-between text-sm py-1.5">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 bg-brand-50 text-brand-700 rounded text-xs font-bold flex items-center justify-center">{item.quantity}</span>
                <span className="text-gray-700">{item.name}</span>
              </div>
              <span className="font-medium text-gray-900">{item.subtotal} ر.س</span>
            </div>
          ))}
        </div>
        <div className="border-t border-gray-100 mt-3 pt-3 flex items-center justify-between">
          <span className="text-gray-500 font-medium">الإجمالي</span>
          <span className="text-xl font-extrabold text-brand-700">{total} ر.س</span>
        </div>
      </div>

      {/* Customer info form */}
      <div className="store-section space-y-4">
        <h3 className="font-bold text-sm text-gray-700 flex items-center gap-2">
          <span>👤</span> بيانات التوصيل
        </h3>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">اسم العميل *</label>
            <input
              type="text"
              placeholder="أدخل اسمك الكامل"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="store-input"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">رقم الجوال *</label>
            <input
              type="tel"
              placeholder="05XXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))}
              className="store-input"
              dir="ltr"
              maxLength={10}
            />
          </div>
        </div>

        {/* District display */}
        <div className="bg-gray-50 rounded-lg px-4 py-3 flex items-center gap-2 text-sm">
          <span className="text-lg">📍</span>
          <div className="flex-1">
            <p className="font-medium text-gray-900">{district}</p>
            {gpsCoords && (
              <p className="text-xs text-gray-400 font-mono">
                {gpsCoords.lat.toFixed(4)}, {gpsCoords.lon.toFixed(4)}
              </p>
            )}
          </div>
          <span className="text-green-600 text-xs font-medium">✓ محدد</span>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">ملاحظات (اختياري)</label>
          <textarea
            placeholder="مثال: بدون بصل، اaucupست.getResponse一定是..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="store-input"
            rows={2}
          />
        </div>
      </div>

      {/* Payment methods */}
      <div className="store-section">
        <h3 className="font-bold text-sm text-gray-700 mb-3 flex items-center gap-2">
          <span>💳</span> طريقة الدفع
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {PAYMENT_METHODS.map(pm => (
            <button
              key={pm.key}
              onClick={() => setPayment(pm.key)}
              className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium border-2 transition-all ${
                payment === pm.key
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
              }`}
            >
              <span className="text-lg">{pm.icon}</span>
              <span>{pm.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Submit button */}
      <button
        onClick={handleSubmit}
        disabled={!canSubmit}
        className={`w-full py-4 rounded-xl font-bold text-base transition-all ${
          canSubmit ? 'store-btn-primary text-base' : 'bg-gray-100 text-gray-400 cursor-not-allowed'
        }`}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            جاري إرسال الطلب...
          </span>
        ) : (
          `تأكيد وإرسال الطلب — ${total} ر.س`
        )}
      </button>
    </div>
  );
}

// ==========================================
// Step 4: Success / Order Tracking
// ==========================================
function SuccessStep({ order, onNewOrder }) {
  if (!order) return null;

  const statusFlow = [
    { key: 'pending', label: 'قيد الانتظار', icon: '⏳' },
    { key: 'preparing', label: 'جاري التحضير', icon: '👨‍🍳' },
    { key: 'out_for_delivery', label: 'خرج للتوصيل', icon: '🛵' },
    { key: 'delivered', label: 'تم التوصيل', icon: '✅' },
  ];
  const currentIdx = statusFlow.findIndex(s => s.key === order.status);

  return (
    <div className="max-w-lg mx-auto space-y-6 animate-fade-in text-center py-8">
      {/* Success animation */}
      <div className="success-checkmark">
        <div className="text-7xl mb-2">🎉</div>
      </div>
      <h2 className="text-2xl font-extrabold text-gray-900">تم استلام طلبك بنجاح!</h2>
      <p className="text-gray-400">جاري تحضير وجبتك...</p>

      {/* Order card */}
      <div className="store-section text-right space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">رقم الطلب</span>
          <span className="text-lg font-extrabold text-brand-700 font-mono">{order.order_number}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">الفرع المسؤول</span>
          <span className="font-bold text-gray-900">{order.branch?.name || '—'}</span>
        </div>
        {order.distance_km != null && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">المسافة</span>
            <span className="font-bold text-gray-900">{formatDistance(order.distance_km)}</span>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">طريقة الدفع</span>
          <span className="font-bold text-gray-900">
            {PAYMENT_METHODS.find(p => p.key === order.payment_method)?.label || order.payment_method}
          </span>
        </div>
        <div className="border-t border-gray-100 pt-3 flex items-center justify-between">
          <span className="text-gray-500">الإجمالي</span>
          <span className="text-2xl font-extrabold text-brand-700">{order.total_price} ر.س</span>
        </div>
      </div>

      {/* Status tracker */}
      {order.status !== 'cancelled' && (
        <div className="store-section text-right">
          <h3 className="font-bold text-sm text-gray-700 mb-4">حالة الطلب</h3>
          <div className="space-y-0">
            {statusFlow.map((s, i) => {
              const isActive = i <= currentIdx;
              const isCurrent = i === currentIdx;
              return (
                <div key={s.key} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm transition-all ${
                      isActive ? 'bg-brand-600 text-white shadow-md shadow-brand-200' : 'bg-gray-100 text-gray-400'
                    } ${isCurrent ? 'ring-4 ring-brand-100' : ''}`}>
                      {s.icon}
                    </div>
                    {i < statusFlow.length - 1 && (
                      <div className={`w-0.5 h-8 ${i < currentIdx ? 'bg-brand-600' : 'bg-gray-100'}`} />
                    )}
                  </div>
                  <div className={`pt-2 text-sm ${isCurrent ? 'font-bold text-brand-700' : isActive ? 'font-medium text-gray-900' : 'text-gray-400'}`}>
                    {s.label}
                    {isCurrent && <span className="mr-2 text-xs bg-brand-100 text-brand-700 px-2 py-0.5 rounded-full">الحالية</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {order.status === 'cancelled' && (
        <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-red-700">
          <p className="font-bold">تم إلغاء الطلب</p>
        </div>
      )}

      <button onClick={onNewOrder} className="store-btn-primary w-full py-3.5 text-base">
        طلب جديد
      </button>
    </div>
  );
}

// ==========================================
// Main CustomerStore Component
// ==========================================
export default function CustomerStore() {
  const [step, setStep] = useState(STEPS.LOCATION);
  const [location, setLocation] = useState({ lat: null, lon: null, district: '' });
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({});
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cartOpen, setCartOpen] = useState(false);

  // Fetch menu data
  const fetchMenu = useCallback(async () => {
    try {
      const [cats, prods] = await Promise.all([api.get('/categories'), api.get('/products')]);
      setCategories(cats);
      setProducts(prods.filter(p => p.status === 'available'));
    } catch {
      setError('فشل في تحميل القائمة. تحقق من اتصال الخادم');
    }
  }, []);

  // Cart actions
  const addToCart = (productId) => setCart(c => ({ ...c, [productId]: (c[productId] || 0) + 1 }));
  const removeFromCart = (productId) => setCart(c => {
    const next = { ...c };
    if (next[productId] > 1) next[productId]--;
    else delete next[productId];
    return next;
  });
  const clearCart = () => setCart({});

  const cartCount = Object.values(cart).reduce((s, qty) => s + qty, 0);
  const cartTotal = Object.entries(cart).reduce((sum, [pid, qty]) => {
    const p = products.find(x => x.id === parseInt(pid));
    return sum + (p ? p.price * qty : 0);
  }, 0);

  // Handlers
  const handleLocationSet = (loc) => {
    setLocation(loc);
    setStep(STEPS.MENU);
    fetchMenu();
  };

  const handleOpenCart = () => {
    if (cartCount === 0) return;
    setStep(STEPS.CHECKOUT);
  };

  const handleSubmitOrder = async (payload) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/orders', payload);
      setOrder(res.order);
      setStep(STEPS.SUCCESS);
    } catch (err) {
      setError(err.error || 'فشل إرسال الطلب. حاول مرة أخرى');
    } finally {
      setLoading(false);
    }
  };

  const handleNewOrder = () => {
    setCart({});
    setOrder(null);
    setStep(STEPS.MENU);
  };

  const handleBack = () => {
    if (step === STEPS.MENU) setStep(STEPS.LOCATION);
    else if (step === STEPS.CHECKOUT) setStep(STEPS.MENU);
    else if (step === STEPS.SUCCESS) setStep(STEPS.MENU);
  };

  return (
    <div className="min-h-screen bg-gray-50 font-arabic" dir="rtl">
      <StoreHeader
        cartCount={cartCount}
        onCartClick={handleOpenCart}
        currentStep={step}
        onBack={step === STEPS.LOCATION ? null : handleBack}
      />

      {/* Global error toast */}
      {error && (
        <div className="max-w-6xl mx-auto px-4 mt-3">
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-2">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
            <button onClick={() => setError('')} className="text-red-400 hover:text-red-600 p-1">✕</button>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 py-4">
        {step === STEPS.LOCATION && <LocationStep onLocationSet={handleLocationSet} />}
        {step === STEPS.MENU && (
          <MenuStep
            categories={categories}
            products={products}
            cart={cart}
            onAddToCart={addToCart}
            onRemoveFromCart={removeFromCart}
            onOpenCart={handleOpenCart}
          />
        )}
        {step === STEPS.CHECKOUT && (
          <CheckoutStep
            cart={cart}
            products={products}
            district={location.district}
            gpsCoords={location.lat != null ? location : null}
            onSubmit={handleSubmitOrder}
            onBack={() => setStep(STEPS.MENU)}
            loading={loading}
          />
        )}
        {step === STEPS.SUCCESS && <SuccessStep order={order} onNewOrder={handleNewOrder} />}
      </div>
    </div>
  );
}
