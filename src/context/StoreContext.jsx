import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
  useCallback,
} from 'react';
import { DEMO_WHATSAPP_CONFIG } from '../data/dummyData';
import {
  apiRequest,
  getStoredToken,
  setStoredToken,
  mapUserFromApi,
  mapProductFromApi,
  mapTransactionFromApi,
  mapMutationFromApi,
  mapWaConfigFromApi,
  mapWaLogFromApi,
  mapAuditLogFromApi,
} from '../services/api';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [stockMutations, setStockMutations] = useState([]);
  const [currentRole, setCurrentRole] = useState('Pemilik/Admin');
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [toast, setToast] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('pos_haji_lubis_theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('pos_haji_lubis_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [auditLogs, setAuditLogs] = useState([]);

  const [waConfig, setWaConfig] = useState(DEMO_WHATSAPP_CONFIG);
  const [waLogs, setWaLogs] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  }, []);

  const closeToast = useCallback(() => setToast(null), []);

  const resolveCategoryId = useCallback(
    (categoryName) => {
      const found = categories.find((c) => c.category_name === categoryName);
      return found ? found.id : 1;
    },
    [categories]
  );

  // Memuat seluruh data operasional dari backend sesuai role user
  const syncAllData = useCallback(async (role) => {
    const [catRes, prodRes, trxRes] = await Promise.all([
      apiRequest('/categories'),
      apiRequest('/products?limit=100'),
      apiRequest('/transactions?limit=100'),
    ]);

    setCategories(catRes.data || []);
    setProducts((prodRes.data || []).map(mapProductFromApi));
    setTransactions((trxRes.data || []).map(mapTransactionFromApi));

    if (role === 'Pemilik/Admin') {
      const [mutRes, waCfgRes, waLogRes, usrRes, audRes] = await Promise.all([
        apiRequest('/stock/mutations?limit=100'),
        apiRequest('/whatsapp/config'),
        apiRequest('/whatsapp/logs?limit=100'),
        apiRequest('/users'),
        apiRequest('/audit-logs?limit=100'),
      ]);

      setStockMutations((mutRes.data || []).map(mapMutationFromApi));
      if (waCfgRes.data) setWaConfig(mapWaConfigFromApi(waCfgRes.data));
      setWaLogs((waLogRes.data || []).map(mapWaLogFromApi));
      setUsers((usrRes.data || []).map(mapUserFromApi));
      setAuditLogs((audRes.data || []).map(mapAuditLogFromApi));
    } else {
      setStockMutations([]);
      setWaLogs([]);
      setUsers([]);
      setAuditLogs([]);
    }
  }, []);

  // Restore session saat refresh browser jika token tersimpan
  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      const token = getStoredToken();
      if (!token) {
        if (isMounted) setIsAuthChecking(false);
        return;
      }

      try {
        const meRes = await apiRequest('/auth/me');
        const user = mapUserFromApi(meRes.data);
        if (!isMounted) return;
        setCurrentUser(user);
        setCurrentRole(user.role);
        await syncAllData(user.role);
      } catch (_err) {
        setStoredToken(null);
        if (isMounted) setCurrentUser(null);
      } finally {
        if (isMounted) setIsAuthChecking(false);
      }
    };

    restoreSession();
    return () => {
      isMounted = false;
    };
  }, [syncAllData]);

  // Otentikasi & Akun Pengguna
  const login = async ({ username, password }) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    setStoredToken(res.data.token);
    const user = mapUserFromApi(res.data.user);
    setCurrentUser(user);
    setCurrentRole(user.role);
    setActiveMenu('dashboard');

    await syncAllData(user.role);
    showToast(`Selamat datang, ${user.name}! Anda masuk sebagai ${user.role}.`, 'success');
    return user;
  };

  const logout = async () => {
    try {
      if (getStoredToken()) {
        await apiRequest('/auth/logout', { method: 'POST' });
      }
    } catch (_err) {
      // Abaikan error network saat logout agar sesi lokal tetap bersih
    } finally {
      setStoredToken(null);
      setCurrentUser(null);
      setProducts([]);
      setTransactions([]);
      setStockMutations([]);
      setUsers([]);
      setAuditLogs([]);
      setWaLogs([]);
      showToast('Anda telah keluar dari sistem POS.', 'info');
    }
  };

  const addUser = async (userData) => {
    try {
      const res = await apiRequest('/users', {
        method: 'POST',
        body: JSON.stringify({
          full_name: userData.name,
          username: userData.username,
          password: userData.password || 'kasir123',
          user_role: userData.role,
          email: userData.email,
          phone: userData.phone,
        }),
      });
      const newUser = mapUserFromApi(res.data);
      setUsers((prev) => [...prev, newUser]);
      await syncAllData(currentRole);
      showToast(`Akun pengguna "${newUser.name}" berhasil dibuat!`, 'success');
      return newUser;
    } catch (err) {
      showToast(err.message, 'danger');
      return null;
    }
  };

  const changePassword = async ({ currentPassword, newPassword }) => {
    try {
      await apiRequest('/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      if (currentRole === 'Pemilik/Admin') {
        const audRes = await apiRequest('/audit-logs?limit=100');
        setAuditLogs((audRes.data || []).map(mapAuditLogFromApi));
      }
      showToast('Kata sandi berhasil diperbarui!', 'success');
      return true;
    } catch (err) {
      showToast(err.message, 'danger');
      return false;
    }
  };

  const resetUserPassword = async (userId, newPassword) => {
    try {
      await apiRequest(`/users/${encodeURIComponent(userId)}/password`, {
        method: 'PATCH',
        body: JSON.stringify({ new_password: newPassword }),
      });
      await syncAllData(currentRole);
      showToast('Kata sandi pengguna berhasil diperbarui!', 'success');
      return true;
    } catch (err) {
      showToast(err.message, 'danger');
      return false;
    }
  };

  const toggleUserStatus = async (userId, accountStatus) => {
    try {
      await apiRequest(`/users/${encodeURIComponent(userId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ account_status: accountStatus }),
      });
      await syncAllData(currentRole);
      showToast(`Status pengguna diubah menjadi ${accountStatus}`, 'success');
      return true;
    } catch (err) {
      showToast(err.message, 'danger');
      return false;
    }
  };

  // CRUD Produk
  const addProduct = async (productData) => {
    try {
      const res = await apiRequest('/products', {
        method: 'POST',
        body: JSON.stringify({
          code: productData.code,
          barcode: productData.barcode || null,
          product_name: productData.name,
          category_id: resolveCategoryId(productData.category),
          cost_price: Math.round(Number(productData.costPrice) || 0),
          selling_price: Math.round(Number(productData.sellingPrice) || 0),
          stock: Math.round(Number(productData.stock) || 0),
          min_stock: Math.round(Number(productData.minStock) || 5),
          unit: productData.unit || 'pcs',
        }),
      });
      const newProduct = mapProductFromApi(res.data);
      await syncAllData(currentRole);
      showToast(`Produk "${newProduct.name}" berhasil ditambahkan!`, 'success');
      return newProduct;
    } catch (err) {
      showToast(err.message, 'danger');
      return null;
    }
  };

  const updateProduct = async (id, updatedFields) => {
    try {
      const res = await apiRequest(`/products/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify({
          code: updatedFields.code,
          barcode: updatedFields.barcode || null,
          product_name: updatedFields.name,
          category_id: resolveCategoryId(updatedFields.category),
          cost_price: Math.round(Number(updatedFields.costPrice) || 0),
          selling_price: Math.round(Number(updatedFields.sellingPrice) || 0),
          min_stock: Math.round(Number(updatedFields.minStock) || 5),
          unit: updatedFields.unit || 'pcs',
        }),
      });
      const updated = mapProductFromApi(res.data);
      await syncAllData(currentRole);
      showToast(`Produk "${updated.name}" berhasil diperbarui!`, 'success');
      return updated;
    } catch (err) {
      showToast(err.message, 'danger');
      return null;
    }
  };

  const deleteProduct = async (id) => {
    try {
      const target = products.find((p) => p.id === id);
      await apiRequest(`/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      await syncAllData(currentRole);
      showToast(`Produk "${target?.name || id}" berhasil dihapus/dinonaktifkan!`, 'warning');
      return true;
    } catch (err) {
      showToast(err.message, 'danger');
      return false;
    }
  };

  // Manajemen Stok
  const addStockInbound = async ({ productId, qty, notes, source }) => {
    try {
      const res = await apiRequest('/stock/inbound', {
        method: 'POST',
        body: JSON.stringify({
          product_id: productId,
          qty: Math.round(Number(qty)),
          source: source || 'Kulakan',
          notes: notes || '',
        }),
      });
      await syncAllData(currentRole);
      showToast(`Stok ${res.data.product_name} bertambah +${res.data.qty_added}!`, 'success');
      return true;
    } catch (err) {
      showToast(err.message, 'danger');
      return false;
    }
  };

  const adjustStockPhysical = async ({ productId, finalStock, reason }) => {
    try {
      const res = await apiRequest('/stock/opname', {
        method: 'POST',
        body: JSON.stringify({
          product_id: productId,
          final_stock: Math.round(Number(finalStock)),
          reason: reason || 'Penyesuaian stok fisik (Stock Opname)',
        }),
      });
      await syncAllData(currentRole);
      showToast(`Stok ${res.data.product_name} disesuaikan menjadi ${res.data.final_stock}`, 'success');
      return true;
    } catch (err) {
      showToast(err.message, 'danger');
      return false;
    }
  };

  // Simulasi WhatsApp
  const updateWaConfig = async (newConfig) => {
    try {
      const merged = { ...waConfig, ...newConfig };
      const res = await apiRequest('/whatsapp/config', {
        method: 'PUT',
        body: JSON.stringify({
          active_number: merged.activeNumber,
          owner_name: merged.ownerName,
          gateway_status: merged.gatewayStatus || 'Terhubung (Simulasi Lokal)',
          notify_owner_on_sale: merged.notifyOwnerOnSale,
          notify_daily_summary: merged.notifyDailySummary,
          notify_low_stock: merged.notifyLowStock,
          notify_stock_inbound: merged.notifyStockInbound,
          send_customer_receipt: merged.sendCustomerReceipt,
        }),
      });
      setWaConfig(mapWaConfigFromApi(res.data));
      showToast('Pengaturan simulasi WhatsApp berhasil disimpan ke database!', 'success');
      return true;
    } catch (err) {
      showToast(err.message, 'danger');
      return false;
    }
  };

  const sendSimulatedWaMessage = async ({
    recipientName,
    recipientPhone,
    type = 'Pemberitahuan',
    summary,
    content,
  }) => {
    if (currentRole !== 'Pemilik/Admin') {
      return null;
    }
    try {
      const res = await apiRequest('/whatsapp/logs', {
        method: 'POST',
        body: JSON.stringify({
          msg_type: type,
          recipient_name: recipientName || waConfig.ownerName || 'Haji Lubis (Pemilik)',
          recipient_phone: recipientPhone || waConfig.activeNumber || '0812-9876-5432',
          summary: summary || `Notifikasi ${type}`,
          content: content || summary || 'Pesan simulasi POS',
        }),
      });
      const waLogRes = await apiRequest('/whatsapp/logs?limit=100');
      setWaLogs((waLogRes.data || []).map(mapWaLogFromApi));
      return res.data;
    } catch (err) {
      showToast(err.message, 'danger');
      return null;
    }
  };

  const clearWaLogs = async () => {
    try {
      await apiRequest('/whatsapp/logs', { method: 'DELETE' });
      setWaLogs([]);
      showToast('Riwayat pesan simulasi WhatsApp telah dibersihkan', 'warning');
    } catch (err) {
      showToast(err.message, 'danger');
    }
  };

  // Transaksi Kasir (POS)
  const completeTransaction = async ({ items, cash, customer, paymentMethod = 'Tunai' }) => {
    if (!items || items.length === 0) {
      return { success: false, error: 'Keranjang belanja masih kosong' };
    }

    try {
      const res = await apiRequest('/transactions', {
        method: 'POST',
        body: JSON.stringify({
          customer_name: customer || 'Pelanggan Umum',
          payment_method: paymentMethod || 'Tunai',
          cash_paid: Math.round(Number(cash) || 0),
          items: items.map((i) => ({
            product_id: i.id,
            qty: Math.round(Number(i.qty)),
          })),
        }),
      });

      const mappedTrx = mapTransactionFromApi(res.data);
      await syncAllData(currentRole);
      showToast(`Transaksi ${mappedTrx.id} berhasil disimpan ke database!`, 'success');
      return { success: true, transaction: mappedTrx };
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  // Pembatalan Transaksi (Pemilik/Admin)
  const cancelTransaction = async (transactionId, cancelReason) => {
    if (currentRole !== 'Pemilik/Admin') {
      showToast('Akses ditolak: Hanya Pemilik/Admin yang berhak membatalkan transaksi', 'danger');
      return { success: false, error: 'Akses ditolak' };
    }

    try {
      await apiRequest(`/transactions/${encodeURIComponent(transactionId)}/cancel`, {
        method: 'POST',
        body: JSON.stringify({
          cancel_reason: cancelReason || 'Dibatalkan oleh Pemilik',
        }),
      });
      await syncAllData(currentRole);
      showToast(`Transaksi ${transactionId} berhasil dibatalkan dan stok dikembalikan!`, 'warning');
      return { success: true };
    } catch (err) {
      showToast(err.message, 'danger');
      return { success: false, error: err.message };
    }
  };

  const contextValue = useMemo(
    () => ({
      categories,
      products,
      transactions,
      stockMutations,
      currentRole,
      setCurrentRole,
      activeMenu,
      setActiveMenu,
      toast,
      showToast,
      closeToast,
      addProduct,
      updateProduct,
      deleteProduct,
      addStockInbound,
      adjustStockPhysical,
      completeTransaction,
      cancelTransaction,
      waConfig,
      waLogs,
      updateWaConfig,
      sendSimulatedWaMessage,
      clearWaLogs,
      currentUser,
      isAuthChecking,
      users,
      auditLogs,
      login,
      logout,
      addUser,
      changePassword,
      resetUserPassword,
      toggleUserStatus,
      syncAllData,
      theme,
      toggleTheme,
    }),
    [
      categories,
      products,
      transactions,
      stockMutations,
      currentRole,
      activeMenu,
      toast,
      waConfig,
      waLogs,
      currentUser,
      isAuthChecking,
      users,
      auditLogs,
      theme,
      showToast,
      closeToast,
      syncAllData,
      toggleTheme,
    ]
  );

  return (
    <StoreContext.Provider value={contextValue}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}
