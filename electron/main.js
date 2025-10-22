// electron/main.js
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const db = require('./database');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    icon: path.join(__dirname, '../public/icon.png')
  });

  const isDev = process.env.ELECTRON_START_URL || process.env.NODE_ENV === 'development';
  
  if (isDev) {
    const devUrl = process.env.ELECTRON_START_URL || 'http://localhost:5173';
    mainWindow.loadURL(devUrl);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    db.closeDatabase();
    app.quit();
  }
});

app.on('before-quit', () => {
  db.closeDatabase();
});

// ===== IPC HANDLERS =====

// Database initialization
ipcMain.handle('init-database', async (event, shopName, licenseKey, planType, licenseExpiry) => {
  try {
    const result = await db.initializeDatabase(shopName, licenseKey, planType, licenseExpiry);
    return result;
  } catch (error) {
    console.error('IPC init-database error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('check-configured', async () => {
  try {
    const result = await db.checkIfConfigured();
    return result;
  } catch (error) {
    console.error('IPC check-configured error:', error);
    return { configured: false, error: error.message };
  }
});

// User operations
ipcMain.handle('create-user', async (event, userId, password, role, fullName, email, phoneNumber) => {
  try {
    const result = await db.createUser(userId, password, role, fullName, email, phoneNumber);
    return result;
  } catch (error) {
    console.error('IPC create-user error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('login-user', async (event, userId, password) => {
  try {
    const result = await db.loginUser(userId, password);
    return result;
  } catch (error) {
    console.error('IPC login-user error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-all-users', async () => {
  try {
    const result = await db.getAllUsers();
    return result;
  } catch (error) {
    console.error('IPC get-all-users error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('update-user', async (event, id, updates) => {
  try {
    const result = await db.updateUser(id, updates);
    return result;
  } catch (error) {
    console.error('IPC update-user error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('delete-user', async (event, id) => {
  try {
    const result = await db.deleteUser(id);
    return result;
  } catch (error) {
    console.error('IPC delete-user error:', error);
    return { success: false, error: error.message };
  }
});

// Shop configuration
ipcMain.handle('get-shop-config', async () => {
  try {
    const result = await db.getShopConfig();
    return result;
  } catch (error) {
    console.error('IPC get-shop-config error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('update-shop-config', async (event, updates) => {
  try {
    const result = await db.updateShopConfig(updates);
    return result;
  } catch (error) {
    console.error('IPC update-shop-config error:', error);
    return { success: false, error: error.message };
  }
});

// Product operations
ipcMain.handle('get-all-products', async () => {
  try {
    const result = await db.getAllProducts();
    return result;
  } catch (error) {
    console.error('IPC get-all-products error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('create-product', async (event, product) => {
  try {
    const result = await db.createProduct(product);
    return result;
  } catch (error) {
    console.error('IPC create-product error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('update-product', async (event, id, updates) => {
  try {
    const result = await db.updateProduct(id, updates);
    return result;
  } catch (error) {
    console.error('IPC update-product error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('delete-product', async (event, id) => {
  try {
    const result = await db.deleteProduct(id);
    return result;
  } catch (error) {
    console.error('IPC delete-product error:', error);
    return { success: false, error: error.message };
  }
});

// Transaction operations
ipcMain.handle('create-transaction', async (event, transaction) => {
  try {
    const result = await db.createTransaction(transaction);
    return result;
  } catch (error) {
    console.error('IPC create-transaction error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-transactions', async (event, filters) => {
  try {
    const result = await db.getTransactions(filters);
    return result;
  } catch (error) {
    console.error('IPC get-transactions error:', error);
    return { success: false, error: error.message };
  }
});

// Analytics
ipcMain.handle('get-analytics', async (event, startDate, endDate) => {
  try {
    const result = await db.getAnalytics(startDate, endDate);
    return result;
  } catch (error) {
    console.error('IPC get-analytics error:', error);
    return { success: false, error: error.message };
  }
});

// Execute query
ipcMain.handle('execute-query', async (event, query, params) => {
  try {
    const result = await db.executeQuery(query, params);
    return result;
  } catch (error) {
    console.error('IPC execute-query error:', error);
    return { success: false, error: error.message };
  }
});

// ===== LEDGER/CUSTOMER OPERATIONS =====

ipcMain.handle('db:createCustomer', async (event, customerData) => {
  try {
    const result = await db.createCustomer(customerData);
    return result;
  } catch (error) {
    console.error('IPC createCustomer error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getAllCustomers', async () => {
  try {
    const result = await db.getAllCustomers();
    return result;
  } catch (error) {
    console.error('IPC getAllCustomers error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:updateCustomer', async (event, customerId, updates) => {
  try {
    const result = await db.updateCustomer(customerId, updates);
    return result;
  } catch (error) {
    console.error('IPC updateCustomer error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:deleteCustomer', async (event, customerId) => {
  try {
    const result = await db.deleteCustomer(customerId);
    return result;
  } catch (error) {
    console.error('IPC deleteCustomer error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:createLedgerEntry', async (event, entryData) => {
  try {
    const result = await db.createLedgerEntry(entryData);
    return result;
  } catch (error) {
    console.error('IPC createLedgerEntry error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getCustomerLedger', async (event, customerId) => {
  try {
    const result = await db.getCustomerLedger(customerId);
    return result;
  } catch (error) {
    console.error('IPC getCustomerLedger error:', error);
    return { success: false, error: error.message };
  }
});

// ===== SUPPLIER/INVENTORY OPERATIONS (OLD - Keep for backward compatibility) =====

ipcMain.handle('db:getSupplierItems', async (event, supplierId) => {
  try {
    const result = await db.getSupplierItems(supplierId);
    return result;
  } catch (error) {
    console.error('IPC getSupplierItems error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:upsertSupplierItem', async (event, supplierId, itemData) => {
  try {
    const result = await db.upsertSupplierItem(supplierId, itemData);
    return result;
  } catch (error) {
    console.error('IPC upsertSupplierItem error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:deleteSupplierItem', async (event, itemId) => {
  try {
    const result = await db.deleteSupplierItem(itemId);
    return result;
  } catch (error) {
    console.error('IPC deleteSupplierItem error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:createInventoryReceipt', async (event, receiptData) => {
  try {
    console.log('📦 IPC: Creating inventory receipt:', receiptData);
    const result = await db.createInventoryReceipt(receiptData);
    console.log('📦 IPC: Receipt created:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC createInventoryReceipt error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getInventoryReceipts', async () => {
  try {
    console.log('📦 IPC: Getting all inventory receipts...');
    const result = await db.getAllReceipts();
    console.log('📦 IPC: Receipts loaded:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC getInventoryReceipts error:', error);
    return { success: false, error: error.message, receipts: [] };
  }
});

// NEW: Get all receipts (same as getInventoryReceipts but with filters support)
ipcMain.handle('db:getAllReceipts', async (event, filters) => {
  try {
    console.log('📦 IPC: Getting all receipts with filters:', filters);
    const result = await db.getAllReceipts(filters);
    console.log('📦 IPC: Receipts result:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC getAllReceipts error:', error);
    return { success: false, error: error.message, receipts: [] };
  }
});

// NEW: Get receipt by ID with items
ipcMain.handle('db:getReceiptById', async (event, receiptId) => {
  try {
    console.log('📦 IPC: Getting receipt by ID:', receiptId);
    const result = await db.getReceiptById(receiptId);
    console.log('📦 IPC: Receipt details:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC getReceiptById error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getSupplierReceipts', async (event, supplierId) => {
  try {
    const result = await db.getSupplierReceipts(supplierId);
    return result;
  } catch (error) {
    console.error('IPC getSupplierReceipts error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:recordSupplierPayment', async (event, paymentData) => {
  try {
    const result = await db.recordSupplierPayment(paymentData);
    return result;
  } catch (error) {
    console.error('IPC recordSupplierPayment error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getInventoryLogs', async () => {
  try {
    const result = await db.getInventoryLogs();
    return result;
  } catch (error) {
    console.error('IPC getInventoryLogs error:', error);
    return { success: false, error: error.message, logs: [] };
  }
});

// ========== NEW SUPPLIER LEDGER/KHATA SYSTEM ==========

// Supplier CRUD operations
ipcMain.handle('db:createSupplier', async (event, supplierData) => {
  try {
    console.log('🏪 IPC: Creating supplier:', supplierData);
    const result = await db.createSupplier(supplierData);
    console.log('🏪 IPC: Supplier created:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC createSupplier error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getAllSuppliers', async () => {
  try {
    console.log('🏪 IPC: Getting all suppliers...');
    const result = await db.getAllSuppliers();
    console.log('🏪 IPC: Suppliers loaded:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC getAllSuppliers error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:updateSupplier', async (event, supplierId, updates) => {
  try {
    console.log('🏪 IPC: Updating supplier:', supplierId, updates);
    const result = await db.updateSupplier(supplierId, updates);
    console.log('🏪 IPC: Supplier updated:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC updateSupplier error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:deleteSupplier', async (event, supplierId) => {
  try {
    console.log('🗑️ IPC: Deleting supplier:', supplierId);
    const result = await db.deleteSupplier(supplierId);
    console.log('🗑️ IPC: Supplier deleted:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC deleteSupplier error:', error);
    return { success: false, error: error.message };
  }
});

// Supplier Ledger operations
ipcMain.handle('db:createSupplierLedgerEntry', async (event, entryData) => {
  try {
    console.log('📝 IPC: Creating ledger entry:', entryData);
    const result = await db.createSupplierLedgerEntry(entryData);
    console.log('📝 IPC: Ledger entry created:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC createSupplierLedgerEntry error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:getSupplierLedger', async (event, supplierId, filters) => {
  try {
    console.log('📖 IPC: Getting supplier ledger:', supplierId, filters);
    const result = await db.getSupplierLedger(supplierId, filters);
    console.log('📖 IPC: Ledger loaded:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC getSupplierLedger error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:updateSupplierLedgerEntry', async (event, entryId, updates) => {
  try {
    console.log('✏️ IPC: Updating ledger entry:', entryId, updates);
    const result = await db.updateSupplierLedgerEntry(entryId, updates);
    console.log('✏️ IPC: Entry updated:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC updateSupplierLedgerEntry error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:deleteSupplierLedgerEntry', async (event, entryId) => {
  try {
    console.log('🗑️ IPC: Deleting ledger entry:', entryId);
    const result = await db.deleteSupplierLedgerEntry(entryId);
    console.log('🗑️ IPC: Entry deleted:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC deleteSupplierLedgerEntry error:', error);
    return { success: false, error: error.message };
  }
});

// Ledger summary and utilities
ipcMain.handle('db:getSupplierLedgerSummary', async () => {
  try {
    console.log('📊 IPC: Getting ledger summary...');
    const result = await db.getSupplierLedgerSummary();
    console.log('📊 IPC: Summary:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC getSupplierLedgerSummary error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:recalculateSupplierBalances', async (event, supplierId) => {
  try {
    console.log('🔄 IPC: Recalculating supplier balances:', supplierId);
    const result = await db.recalculateSupplierBalances(supplierId);
    console.log('🔄 IPC: Balances recalculated:', result);
    return result;
  } catch (error) {
    console.error('❌ IPC recalculateSupplierBalances error:', error);
    return { success: false, error: error.message };
  }
});

console.log('✅ Electron main process started');
console.log('✅ All IPC handlers registered (including Supplier Ledger/Khata system)');
console.log('✅ Receipt handlers registered: getAllReceipts, getReceiptById');