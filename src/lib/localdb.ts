// src/lib/localdb.ts
interface ElectronAPI {
  initializeDatabase: (shopName: string, licenseKey: string, planType: string, licenseExpiry: string) => Promise<any>;
  createUser: (userId: string, password: string, role: string, fullName: string, email: string, phoneNumber: string | null) => Promise<any>;
  loginUser: (userId: string, password: string) => Promise<any>;
  getShopConfig: () => Promise<any>;
  getAllProducts: () => Promise<any>;
  createProduct: (product: any) => Promise<any>;
  updateProduct: (id: string, product: any) => Promise<any>;
  deleteProduct: (id: string) => Promise<any>;
  getAllUsers: () => Promise<any>;
  updateUser: (id: string, updates: any) => Promise<any>;
  deleteUser: (id: string) => Promise<any>;
  createTransaction: (transaction: any) => Promise<any>;
  getTransactions: (filters?: any) => Promise<any>;
  getAnalytics: (startDate?: string, endDate?: string) => Promise<any>;
  updateShopConfig: (updates: any) => Promise<any>;
  checkIfConfigured: () => Promise<any>;
  executeQuery: (query: string, params: any[]) => Promise<any>;
  
  getSupplierItems: (supplierId: string) => Promise<any>;
  upsertSupplierItem: (supplierId: string, itemData: any) => Promise<any>;
  deleteSupplierItem: (itemId: string) => Promise<any>;
  createInventoryReceipt: (receipt: any) => Promise<any>;
  getInventoryReceipts: () => Promise<any>;
  getSupplierReceipts: (supplierId: string) => Promise<any>;
  recordSupplierPayment: (paymentData: any) => Promise<any>;
  getInventoryLogs: () => Promise<any>;
  
  createCustomer: (customer: any) => Promise<any>;
  getAllCustomers: () => Promise<any>;
  updateCustomer: (customerId: string, updates: any) => Promise<any>;
  deleteCustomer: (customerId: string) => Promise<any>;
  createLedgerEntry: (entry: any) => Promise<any>;
  getCustomerLedger: (customerId: string) => Promise<any>;
  
