import React, { useState, useEffect, useCallback } from 'react';
import api from '../api';

const STEPS = { LOCATION: 'location', MENU: 'menu', CART: 'cart', CHECKOUT: 'checkout', TRACKING: 'tracking' };

const PAYMENT_LABELS = { cash: 'نقدي', card: 'بطاقة ائتمان', mada: 'مدى', apple_pay: 'Apple Pay' };

function getDistanceLabel(km) {
  if (km < 1) return `${Math.round(km * 1000)} م`;
  return `${km.toFixed(1)} كم`;
}

// ==========================================
// Location Step
// ==========================================
function LocationStep({ onDetect, onSelectDistrict, district }) {
  const [loading, setLoading] = useState(false);
  const [manualDistrict, setManualDistrict] = useState(district || '');

  const handleGPS = () => {
    if (!navigator.geolocation) return alert('المتصفح لا يدعم تحديد الموقع');
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLoading(false);
        onDetect(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setLoading(false);
        alert('تعذر تحديد الموقع. يرجى إدخال المنطقة يدوياً');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <div className="max-w-md w-full text-center space-y-8 px-4">
        <div className="text-6xl mb-4">🍽️</div>
        <h2 className="text-2xl font-bold text-gray-900">مرحباً بك في MOVA</h2>
        <p className="text-gray-500">لبدء الطلب، حدد موقعك أولاً</p>

        <button onClick={handleGPS} disabled={loading} className="btn-primary w-full text-base py-3">
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
              جاري تحديد الموقع...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">📍 استخدام موقعي الحالي</span>
          )}
        </button>

        <div className="relative">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200" /></div>
          <div className="relative flex justify-center text-xs"><span className="bg-gray-50 px-3 text-gray-400">أو</span></div>
        </div>

        <div className="space-y-3">
          <input
            type="text"
            placeholder="اسم المنطقة (مثال: حي النزهة)"
            value={manualDistrict}
            onChange={(e) => setManualDistrict(e.target.value)}
            className="input-field text-center"
          />
          <button
            onClick={() => manualDistrict && onSelectDistrict(manualDistrict)}
            disabled={!manualDistrict}
            className="btn-secondary w-full"
          >
            اختر المنطقة يدوياً
          </button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// Menu Step
// ==========================================
function MenuStep({ categories, products, cart, onAdd, onRemove, onNext, onBack }) {
  const [activeCat, setActiveCat] = useState(null);
  const cartCount = Object.values(cart).reduce((s, qty) => s + qty, 0);

  const filteredProducts = activeCat ? products.filter(p => p.category_id === activeCat) : products;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-gray-500 hover:text-gray-700 flex items-center gap-1">
          <span>→</span> تغيير الموقع
        </button>
        {cartCount > 0 && (
          <button onClick={onNext} className="btn-primary flex items-center gap-2">
            <span className="bg-white/20 rounded-full w-5 h-5 flex items-center justify-center text-xs">{cartCount}</span>
            عرض السلة
          </button>
        )}
      </div>

      {/* Category pills */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        <button
          onClick={() => setActiveCat(null)}
          className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            !activeCat ? 'bg-brand-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300'
          }`}
        >
          الكل
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCat(cat.id)}
            className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              activeCat === cat.id ? 'bg-brand-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Products grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProducts.map(product => {
          const qty = cart[product.id] || 0;
          return (
            <div key={product.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="h-36 bg-gradient-to-br from-brand-50 to-brand-100 flex items-center justify-center text-4xl">
                {product.image_url || '🍔'}
              </div>
              <div className="p-4 space-y-2">
                <h3 className="font-bold text-gray-900">{product.name}</h3>
                {product.description && <p className="text-xs text-gray-400 line-clamp-2">{product.description}</p>}
                <div className="flex items-center justify-between">
                  <span className="text-brand-700 font-bold">{product.price} ر.س</span>
                  {qty === 0 ? (
                    <button onClick={() => onAdd(product.id)} className="bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors">
                      أضف +
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button onClick={() => onRemove(product.id)} className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 font-bold transition-colors">
                        −
                      </button>
                      <span className="w-6 text-center font-bold text-sm">{qty}</span>
                      <button onClick={() => onAdd(product.id)} className="w-8 h-8 rounded-lg bg-brand-600 hover:bg-brand-700 flex items-center justify-center text-white font-bold transition-colors">
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12 text-gray-400">لا توجد منتجات في هذا التصنيف</div>
      )}
    </div>
  );
}

// ==========================================
// Cart Step
// ==========================================
function CartStep({ products, cart, onAdd, onRemove, onClear, onNext, onBack }) {
  const cartItems = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([pid, qty]) => {
      const p = products.find(x => x.id === parseInt(pid));
      return { ...p, qty, subtotal: p.price * qty };
    });
  const total = cartItems.reduce((s, i) => s + i.subtotal, 0);

  if (cartItems.length === 0) {
    return (
      <div className="text-center py-20 space-y-4">
        <div className="text-5xl">🛒</div>
        <p className="text-gray-400 text-lg">السلة فارغة</p>
        <button onClick={onBack} className="btn-secondary">إضافة منتجات</button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <button onClick={onBack} className="text-gray-500 hover:text-gray-700 flex items-center gap-1">
        <span>→</span> العودة للقائمة
      </button>
      <h2 className="text-xl font-bold">سلة الطلبات</h2>

      <div className="space-y-3">
        {cartItems.map(item => (
          <div key={item.id} className="flex items-center gap-4 bg-white rounded-xl border border-gray-100 p-4">
            <div className="text-2xl w-12 h-12 bg-brand-50 rounded-lg flex items-center justify-center shrink-0">
              {item.image_url || '🍔'}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-bold text-sm">{item.name}</h4>
              <p className="text-xs text-gray-400">{item.price} ر.س × {item.qty}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => onRemove(item.id)} className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-sm">−</button>
              <span className="w-5 text-center text-sm font-bold">{item.qty}</span>
              <button onClick={() => onAdd(item.id)} className="w-7 h-7 rounded-lg bg-brand-600 hover:bg-brand-700 flex items-center justify-center text-white text-sm">+</button>
            </div>
            <span className="font-bold text-sm whitespace-nowrap">{item.subtotal} ر.س</span>
          </div>
        ))}
      </div>

      <button onClick={onClear} className="text-red-500 hover:text-red-600 text-sm">🗑️ تفريغ السلة</button>

      <div className="bg-white rounded-xl border border-gray-100 p-4 flex items-center justify-between">
        <span className="text-gray-500">الإجمالي</span>
        <span className="text-xl font-bold text-brand-700">{total} ر.س</span>
      </div>

      <button onClick={onNext} className="btn-primary w-full text-base py-3">إتمام الطلب</button>
    </div>
  );
}

// ==========================================
// Checkout Step
// ==========================================
function CheckoutStep({ cart, products, district, onSubmit, onBack, loading }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [payment, setPayment] = useState('cash');
  const [notes, setNotes] = useState('');

  const cartItems = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([pid, qty]) => {
      const p = products.find(x => x.id === parseInt(pid));
      return { product_id: p.id, quantity: qty, price: p.price, name: p.name };
    });
  const total = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);

  const canSubmit = name.trim() && phone.trim() && phone.length >= 10;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({
      customer_name: name.trim(),
      customer_phone: phone.trim(),
      district: district || '',
      payment_method: payment,
      items: cartItems.map(i => ({ product_id: i.product_id, quantity: i.quantity })),
      notes,
    });
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <button onClick={onBack} className="text-gray-500 hover:text-gray-700 flex items-center gap-1">
        <span>→</span> العودة للسلة
      </button>
      <h2 className="text-xl font-bold">إتمام الطلب</h2>

      {/* Order summary */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-2">
        {cartItems.map(i => (
          <div key={i.product_id} className="flex justify-between text-sm">
            <span className="text-gray-600">{i.name} × {i.quantity}</span>
            <span className="font-medium">{i.price * i.quantity} ر.س</span>
          </div>
        ))}
        <div className="border-t border-gray-100 pt-2 flex justify-between font-bold">
          <span>الإجمالي</span>
          <span className="text-brand-700">{total} ر.س</span>
        </div>
      </div>

      {/* Delivery info */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-4">
        <h3 className="font-bold text-sm">بيانات التوصيل</h3>
        <input type="text" placeholder="اسم العميل" value={name} onChange={e => setName(e.target.value)} className="input-field" />
        <input type="tel" placeholder="رقم الجوال (05XXXXXXXX)" value={phone} onChange={e => setPhone(e.target.value)} className="input-field" dir="ltr" />
        {district && (
          <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
            <span>📍</span>
            <span>{district}</span>
          </div>
        )}
        <textarea placeholder="ملاحظات (اختياري)" value={notes} onChange={e => setNotes(e.target.value)} className="input-field" rows={2} />
      </div>

      {/* Payment */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-3">
        <h3 className="font-bold text-sm">طريقة الدفع</h3>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(PAYMENT_LABELS).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setPayment(key)}
              className={`py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                payment === key
                  ? 'bg-brand-50 border-brand-600 text-brand-700'
                  : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <button onClick={handleSubmit} disabled={!canSubmit || loading} className="btn-primary w-full text-base py-3 disabled:opacity-50">
        {loading ? 'جاري إرسال الطلب...' : 'تأكيد الطلب'}
      </button>
    </div>
  );
}

