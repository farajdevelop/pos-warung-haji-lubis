const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1'
).replace(/\/+$/, '');

const TOKEN_STORAGE_KEY = 'pos_haji_lubis_token';

export const getStoredToken = () => localStorage.getItem(TOKEN_STORAGE_KEY);

export const setStoredToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
};

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${cleanPath}`, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || (payload && payload.success === false)) {
    const message =
      payload?.message || `Permintaan gagal dengan status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.errorCode = payload?.meta?.errorCode || 'API_ERROR';
    throw error;
  }

  return payload;
}

// ============================================================================
// Mappers: Backend snake_case <-> Frontend camelCase
// ============================================================================

export const mapUserFromApi = (u) => ({
  id: u.id,
  name: u.full_name,
  username: u.username,
  role: u.user_role,
  email: u.email || '-',
  phone: u.phone || '-',
  status: u.account_status,
  lastLogin: u.last_login || '-',
});

export const mapProductFromApi = (p) => ({
  id: p.id,
  code: p.code,
  barcode: p.barcode || '',
  name: p.product_name,
  categoryId: p.category_id,
  category: p.category_name,
  costPrice: Number(p.cost_price || 0),
  sellingPrice: Number(p.selling_price || 0),
  stock: Number(p.stock || 0),
  minStock: Number(p.min_stock || 0),
  unit: p.unit || 'pcs',
});

export const mapTransactionFromApi = (t) => ({
  id: t.id,
  time: t.trx_time,
  customer: t.customer_name,
  cashier: t.cashier_name,
  total: Number(t.total_amount || 0),
  cash: Number(t.cash_paid || 0),
  change: Number(t.change_amount || 0),
  paymentMethod: t.payment_method,
  status: t.trx_status,
  canceledAt: t.canceled_at,
  canceledBy: t.canceled_by,
  cancelReason: t.cancel_reason,
  items: (t.items || []).map((i) => ({
    id: i.product_id,
    name: i.product_name,
    qty: Number(i.qty || 0),
    costPrice: Number(i.cost_price || 0),
    price: Number(i.selling_price || 0),
    subtotal: Number(i.subtotal || 0),
    unit: i.unit || 'pcs',
  })),
});

export const mapMutationFromApi = (m) => ({
  id: m.id,
  time: m.mutation_time,
  productId: m.product_id,
  productName: m.product_name,
  type: m.mutation_type,
  qty: Number(m.qty_delta || 0),
  finalStock: Number(m.final_stock || 0),
  actor: m.actor_name,
  notes: m.notes || '-',
});

export const mapWaConfigFromApi = (c) => ({
  activeNumber: c.active_number || '0812-9876-5432',
  ownerName: c.owner_name || 'Haji Lubis (Pemilik)',
  gatewayStatus: c.gateway_status || 'Terhubung (Simulasi Lokal)',
  notifyOwnerOnSale: Boolean(c.notify_owner_on_sale),
  notifyDailySummary: Boolean(c.notify_daily_summary),
  notifyLowStock: Boolean(c.notify_low_stock),
  notifyStockInbound: Boolean(c.notify_stock_inbound),
  sendCustomerReceipt: Boolean(c.send_customer_receipt),
});

export const mapWaLogFromApi = (l) => ({
  id: l.id,
  time: l.sent_time,
  type: l.msg_type,
  recipientName: l.recipient_name,
  recipientPhone: l.recipient_phone,
  status: l.delivery_status,
  summary: l.summary,
  content: l.content,
});

export const mapAuditLogFromApi = (a) => ({
  id: a.id,
  time: a.log_time,
  actor: a.actor_name,
  role: a.actor_role,
  action: a.action_name,
  details: a.details,
  badgeClass: a.badge_class || 'badge-primary',
});
