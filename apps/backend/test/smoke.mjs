// Çalışan sunucuya karşı uçtan uca akış testi: node test/smoke.mjs
import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';

const B = process.env.API_URL ?? 'http://localhost:3001/api/v1';
const SECRET = process.env.MOCK_WEBHOOK_SECRET ?? 'change_me_mock_webhook_secret';

async function api(method, path, { token, body, guest, raw, headers = {} } = {}) {
  const res = await fetch(B + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...(guest && { 'X-Guest-Session-Id': guest }), ...headers },
    body: raw ?? (body && JSON.stringify(body)),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, ...json };
}
const webhook = (event, sig) => {
  const raw = JSON.stringify(event);
  return api('POST', '/payments/webhook', { raw, headers: { 'x-mock-signature': sig ?? createHmac('sha256', SECRET).update(raw).digest('hex') } });
};
const register = async (tag) => (await api('POST', '/auth/register', { body: { email: `${tag}-${randomUUID().slice(0, 8)}@test.com`, password: 'Sifre12345', firstName: 'T', lastName: 'U' } })).data;
const address = (token) => api('POST', '/addresses', { token, body: { title: 'Ev', fullName: 'Test User', phone: '05551112233', city: 'İstanbul', district: 'Kadıköy', addressLine: 'Test Mah. No:1' } }).then((r) => r.data.id);
const step = (n) => console.log('✓', n);

const admin = (await api('POST', '/auth/login', { body: { email: 'admin@eticaret.local', password: 'Admin12345!' } })).data.accessToken;
const product = (await api('GET', '/products/basic-pamuklu-tisort')).data;
const [v1, v2] = product.variants;

// 1) Misafir sepeti → login ile birleşme
const guest = randomUUID();
assert.equal((await api('POST', '/cart/items', { guest, body: { variantId: v1.id, quantity: 2 } })).data.itemCount, 2);
assert.equal((await api('GET', '/cart')).status, 400); // owner yok
const u = await register('cart');
const login = await api('POST', '/auth/login', { guest, body: { email: u.user.email, password: 'Sifre12345' } });
const cart = (await api('GET', '/cart', { token: login.data.accessToken })).data;
assert.equal(cart.itemCount, 2);
assert.equal((await api('GET', '/cart', { guest })).data.itemCount, 0);
step('misafir sepeti birleşti');

// 2) Stoktan fazla ekleme
await api('PATCH', `/products/${product.id}/variants/${v2.id}`, { token: admin, body: { stock: 1 } });
const over = await api('POST', '/cart/items', { token: login.data.accessToken, body: { variantId: v2.id, quantity: 2 } });
assert.equal(over.status, 409); assert.equal(over.error.code, 'OUT_OF_STOCK');
step('stok aşımı reddedildi');

// 3) Checkout → webhook → PAID (idempotent, imza, tutar)
const token = login.data.accessToken;
const addr = await address(token);
const before = (await api('GET', `/products/${product.slug}`)).data.variants.find((v) => v.id === v1.id).stock;
const co = await api('POST', '/orders/checkout', { token, body: { addressId: addr } });
assert.equal(co.status, 201, JSON.stringify(co));
const { order, payment } = co.data;
assert.equal(order.status, 'PENDING_PAYMENT');
assert.equal((await api('GET', `/products/${product.slug}`)).data.variants.find((v) => v.id === v1.id).stock, before - 2);
assert.equal((await webhook({ type: 'succeeded', paymentId: payment.paymentId, amount: order.totalAmount }, 'bad')).status, 400);
await webhook({ type: 'succeeded', paymentId: payment.paymentId, amount: order.totalAmount + 1 }); // tutar uyuşmazlığı → işaretlenmez
assert.equal((await api('GET', `/orders/${order.id}`, { token })).data.status, 'PENDING_PAYMENT');
assert.equal((await webhook({ type: 'succeeded', paymentId: payment.paymentId, amount: order.totalAmount })).status, 200);
await webhook({ type: 'succeeded', paymentId: payment.paymentId, amount: order.totalAmount });
assert.equal((await api('GET', `/orders/${order.id}`, { token })).data.status, 'PAID');
assert.equal((await api('GET', '/cart', { token })).data.itemCount, 0);
step('checkout + webhook → PAID');