// ==========================================
// Tracking Step
// ==========================================
function TrackingStep({ order, onNewOrder }) {
  if (!order) return null;

  const statusFlow = [
    { key: 'pending', label: 'قيد الانتظار', icon: '⏳' },
    { key: 'preparing', label: 'قيد التحضير', icon: '👨‍🍳' },
    { key: 'out_for_delivery', label: 'خرج للتوصيل', icon: '🛵' },
    { key: 'delivered', label: 'تم التوصيل', icon: '✅' },
  ];
  const currentIdx = statusFlow.findIndex(s => s.key === order.status);

  return (
    <div className="max-w-lg mx-auto space-y-6 text-center">
      <div className="text-6xl py-4">{order.status === 'cancelled' ? '❌' : currentIdx >= 3 ? '🎉' : '📦'}</div>
      <h2 className="text-2xl font-bold">
        {order.status === 'cancelled' ? 'تم إلغاء الطلب' : currentIdx >= 3 ? 'تم التوصيل بنجاح!' : 'تم استلام طلبك'}
      </h2>

      <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-1 text-sm text-gray-500">
        <p>رقم الطلب: <span className="font-bold text-gray-900">{order.order_number}</span></p>
        <p>الفرع: <span className="font-bold text-gray-900">{order.branch?.name || '—'}</span></p>
        {order.distance_km != null && <p>المسافة: <span className="font-bold text-gray-900">{getDistanceLabel(order.distance_km)}</span></p>}
        <p className="text-lg font-bold text-brand-700 pt-2">{order.total_price} ر.س</p>
      </div>

      {/* Status progress */}
      {order.status !== 'cancelled' && (
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="space-y-0">
            {statusFlow.map((s, i) => (
              <div key={s.key} className="flex items-start gap-3">
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
                    i <= currentIdx ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-400'
                  }`}>{s.icon}</div>
                  {i < statusFlow.length - 1 && <div className={`w-0.5 h-8 ${i < currentIdx ? 'bg-brand-600' : 'bg-gray-100'}`} />}
                </div>
                <div className={`pt-1 text-sm font-medium ${i <= currentIdx ? 'text-gray-900' : 'text-gray-400'}`}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <button onClick={onNewOrder} className="btn-primary w-full">طلب جديد</button>
    </div>
  );
}

// ==========================================
// Main Storefront
// ==========================================
export default function Storefront() {
  const [step, setStep] = useState(STEPS.LOCATION);
  const [lat, setLat] = useState(null);
  const [lon, setLon] = useState(null);
  const [district, setDistrict] = useState('');
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({});
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch categories & products when entering menu
  const fetchMenu = useCallback(async () => {
    try {
      const [cats, prods] = await Promise.all([api.get('/categories'), api.get('/products')]);
      setCategories(cats);
      setProducts(prods.filter(p => p.status === 'available'));
    } catch (err) {
      setError('فشل تحميل القائمة');
    }
  }, []);

  // Handlers
  const handleGPS = (la, lo) => { setLat(la); setLon(lo); setDistrict('موقعك الحالي'); setStep(STEPS.MENU); fetchMenu(); };
  const handleDistrict = (d) => { setDistrict(d); setStep(STEPS.MENU); fetchMenu(); };
  const handleAdd = (id) => setCart(c => ({ ...c, [id]: (c[id] || 0) + 1 }));
  const handleRemove = (id) => setCart(c => {
    const next = { ...c };
    if (next[id] > 1) next[id]--;
    else delete next[id];
    return next;
  });
  const handleClear = () => setCart({});

  const handleSubmitOrder = async (payload) => {
    setLoading(true);
    setError(null);
    try {
      payload.customer_lat = lat;
      payload.customer_lon = lon;
      const res = await api.post('/orders', payload);
      setOrder(res.order);
      setStep(STEPS.TRACKING);
    } catch (err) {
      setError(err.error || 'فشل إرسال الطلب');
    } finally {
      setLoading(false);
    }
  };

  const handleNewOrder = () => { setCart({}); setOrder(null); setStep(STEPS.MENU); };

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-brand-600 rounded-xl flex items-center justify-center text-white font-bold">M</div>
            <span className="text-lg font-bold text-gray-900">MOVA</span>
          </div>
          {step !== STEPS.LOCATION && step !== STEPS.TRACKING && (
            <button onClick={() => setStep(STEPS.LOCATION)} className="text-sm text-gray-400 hover:text-gray-600">
              📍 {district || 'تغيير الموقع'}
            </button>
          )}
        </div>
      </header>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">✕</button>
          </div>
        )}

        {step === STEPS.LOCATION && <LocationStep onDetect={handleGPS} onSelectDistrict={handleDistrict} district={district} />}
        {step === STEPS.MENU && (
          <MenuStep categories={categories} products={products} cart={cart} onAdd={handleAdd} onRemove={handleRemove}
            onNext={() => setStep(STEPS.CART)} onBack={() => setStep(STEPS.LOCATION)} />
        )}
        {step === STEPS.CART && (
          <CartStep products={products} cart={cart} onAdd={handleAdd} onRemove={handleRemove} onClear={handleClear}
            onNext={() => setStep(STEPS.CHECKOUT)} onBack={() => setStep(STEPS.MENU)} />
        )}
        {step === STEPS.CHECKOUT && (
          <CheckoutStep cart={cart} products={products} district={district} onSubmit={handleSubmitOrder}
            onBack={() => setStep(STEPS.CART)} loading={loading} />
        )}
        {step === STEPS.TRACKING && <TrackingStep order={order} onNewOrder={handleNewOrder} />}
      </div>
    </div>
  );
}