  createSupplier: (supplier: any) => Promise<any>;
  getAllSuppliers: () => Promise<any>;
  updateSupplier: (supplierId: string, updates: any) => Promise<any>;
  deleteSupplier: (supplierId: string) => Promise<any>;
  createSupplierLedgerEntry: (entryData: any) => Promise<any>;
  getSupplierLedger: (supplierId: string, filters?: any) => Promise<any>;
  updateSupplierLedgerEntry: (entryId: string, updates: any) => Promise<any>;
  deleteSupplierLedgerEntry: (entryId: string) => Promise<any>;
  getSupplierLedgerSummary: () => Promise<any>;
  recalculateSupplierBalances: (supplierId: string) => Promise<any>;
  getAllReceipts: (filters?: any) => Promise<any>;
  getReceiptById: (receiptId: string) => Promise<any>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export interface User {
  id: string;
  email: string;
  role: 'admin' | 'counter';
  full_name: string;
  user_id_display: string;
  phone_number?: string;
  profile_photo?: string;
  license_key?: string;
  is_first_login: boolean;
  created_by?: string;
  created_at: string;
  last_login?: string;
  password_hash?: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  category: string;
  price: number;
  gst_rate: number;
  sku: string;
  stock_quantity: number;
  reorder_level: number;
  image_url?: string;
  is_active: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface ShopConfig {
  id: string;
  shop_name: string;
  license_key: string;
  plan_type: 'basic' | 'standard' | 'premium';
  license_email?: string;
  activated_at: string;
  created_at: string;
}

export interface Supplier {
  id: string;
  supplier_name: string;
  phone_number: string;
  address: string;
  total_supplied_value: number;
  total_paid: number;
  advance_payment: number;
  balance: number;
  created_at?: string;
  updated_at?: string;
}

export interface SupplierItem {
  id: string;
  supplier_id: string;
  item_name: string;
  unit: string;
  last_price: number;
  created_at?: string;
  updated_at?: string;
}

export interface SupplierLedgerEntry {
  id: string;
  supplier_id: string;
  entry_date: string;
  entry_type: 'purchase' | 'payment' | 'return' | 'adjustment';
  description: string;
  product_name?: string;
  quantity?: number;
  rate?: number;
  debit_amount: number;
  credit_amount: number;
  balance: number;
  reference_number?: string;
  notes?: string;
  created_by?: string;
  created_at: string;
}

class LocalDB {
  generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  async hashPassword(password: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    const newHash = await this.hashPassword(password);
    return newHash === hash;
  }

  async executeQuery(query: string, params: any[] = []): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      console.log('📝 ExecuteQuery:', query.substring(0, 60) + '...', 'Params:', params);
      
      if (query.includes('SELECT') && query.includes('users') && query.includes('user_id_display')) {
        const result = await window.electronAPI.getAllUsers();
        console.log('📊 getAllUsers result:', result);
        
        if (result.success && result.users) {
          const userId = params[0];
          const user = result.users.find((u: any) => u.user_id_display === userId);
          console.log('🔍 User search for "' + userId + '":', user ? 'FOUND ✓' : 'NOT FOUND ✗');
          
          return { success: true, data: user ? [user] : [] };
        }
        return { success: false, error: 'Failed to fetch users' };
      }

      if (query.includes('SELECT') && query.includes('users') && query.includes('WHERE id')) {
        const result = await window.electronAPI.getAllUsers();
        if (result.success && result.users) {
          const userId = params[0];
          const user = result.users.find((u: any) => u.id === userId);
          console.log('🔍 User by ID:', user ? 'FOUND ✓' : 'NOT FOUND ✗');
          
          if (user) {
            delete user.password_hash;
          }
          
          return { success: true, data: user ? [user] : [] };
        }
        return { success: false, error: 'Failed to fetch users' };
      }

      if (query.includes('UPDATE users') && query.includes('last_login')) {
        console.log('✓ Last login update (handled by backend)');
        return { success: true };
      }
      
      if (query.includes('SELECT') && query.includes('shop_config')) {
        const result = await window.electronAPI.getShopConfig();
        return { success: result.success, data: result.config ? [result.config] : [] };
      }
      
      if (query.includes('SELECT') && query.includes('users') && !query.includes('WHERE')) {
        const result = await window.electronAPI.getAllUsers();
        if (result.success && result.users) {
          result.users.forEach((u: any) => delete u.password_hash);
        }
        return { success: result.success, data: result.users || [] };
      }
      
      if (query.includes('SELECT') && query.includes('products')) {
        const result = await window.electronAPI.getAllProducts();
        return { success: result.success, data: result.products || [] };
      }

      if (query.includes('SELECT') && query.includes('suppliers')) {
        const result = await window.electronAPI.getAllSuppliers();
        return { success: result.success, data: result.suppliers || [] };
      }

      if (query.includes('SELECT') && query.includes('supplier_ledger')) {
        console.warn('⚠️ Use getSupplierLedger() method instead of raw query');
        return { success: true, data: [] };
      }

      if (query.includes('SELECT') && query.includes('inventory_log')) {
        const result = await window.electronAPI.getInventoryLogs();
        return { success: result.success, data: result.logs || [] };
      }

      if (query.includes('SELECT') && query.includes('inventory_receipts')) {
        const result = await window.electronAPI.getInventoryReceipts();
        return { success: result.success, data: result.receipts || [] };
      }

      if (query.includes('UPDATE') && query.includes('shop_config')) {
        const result = await window.electronAPI.updateShopConfig({});
        return { success: result.success };
      }

      console.log('✅ Passing query to backend executeQuery');
      return await window.electronAPI.executeQuery(query, params);
      
    } catch (error) {
      console.error('❌ executeQuery error:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  from(table: string) {
    return {
      select: (columns = '*') => ({
        eq: (column: string, value: any) => this.selectWhere(table, column, value),
        gte: (column: string, value: any) => this.selectWhere(table, column, value, '>='),
        lte: (column: string, value: any) => this.selectWhere(table, column, value, '<='),
        order: (column: string, options?: { ascending: boolean }) => this.selectAll(table),
      }),
      insert: (data: any) => this.insert(table, data),
      update: (data: any) => ({
        eq: (column: string, value: any) => this.update(table, data, column, value),
      }),
      delete: () => ({
        eq: (column: string, value: any) => this.delete(table, column, value),
      }),
    };
  }

  private async selectAll(table: string) {
    switch (table) {
      case 'products':
        const products = await window.electronAPI.getAllProducts();
        return { data: products.products || [], error: null };
      case 'users':
        const users = await window.electronAPI.getAllUsers();
        return { data: users.users || [], error: null };
      case 'transactions':
        const transactions = await window.electronAPI.getTransactions();
        return { data: transactions.transactions || [], error: null };
      case 'suppliers':
        const suppliers = await window.electronAPI.getAllSuppliers();
        return { data: suppliers.suppliers || [], error: null };
      default:
        return { data: [], error: null };
    }
  }

  private async selectWhere(table: string, column: string, value: any, operator = '=') {
    const result = await this.selectAll(table);
    if (result.data) {
      const filtered = result.data.filter((item: any) => {
        if (operator === '>=') return item[column] >= value;
        if (operator === '<=') return item[column] <= value;
        return item[column] === value;
      });
      return { data: filtered, error: null };
    }
    return result;
  }

  private async insert(table: string, data: any) {
    try {
      switch (table) {
        case 'products':
          await window.electronAPI.createProduct(data);
          break;
        case 'suppliers':
          await window.electronAPI.createSupplier(data);
          break;
        default:
          console.warn('Insert not implemented for table:', table);
      }
      return { error: null };
    } catch (error) {
      return { error };
    }
  }

  private async update(table: string, data: any, column: string, value: any) {
    try {
      switch (table) {
        case 'products':
          await window.electronAPI.updateProduct(value, data);
          break;
        case 'users':
          await window.electronAPI.updateUser(value, data);
          break;
        case 'suppliers':
          await window.electronAPI.updateSupplier(value, data);
          break;
        default:
          console.warn('Update not implemented for table:', table);
      }
      return { error: null };
    } catch (error) {
      return { error };
    }
  }

  private async delete(table: string, column: string, value: any) {
    try {
      switch (table) {
        case 'products':
          await window.electronAPI.deleteProduct(value);
          break;
        case 'users':
          await window.electronAPI.deleteUser(value);
          break;
        case 'suppliers':
          await window.electronAPI.deleteSupplier(value);
          break;
        default:
          console.warn('Delete not implemented for table:', table);
      }
      return { error: null };
    } catch (error) {
      return { error };
    }
  }

  async initializeDatabase(shopName: string, licenseKey: string, planType: 'basic' | 'standard' | 'premium', licenseExpiry: string) {
    return await window.electronAPI.initializeDatabase(shopName, licenseKey, planType, licenseExpiry);
  }

  async createUser(userId: string, password: string, role: 'admin' | 'counter', fullName: string, email: string, phoneNumber: string | null = null) {
    return await window.electronAPI.createUser(userId, password, role, fullName, email, phoneNumber);
  }

  async loginUser(userId: string, password: string) {
    return await window.electronAPI.loginUser(userId, password);
  }

  async getShopConfig() {
    return await window.electronAPI.getShopConfig();
  }

  async checkIfConfigured() {
    return await window.electronAPI.checkIfConfigured();
  }

  async updateShopConfig(updates: any) {
    return await window.electronAPI.updateShopConfig(updates);
  }

  async getAllProducts() {
    return await window.electronAPI.getAllProducts();
  }

  async createProduct(product: any) {
    return await window.electronAPI.createProduct(product);
  }

  async updateProduct(id: string, updates: any) {
    return await window.electronAPI.updateProduct(id, updates);
  }

  async deleteProduct(id: string) {
    return await window.electronAPI.deleteProduct(id);
  }

  async getAllUsers() {
    return await window.electronAPI.getAllUsers();
  }

  async updateUser(id: string, updates: any) {
    return await window.electronAPI.updateUser(id, updates);
  }

  async deleteUser(id: string) {
    return await window.electronAPI.deleteUser(id);
  }

  async createTransaction(transaction: any) {
    return await window.electronAPI.createTransaction(transaction);
  }

  async getTransactions(filters?: any) {
    return await window.electronAPI.getTransactions(filters);
  }

  async getAnalytics(startDate?: string, endDate?: string) {
    return await window.electronAPI.getAnalytics(startDate, endDate);
  }

  async getSupplierItems(supplierId: string) {
    try {
      return await window.electronAPI.getSupplierItems(supplierId);
    } catch (error) {
      console.error('Error getting supplier items:', error);
      return { success: false, error: String(error), items: [] };
    }
  }

  async upsertSupplierItem(supplierId: string, itemData: any) {
    try {
      return await window.electronAPI.upsertSupplierItem(supplierId, itemData);
    } catch (error) {
      console.error('Error upserting supplier item:', error);
      return { success: false, error: String(error) };
    }
  }

  async deleteSupplierItem(itemId: string) {
    try {
      return await window.electronAPI.deleteSupplierItem(itemId);
    } catch (error) {
      console.error('Error deleting supplier item:', error);
      return { success: false, error: String(error) };
    }
  }

  async createInventoryReceipt(data: any) {
    try {
      console.log('📦 Creating inventory receipt:', data);
      const result = await window.electronAPI.createInventoryReceipt(data);
      console.log('📦 Receipt creation result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error creating inventory receipt:', error);
      return { success: false, error: String(error) };
    }
  }

  async getSupplierReceipts(supplierId: string) {
    try {
      return await window.electronAPI.getSupplierReceipts(supplierId);
    } catch (error) {
      console.error('Error getting supplier receipts:', error);
      return { success: false, error: String(error), receipts: [] };
    }
  }

  async recordSupplierPayment(data: {
    supplier_id: string;
    amount: number;
    description?: string;
    created_by?: string;
  }) {
    try {
      return await window.electronAPI.recordSupplierPayment(data);
    } catch (error) {
      console.error('Error recording supplier payment:', error);
      return { success: false, error: String(error) };
    }
  }

  async createSupplier(data: {
    supplier_name: string;
    phone_number?: string;
    address?: string;
    advance_payment?: number;
    created_by?: string;
  }) {
    try {
      console.log('🏪 Creating supplier:', data);
      const result = await window.electronAPI.createSupplier(data);
      console.log('🏪 Supplier creation result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error creating supplier:', error);
      return { success: false, error: String(error) };
    }
  }

  async getAllSuppliers() {
    try {
      console.log('🏪 Getting all suppliers...');
      const result = await window.electronAPI.getAllSuppliers();
      console.log('🏪 Suppliers result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error getting suppliers:', error);
      return { success: false, error: String(error), suppliers: [] };
    }
  }

  async updateSupplier(supplierId: string, updates: {
    supplier_name?: string;
    phone_number?: string;
    address?: string;
  }) {
    try {
      console.log('🏪 Updating supplier:', supplierId, updates);
      const result = await window.electronAPI.updateSupplier(supplierId, updates);
      console.log('🏪 Update result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error updating supplier:', error);
      return { success: false, error: String(error) };
    }
  }

  async getAllReceipts(filters?: any) {
    try {
      console.log('📦 Getting all receipts with filters:', filters);
      const result = await window.electronAPI.getAllReceipts(filters);
      console.log('📦 Receipts result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error getting receipts:', error);
      return { success: false, error: String(error), receipts: [] };
    }
  }

  async getReceiptById(receiptId: string) {
    try {
      console.log('📦 Getting receipt by ID:', receiptId);
      const result = await window.electronAPI.getReceiptById(receiptId);
      console.log('📦 Receipt details:', result);
      return result;
    } catch (error) {
      console.error('❌ Error getting receipt by ID:', error);
      return { success: false, error: String(error) };
    }
  }

  async addSupplierPayment(data: {
    supplier_id: string;
    amount: number;
    payment_mode: string;
    description?: string;
    created_by?: string;
  }) {
    try {
      console.log('💰 Adding supplier payment:', data);
      return await this.createSupplierLedgerEntry({
        supplier_id: data.supplier_id,
        entry_type: 'payment',
        description: data.description || 'Payment received',
        credit_amount: data.amount,
        reference_number: `PAY-${Date.now()}`,
        notes: `Payment via ${data.payment_mode}`,
        created_by: data.created_by
      });
    } catch (error) {
      console.error('❌ Error adding supplier payment:', error);
      return { success: false, error: String(error) };
    }
  }

  async deleteSupplier(supplierId: string) {
    try {
      console.log('🗑️ Deleting supplier:', supplierId);
      const result = await window.electronAPI.deleteSupplier(supplierId);
      console.log('🗑️ Delete result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error deleting supplier:', error);
      return { success: false, error: String(error) };
    }
  }

  async createSupplierLedgerEntry(data: {
    supplier_id: string;
    entry_type: 'purchase' | 'payment' | 'return' | 'adjustment';
    entry_date?: string;
    description: string;
    product_name?: string;
    quantity?: number;
    rate?: number;
    debit_amount?: number;
    credit_amount?: number;
    reference_number?: string;
    notes?: string;
    created_by?: string;
  }) {
    try {
      console.log('📝 Creating ledger entry:', data);
      const result = await window.electronAPI.createSupplierLedgerEntry(data);
      console.log('📝 Ledger entry result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error creating ledger entry:', error);
      return { success: false, error: String(error) };
    }
  }

  async getSupplierLedger(supplierId: string, filters?: {
    startDate?: string;
    endDate?: string;
  }) {
    try {
      console.log('📖 Getting supplier ledger:', supplierId, filters);
      const result = await window.electronAPI.getSupplierLedger(supplierId, filters);
      console.log('📖 Ledger result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error getting supplier ledger:', error);
      return { success: false, error: String(error), ledger: [] };
    }
  }

  async updateSupplierLedgerEntry(entryId: string, updates: {
    entry_date?: string;
    entry_type?: 'purchase' | 'payment' | 'return' | 'adjustment';
    description?: string;
    product_name?: string;
    quantity?: number;
    rate?: number;
    debit_amount?: number;
    credit_amount?: number;
    reference_number?: string;
    notes?: string;
  }) {
    try {
      console.log('✏️ Updating ledger entry:', entryId, updates);
      const result = await window.electronAPI.updateSupplierLedgerEntry(entryId, updates);
      console.log('✏️ Update result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error updating ledger entry:', error);
      return { success: false, error: String(error) };
    }
  }

  async deleteSupplierLedgerEntry(entryId: string) {
    try {
      console.log('🗑️ Deleting ledger entry:', entryId);
      const result = await window.electronAPI.deleteSupplierLedgerEntry(entryId);
      console.log('🗑️ Delete result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error deleting ledger entry:', error);
      return { success: false, error: String(error) };
    }
  }

  async getSupplierLedgerSummary() {
    try {
      console.log('📊 Getting ledger summary...');
      const result = await window.electronAPI.getSupplierLedgerSummary();
      console.log('📊 Summary result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error getting ledger summary:', error);
      return { 
        success: false, 
        error: String(error),
        summary: {
          total_suppliers: 0,
          total_payable: 0,
          total_receivable: 0,
          net_balance: 0
        }
      };
    }
  }

  async recalculateSupplierBalances(supplierId: string) {
    try {
      console.log('🔄 Recalculating supplier balances:', supplierId);
      const result = await window.electronAPI.recalculateSupplierBalances(supplierId);
      console.log('🔄 Recalculation result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error recalculating balances:', error);
      return { success: false, error: String(error) };
    }
  }

  // ========== NEW LICENSE VALIDATION METHODS ==========

  async validateLicenseKey(enteredKey: string): Promise<boolean> {
    const masterKey = import.meta.env.VITE_MASTER_LICENSE_KEY;
    console.log('🔑 Validating license key...');
    return enteredKey.trim() === masterKey;
  }

  async checkLicenseExpiry(): Promise<{
    isExpired: boolean;
    expiresAt?: string;
    daysRemaining?: number;
  }> {
    try {
      const config = await this.getShopConfig();
      
      if (!config.success || !config.config) {
        return { isExpired: false };
      }

      const licenseExpiry = config.config.license_expiry;
      if (!licenseExpiry) {
        return { isExpired: false };
      }

      const expiryDate = new Date(licenseExpiry);
      const now = new Date();
      const isExpired = expiryDate < now;
      
      const timeDiff = expiryDate.getTime() - now.getTime();
      const daysRemaining = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

      console.log('📅 License expiry check:', {
        expiryDate: expiryDate.toLocaleDateString(),
        isExpired,
        daysRemaining
      });

      return {
        isExpired,
        expiresAt: licenseExpiry,
        daysRemaining
      };
    } catch (error) {
      console.error('❌ Error checking license expiry:', error);
      return { isExpired: false };
    }
  }

  async getUserCount(): Promise<number> {
    try {
      const result = await this.getAllUsers();
      if (result.success && result.users) {
        return result.users.length;
      }
      return 0;
    } catch (error) {
      console.error('❌ Error getting user count:', error);
      return 0;
    }
  }

  async canCreateUser(planType: 'basic' | 'standard' | 'premium'): Promise<{
    allowed: boolean;
    currentCount: number;
    maxUsers: number;
    message?: string;
  }> {
    const USER_LIMITS = {
      basic: 2,
      standard: 3,
      premium: 999999 // Unlimited
    };

    try {
      const currentCount = await this.getUserCount();
      const maxUsers = USER_LIMITS[planType];
      const allowed = currentCount < maxUsers;

      return {
        allowed,
        currentCount,
        maxUsers,
        message: allowed 
          ? undefined 
          : `User limit reached. ${planType.toUpperCase()} plan allows maximum ${maxUsers} users.`
      };
    } catch (error) {
      console.error('❌ Error checking user limit:', error);
      return {
        allowed: false,
        currentCount: 0,
        maxUsers: USER_LIMITS[planType],
        message: 'Error checking user limit'
      };
    }
  }

  async reactivateLicense(licenseKey: string): Promise<{
    success: boolean;
    message?: string;
  }> {
    try {
      const isValid = await this.validateLicenseKey(licenseKey);
      
      if (!isValid) {
        return {
          success: false,
          message: 'Invalid license key'
        };
      }

      // Calculate new expiry (1 year from now)
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);

      // Update license expiry in config
      const result = await this.updateShopConfig({
        license_expiry: expiryDate.toISOString(),
        license_key: licenseKey
      });

      if (result.success) {
        return {
          success: true,
          message: `License reactivated successfully. Valid until ${expiryDate.toLocaleDateString()}`
        };
      }

      return {
        success: false,
        message: 'Failed to reactivate license'
      };
    } catch (error) {
      console.error('❌ Error reactivating license:', error);
      return {
        success: false,
        message: String(error)
      };
    }
  }

  raw(sql: string) {
    return sql;
  }
}

export const localDB = new LocalDB();