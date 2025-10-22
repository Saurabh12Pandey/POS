// electron/preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Database initialization
  initializeDatabase: (shopName, licenseKey, planType, licenseExpiry) => 
    ipcRenderer.invoke('init-database', shopName, licenseKey, planType, licenseExpiry),
  
  checkIfConfigured: () => 
    ipcRenderer.invoke('check-configured'),
  
  // User operations
  createUser: (userId, password, role, fullName, email, phoneNumber) => 
    ipcRenderer.invoke('create-user', userId, password, role, fullName, email, phoneNumber),
  
  loginUser: (userId, password) => 
    ipcRenderer.invoke('login-user', userId, password),
  
  getAllUsers: () => 
    ipcRenderer.invoke('get-all-users'),
  
  updateUser: (id, updates) => 
    ipcRenderer.invoke('update-user', id, updates),
  
  deleteUser: (id) => 
    ipcRenderer.invoke('delete-user', id),
  
  // Shop configuration
  getShopConfig: () => 
    ipcRenderer.invoke('get-shop-config'),
  
  updateShopConfig: (updates) => 
    ipcRenderer.invoke('update-shop-config', updates),
  
  // Product operations
  getAllProducts: () => 
    ipcRenderer.invoke('get-all-products'),
  
  createProduct: (product) => 
    ipcRenderer.invoke('create-product', product),
  
  updateProduct: (id, updates) => 
    ipcRenderer.invoke('update-product', id, updates),
  
  deleteProduct: (id) => 
    ipcRenderer.invoke('delete-product', id),
  
  // Transaction operations
  createTransaction: (transaction) => 
    ipcRenderer.invoke('create-transaction', transaction),
  
  getTransactions: (filters) => 
    ipcRenderer.invoke('get-transactions', filters),
  
  // Analytics
  getAnalytics: (startDate, endDate) => 
    ipcRenderer.invoke('get-analytics', startDate, endDate),
  
  // Execute query
  executeQuery: (query, params) => 
    ipcRenderer.invoke('execute-query', query, params),
  
  // Customer/Ledger operations
  createCustomer: (customerData) => 
    ipcRenderer.invoke('db:createCustomer', customerData),
  
  getAllCustomers: () => 
    ipcRenderer.invoke('db:getAllCustomers'),
  
  createLedgerEntry: (entryData) => 
    ipcRenderer.invoke('db:createLedgerEntry', entryData),
  
  getCustomerLedger: (customerId) => 
    ipcRenderer.invoke('db:getCustomerLedger', customerId),
  
  updateCustomer: (customerId, updates) => 
    ipcRenderer.invoke('db:updateCustomer', customerId, updates),
  
  deleteCustomer: (customerId) => 
    ipcRenderer.invoke('db:deleteCustomer', customerId),

  // Supplier/Inventory operations (OLD - Keep for backward compatibility)
  getSupplierItems: (supplierId) => 
    ipcRenderer.invoke('db:getSupplierItems', supplierId),

  upsertSupplierItem: (supplierId, itemData) => 
    ipcRenderer.invoke('db:upsertSupplierItem', supplierId, itemData),

  deleteSupplierItem: (itemId) => 
    ipcRenderer.invoke('db:deleteSupplierItem', itemId),

  createInventoryReceipt: (receiptData) => 
    ipcRenderer.invoke('db:createInventoryReceipt', receiptData),

  getInventoryReceipts: () => 
    ipcRenderer.invoke('db:getInventoryReceipts'),

  // NEW: Add these two missing methods
  getAllReceipts: (filters) => 
    ipcRenderer.invoke('db:getAllReceipts', filters),

  getReceiptById: (receiptId) => 
    ipcRenderer.invoke('db:getReceiptById', receiptId),

  getSupplierReceipts: (supplierId) => 
    ipcRenderer.invoke('db:getSupplierReceipts', supplierId),
  getAllReceipts: (filters) => 
    ipcRenderer.invoke('db:getAllReceipts', filters),

  getReceiptById: (receiptId) => 
    ipcRenderer.invoke('db:getReceiptById', receiptId),
  recordSupplierPayment: (paymentData) => 
    ipcRenderer.invoke('db:recordSupplierPayment', paymentData),

  getInventoryLogs: () => 
    ipcRenderer.invoke('db:getInventoryLogs'),

  // ========== NEW SUPPLIER LEDGER/KHATA SYSTEM ==========
  
  // Supplier CRUD operations (Enhanced with balance tracking)
  createSupplier: (supplierData) => 
    ipcRenderer.invoke('db:createSupplier', supplierData),

  getAllSuppliers: () => 
    ipcRenderer.invoke('db:getAllSuppliers'),

  updateSupplier: (supplierId, updates) => 
    ipcRenderer.invoke('db:updateSupplier', supplierId, updates),

  deleteSupplier: (supplierId) => 
    ipcRenderer.invoke('db:deleteSupplier', supplierId),

  // Supplier Ledger Entry operations (Purchase, Payment, Return, Adjustment)
  createSupplierLedgerEntry: (entryData) => 
    ipcRenderer.invoke('db:createSupplierLedgerEntry', entryData),

  getSupplierLedger: (supplierId, filters) => 
    ipcRenderer.invoke('db:getSupplierLedger', supplierId, filters),

  updateSupplierLedgerEntry: (entryId, updates) => 
    ipcRenderer.invoke('db:updateSupplierLedgerEntry', entryId, updates),

  deleteSupplierLedgerEntry: (entryId) => 
    ipcRenderer.invoke('db:deleteSupplierLedgerEntry', entryId),

  // Ledger Summary & Utilities
  getSupplierLedgerSummary: () => 
    ipcRenderer.invoke('db:getSupplierLedgerSummary'),

  recalculateSupplierBalances: (supplierId) => 
    ipcRenderer.invoke('db:recalculateSupplierBalances', supplierId),
});