// 4) Başka kullanıcı siparişi göremez
const other = await register('other');
assert.equal((await api('GET', `/orders/${order.id}`, { token: other.accessToken })).status, 404);
step('sipariş yetkilendirmesi');

// 5) Admin durum makinesi
const st = (status, trackingNumber) => api('PATCH', `/admin/orders/${order.id}/status`, { token: admin, body: { status, trackingNumber } });
assert.equal((await st('DELIVERED')).status, 409);
assert.equal((await st('PREPARING')).data.status, 'PREPARING');
assert.equal((await st('SHIPPED')).status, 400); // takip no yok
assert.equal((await st('SHIPPED', 'TRK123')).data.trackingNumber, 'TRK123');
assert.equal((await st('DELIVERED')).data.status, 'DELIVERED');
assert.equal((await api('PATCH', `/admin/orders/${order.id}/status`, { token, body: { status: 'CANCELLED' } })).status, 403);
step('admin durum makinesi');

// 6) Ödeme başarısız → iptal + stok iadesi
const f = await register('fail'); const fa = await address(f.accessToken);
await api('POST', '/cart/items', { token: f.accessToken, body: { variantId: v1.id, quantity: 3 } });
const s0 = (await api('GET', `/products/${product.slug}`)).data.variants.find((v) => v.id === v1.id).stock;
const fco = (await api('POST', '/orders/checkout', { token: f.accessToken, body: { addressId: fa } })).data;
await webhook({ type: 'failed', paymentId: fco.payment.paymentId });
assert.equal((await api('GET', `/orders/${fco.order.id}`, { token: f.accessToken })).data.status, 'CANCELLED');
assert.equal((await api('GET', `/products/${product.slug}`)).data.variants.find((v) => v.id === v1.id).stock, s0);
assert.equal((await api('GET', '/cart', { token: f.accessToken })).data.itemCount, 3); // sepet korunur
step('başarısız ödeme → stok iade');

// 7) Yarış: stok=1, iki kullanıcı aynı anda → tam olarak biri kazanır
await api('PATCH', `/products/${product.id}/variants/${v2.id}`, { token: admin, body: { stock: 1 } });
const racers = await Promise.all([register('r1'), register('r2'), register('r3'), register('r4')]);
const prepared = await Promise.all(racers.map(async (r) => { await api('POST', '/cart/items', { token: r.accessToken, body: { variantId: v2.id, quantity: 1 } }); return { token: r.accessToken, addr: await address(r.accessToken) }; }));
const results = await Promise.all(prepared.map((p) => api('POST', '/orders/checkout', { token: p.token, body: { addressId: p.addr } })));
const wins = results.filter((r) => r.status === 201).length;
assert.equal(wins, 1, `beklenen 1 kazanan, gelen ${wins}: ${results.map((r) => r.status)}`);
assert.ok(results.filter((r) => r.status === 409).every((r) => r.error.code === 'OUT_OF_STOCK'));
assert.equal((await api('GET', `/products/${product.slug}`)).data.variants.find((v) => v.id === v2.id).stock, 0);
step('eşzamanlı stok yarışı: 1 kazanan, 3 OUT_OF_STOCK');

// 8) Hesap silme (App Store 5.1.1v): kişisel veri silinir, oturum kapanır, sipariş anonim kalır
const del = await register('del'); const da = await address(del.accessToken);
assert.equal((await api('DELETE', '/auth/account', { token: del.accessToken })).status, 200);
assert.equal((await api('POST', '/auth/refresh', { body: { refreshToken: del.refreshToken } })).status, 401);
assert.equal((await api('POST', '/auth/login', { body: { email: del.user.email, password: 'Sifre12345' } })).status, 401);
assert.equal((await api('DELETE', '/auth/account', { token: admin })).status, 403);
step('hesap silme');

// temizlik: stoğu geri yükle
await api('PATCH', `/products/${product.id}/variants/${v2.id}`, { token: admin, body: { stock: 25 } });
console.log('\nTüm smoke testleri geçti.');
