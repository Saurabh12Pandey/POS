import { useState, useEffect } from 'react';
import { localDB as supabase } from '../../lib/localdb';
import { useAuth } from '../../contexts/AuthContext';
import {
  Package, TrendingDown, TrendingUp, AlertTriangle, Search, Plus,
  Truck, DollarSign, Eye, X, User, Phone, MapPin, FileText, Edit2, Trash2, Calendar
} from 'lucide-react';

interface Supplier {
  id: string;
  supplier_name: string;
  phone_number: string;
  address: string;
  total_supplied_value: number;
  total_paid: number;
  advance_payment: number;
  balance: number;
  created_at: string;
  updated_at: string;
}

interface InventoryReceipt {
  id: string;
  receipt_number: string;
  supplier_id: string;
  supplier_name: string;
  receipt_date: string;
  total_amount: number;
  payment_mode: string;
  notes?: string;
  items?: ReceiptItem[];
  created_at: string;
}

interface ReceiptItem {
  id: string;
  receipt_id: string;
  item_name: string;
  quantity: number;
  unit: string;
  price_per_unit: number;
}

interface InventoryManagementProps {
  planType: string;
}

const UNITS = ['Kg', 'Liter', 'Piece', 'Box', 'Carton', 'Dozen', 'Gram', 'ML', 'Packet', 'Bundle'];

export default function InventoryManagement({ planType }: InventoryManagementProps) {
  const { user } = useAuth();
  const [activeView, setActiveView] = useState<'suppliers' | 'receive'>('suppliers');
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [receipts, setReceipts] = useState<InventoryReceipt[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<InventoryReceipt | null>(null);
  const [showAddSupplierModal, setShowAddSupplierModal] = useState(false);
  const [showReceiveGoodsModal, setShowReceiveGoodsModal] = useState(false);
  const [showSupplierDetailsModal, setShowSupplierDetailsModal] = useState(false);
  const [showEditSupplierModal, setShowEditSupplierModal] = useState(false);
  const [showReceiptDetailsModal, setShowReceiptDetailsModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [supplierForm, setSupplierForm] = useState({
    supplier_name: '',
    phone_number: '',
    address: ''
  });
  const [receiptForm, setReceiptForm] = useState({
    supplier_id: '',
    supplier_name: '',
    payment_mode: 'cash',
    notes: '',
    items: [] as { item_name: string; quantity: number; unit: string; price_per_unit: number; }[]
  });

  useEffect(() => {
    loadSuppliers();
    loadReceipts();
  }, []);

  const loadSuppliers = async () => {
    const result = await supabase.getAllSuppliers();
    if (result.success && result.suppliers) {
      setSuppliers(result.suppliers);
    }
  };

  const loadReceipts = async () => {
    const result = await supabase.getAllReceipts();
    if (result.success && result.receipts) {
      setReceipts(result.receipts as InventoryReceipt[]);
    }
  };

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await supabase.createSupplier(supplierForm);
    if (result.success) {
      setShowAddSupplierModal(false);
      setSupplierForm({ supplier_name: '', phone_number: '', address: '' });
      loadSuppliers();
      alert('✅ Supplier added successfully!');
    } else {
      alert('Failed to add supplier: ' + result.error);
    }
  };

  const handleEditSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier) return;
    const result = await supabase.updateSupplier(selectedSupplier.id, supplierForm);
    if (result.success) {
      setShowEditSupplierModal(false);
      setSelectedSupplier(null);
      setSupplierForm({ supplier_name: '', phone_number: '', address: '' });
      loadSuppliers();
      alert('✅ Supplier updated successfully!');
    } else {
      alert('Failed to update supplier: ' + result.error);
    }
  };

  const handleDeleteSupplier = async (supplierId: string) => {
    if (!confirm('Are you sure you want to delete this supplier?')) return;
    const result = await supabase.deleteSupplier(supplierId);
    if (result.success) {
      loadSuppliers();
      setShowSupplierDetailsModal(false);
      alert('✅ Supplier deleted successfully!');
    } else {
      alert('Failed to delete supplier: ' + result.error);
    }
  };

  const addItemToReceipt = () => {
    setReceiptForm({
      ...receiptForm,
      items: [...receiptForm.items, { item_name: '', quantity: 0, unit: 'Kg', price_per_unit: 0 }]
    });
  };

  const updateReceiptItem = (index: number, field: string, value: any) => {
    const newItems = [...receiptForm.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setReceiptForm({ ...receiptForm, items: newItems });
  };

  const removeReceiptItem = (index: number) => {
    const newItems = receiptForm.items.filter((_, i) => i !== index);
    setReceiptForm({ ...receiptForm, items: newItems });
  };

  const handleReceiveGoods = async (e: React.FormEvent) => {
    e.preventDefault();
    if (receiptForm.items.length === 0) {
      alert('Please add at least one item');
      return;
    }
    const hasEmptyItems = receiptForm.items.some(item => !item.item_name.trim() || item.price_per_unit === 0);
    if (hasEmptyItems) {
      alert('Please fill in all item names and prices');
      return;
    }
    const totalAmount = receiptForm.items.reduce((sum, item) => sum + (item.quantity * item.price_per_unit), 0);
    const receiptData = {
      supplier_id: receiptForm.supplier_id,
      receipt_date: new Date().toISOString().split('T')[0],
      total_amount: totalAmount,
      payment_mode: receiptForm.payment_mode,
      notes: receiptForm.notes,
      items: receiptForm.items.map(item => ({
        item_name: item.item_name,
        quantity: item.quantity,
        unit: item.unit,
        price_per_unit: item.price_per_unit
      })),
      created_by: user?.id
    };
    const result = await supabase.createInventoryReceipt(receiptData);
    if (result.success) {
      setShowReceiveGoodsModal(false);
      setReceiptForm({ supplier_id: '', supplier_name: '', payment_mode: 'cash', notes: '', items: [] });
      loadSuppliers();
      loadReceipts();
      alert(`✅ Goods received successfully!\nReceipt: ${result.receipt_number}\nTotal: ₹${totalAmount.toFixed(2)}\n\n💡 Check Ledger (Khata) to see updated supplier balance!`);
    } else {
      alert('Failed to receive goods: ' + result.error);
    }
  };

  const viewReceiptDetails = async (receipt: InventoryReceipt) => {
    const result = await supabase.getReceiptById(receipt.id);
    if (result.success && result.receipt) {
      setSelectedReceipt(result.receipt as InventoryReceipt);
      setShowReceiptDetailsModal(true);
    }
  };

  const viewSupplierDetails = async (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setShowSupplierDetailsModal(true);
  };

  const openEditSupplierModal = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setSupplierForm({
      supplier_name: supplier.supplier_name,
      phone_number: supplier.phone_number,
      address: supplier.address
    });
    setShowEditSupplierModal(true);
  };

  const filteredSuppliers = suppliers.filter(supplier =>
    supplier.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.phone_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.address?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredReceipts = receipts.filter(receipt =>
    receipt.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    receipt.receipt_number?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalSuppliers = suppliers.length;
  const totalOutstanding = suppliers.reduce((sum, s) => {
    const balance = s.balance || 0;
    return sum + (balance > 0 ? balance : 0);
  }, 0);
  const totalReceived = receipts.reduce((sum, r) => sum + (r.total_amount || 0), 0);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Inventory Management</h2>
        <p className="text-sm text-gray-600">Manage suppliers and receive goods</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Suppliers</p>
              <p className="text-2xl font-bold text-gray-800 mt-1">{totalSuppliers}</p>
            </div>
            <Truck className="w-10 h-10 text-blue-600 opacity-20" />
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Goods Received</p>
              <p className="text-2xl font-bold text-green-600 mt-1">₹{totalReceived.toLocaleString('en-IN')}</p>
            </div>
            <Package className="w-10 h-10 text-green-600 opacity-20" />
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Outstanding Balance</p>
              <p className="text-2xl font-bold text-red-600 mt-1">₹{totalOutstanding.toLocaleString('en-IN')}</p>
            </div>
            <AlertTriangle className="w-10 h-10 text-red-600 opacity-20" />
          </div>
        </div>
      </div>

      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveView('suppliers')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            activeView === 'suppliers' ? 'bg-swiggy-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Suppliers
        </button>
        <button
          onClick={() => setActiveView('receive')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            activeView === 'receive' ? 'bg-swiggy-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Receive Goods History
        </button>
      </div>
      {activeView === 'suppliers' && (
        <div>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-gray-800">All Suppliers</h3>
              <p className="text-sm text-gray-600 mt-1">Manage your suppliers • View in Ledger (Khata) for transaction details</p>
            </div>
            <button onClick={() => setShowAddSupplierModal(true)} className="flex items-center gap-2 px-4 py-2 bg-swiggy-600 text-white rounded-lg hover:bg-swiggy-700 transition-colors">
              <Plus className="w-5 h-5" />
              Add Supplier
            </button>
          </div>

          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search suppliers..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSuppliers.map((supplier) => {
              const balance = supplier.balance || 0;
              const isOwing = balance > 0;
              const isAdvance = balance < 0;
              return (
                <div key={supplier.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                        <Truck className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">{supplier.supplier_name}</h4>
                        {supplier.phone_number && <p className="text-xs text-gray-500">{supplier.phone_number}</p>}
                      </div>
                    </div>
                    <button onClick={() => openEditSupplierModal(supplier)} className="p-2 text-gray-400 hover:text-swiggy-600 transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
                  {supplier.address && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                      <MapPin className="w-4 h-4" />
                      <span className="truncate">{supplier.address}</span>
                    </div>
                  )}
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Total Supplied:</span>
                      <span className="font-semibold text-gray-800">₹{(supplier.total_supplied_value || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Total Paid:</span>
                      <span className="font-semibold text-green-600">₹{(supplier.total_paid || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-sm pt-2 border-t">
                      <span className="text-gray-600 font-medium">Balance:</span>
                      <span className={`font-bold ${isOwing ? 'text-red-600' : isAdvance ? 'text-blue-600' : 'text-green-600'}`}>
                        {isOwing && '+'}
                        {isAdvance && '-'}
                        ₹{Math.abs(balance).toLocaleString('en-IN')}
                      </span>
                    </div>
                    {isOwing && <p className="text-xs text-red-600 mt-1">⚠️ Shop owes supplier</p>}
                    {isAdvance && <p className="text-xs text-blue-600 mt-1">💰 Advance given to supplier</p>}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => viewSupplierDetails(supplier)} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm">
                      <Eye className="w-4 h-4" />
                      View
                    </button>
                    <button
                      onClick={() => {
                        setReceiptForm({ ...receiptForm, supplier_id: supplier.id, supplier_name: supplier.supplier_name });
                        setShowReceiveGoodsModal(true);
                      }}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-swiggy-600 text-white rounded-lg hover:bg-swiggy-700 transition-colors text-sm"
                    >
                      <Package className="w-4 h-4" />
                      Receive
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {filteredSuppliers.length === 0 && (
            <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
              <Truck className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">{searchTerm ? 'No suppliers found matching your search' : 'No suppliers yet. Add your first supplier!'}</p>
            </div>
          )}
        </div>
      )}

      {activeView === 'receive' && (
        <div>
          <div className="mb-6">
            <div>
              <h3 className="text-xl font-bold text-gray-800">Goods Receipt History</h3>
              <p className="text-sm text-gray-600 mt-1">{receipts.length} receipts • All transactions sync with Ledger (Khata)</p>
            </div>
          </div>
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search receipts by supplier or receipt number..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Receipt #</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Supplier</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Payment Mode</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Items</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredReceipts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                        {searchTerm ? 'No receipts found matching your search' : 'No receipts yet'}
                      </td>
                    </tr>
                  ) : (
                    filteredReceipts.map((receipt) => (
                      <tr key={receipt.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{receipt.receipt_number || 'N/A'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{receipt.supplier_name || 'N/A'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {receipt.receipt_date ? new Date(receipt.receipt_date).toLocaleDateString('en-IN') : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-800">
                          ₹{(receipt.total_amount || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            receipt.payment_mode === 'cash' ? 'bg-green-100 text-green-800' :
                            receipt.payment_mode === 'credit' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {receipt.payment_mode || 'cash'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{receipt.items?.length || 0} items</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <button onClick={() => viewReceiptDetails(receipt)} className="text-blue-600 hover:text-blue-800" title="View Details">
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {showAddSupplierModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="p-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Add New Supplier</h3>
              <form onSubmit={handleAddSupplier} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Supplier Name *</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="text"
                      required
                      value={supplierForm.supplier_name}
                      onChange={(e) => setSupplierForm({ ...supplierForm, supplier_name: e.target.value })}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500"
                      placeholder="Enter supplier name"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="tel"
                      value={supplierForm.phone_number}
                      onChange={(e) => setSupplierForm({ ...supplierForm, phone_number: e.target.value })}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500"
                      placeholder="+91 XXXXX XXXXX"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 text-gray-400 w-4 h-4" />
                    <textarea
                      value={supplierForm.address}
                      onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500"
                      placeholder="Enter address"
                      rows={3}
                    />
                  </div>
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="submit" className="flex-1 bg-swiggy-600 text-white py-2 rounded-lg font-semibold hover:bg-swiggy-700 transition-colors">
                    Add Supplier
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddSupplierModal(false);
                      setSupplierForm({ supplier_name: '', phone_number: '', address: '' });
                    }}
                    className="flex-1 bg-gray-200 text-gray-800 py-2 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showEditSupplierModal && selectedSupplier && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="p-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Edit Supplier</h3>
              <form onSubmit={handleEditSupplier} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Supplier Name *</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="text"
                      required
                      value={supplierForm.supplier_name}
                      onChange={(e) => setSupplierForm({ ...supplierForm, supplier_name: e.target.value })}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500"
                      placeholder="Enter supplier name"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="tel"
                      value={supplierForm.phone_number}
                      onChange={(e) => setSupplierForm({ ...supplierForm, phone_number: e.target.value })}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500"
                      placeholder="+91 XXXXX XXXXX"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 text-gray-400 w-4 h-4" />
                    <textarea
                      value={supplierForm.address}
                      onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500"
                      placeholder="Enter address"
                      rows={3}
                    />
                  </div>
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="submit" className="flex-1 bg-swiggy-600 text-white py-2 rounded-lg font-semibold hover:bg-swiggy-700 transition-colors">
                    Update Supplier
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditSupplierModal(false);
                      setSelectedSupplier(null);
                      setSupplierForm({ supplier_name: '', phone_number: '', address: '' });
                    }}
                    className="flex-1 bg-gray-200 text-gray-800 py-2 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {showReceiveGoodsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Receive Goods from Supplier</h3>
              <form onSubmit={handleReceiveGoods} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Select Supplier *</label>
                    <select
                      required
                      value={receiptForm.supplier_id}
                      onChange={(e) => {
                        const supplier = suppliers.find(s => s.id === e.target.value);
                        setReceiptForm({ ...receiptForm, supplier_id: e.target.value, supplier_name: supplier?.supplier_name || '' });
                      }}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500"
                    >
                      <option value="">Select a supplier</option>
                      {suppliers.map(s => (
                        <option key={s.id} value={s.id}>{s.supplier_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Payment Mode</label>
                    <select
                      value={receiptForm.payment_mode}
                      onChange={(e) => setReceiptForm({ ...receiptForm, payment_mode: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500"
                    >
                      <option value="cash">Cash</option>
                      <option value="upi">UPI</option>
                      <option value="card">Card</option>
                      <option value="credit">Credit (Pay Later)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                  <textarea
                    value={receiptForm.notes}
                    onChange={(e) => setReceiptForm({ ...receiptForm, notes: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-swiggy-500"
                    placeholder="Add any notes..."
                    rows={2}
                  />
                </div>
                <div className="border-t pt-4">
                  <div className="flex items-center justify-between mb-4">
                    <p className="font-medium text-gray-700">Items Received</p>
                    <button type="button" onClick={addItemToReceipt} className="flex items-center gap-1 text-sm text-swiggy-600 hover:text-swiggy-700">
                      <Plus className="w-4 h-4" />
                      Add Item
                    </button>
                  </div>
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {receiptForm.items.map((item, index) => (
                      <div key={index} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="grid grid-cols-12 gap-3">
                          <div className="col-span-4">
                            <label className="block text-xs font-medium text-gray-600 mb-1">Item Name *</label>
                            <input
                              type="text"
                              value={item.item_name}
                              onChange={(e) => updateReceiptItem(index, 'item_name', e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-swiggy-500"
                              placeholder="e.g. Milk, Rice, Oil"
                              required
                            />
                          </div>
                          <div className="col-span-2">
                            <label className="block text-xs font-medium text-gray-600 mb-1">Quantity *</label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.quantity}
                              onChange={(e) => updateReceiptItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                              className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-swiggy-500"
                              placeholder="10"
                              required
                            />
                          </div>
                          <div className="col-span-2">
                            <label className="block text-xs font-medium text-gray-600 mb-1">Unit *</label>
                            <select
                              value={item.unit}
                              onChange={(e) => updateReceiptItem(index, 'unit', e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-swiggy-500"
                              required
                            >
                              {UNITS.map(unit => (
                                <option key={unit} value={unit}>{unit}</option>
                              ))}
                            </select>
                          </div>
                          <div className="col-span-3">
                            <label className="block text-xs font-medium text-gray-600 mb-1">Price/Unit *</label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.price_per_unit}
                              onChange={(e) => updateReceiptItem(index, 'price_per_unit', parseFloat(e.target.value) || 0)}
                              className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-swiggy-500"
                              placeholder="50"
                              required
                            />
                          </div>
                          <div className="col-span-1 flex items-end">
                            <button type="button" onClick={() => removeReceiptItem(index)} className="text-red-600 hover:text-red-800 p-2">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div className="mt-2 text-right">
                          <span className="text-xs text-gray-600">Total: </span>
                          <span className="text-sm font-semibold text-gray-800">₹{(item.quantity * item.price_per_unit).toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                    {receiptForm.items.length === 0 && (
                      <div className="text-center py-8 text-gray-500 text-sm bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                        No items added yet. Click "Add Item" to start.
                      </div>
                    )}
                  </div>
                </div>
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold text-gray-700">Total Amount:</span>
                    <span className="text-2xl font-bold text-gray-900">
                      ₹{receiptForm.items.reduce((sum, item) => sum + (item.quantity * item.price_per_unit), 0).toFixed(2)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-2">💡 This will automatically update the supplier's ledger balance</p>
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={receiptForm.items.length === 0}
                    className="flex-1 bg-swiggy-600 text-white py-3 rounded-lg font-semibold hover:bg-swiggy-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Receive Goods
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowReceiveGoodsModal(false);
                      setReceiptForm({ supplier_id: '', supplier_name: '', payment_mode: 'cash', notes: '', items: [] });
                    }}
                    className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showReceiptDetailsModal && selectedReceipt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">Receipt Details</h3>
                  <p className="text-sm text-gray-600 mt-1">Receipt #{selectedReceipt.receipt_number}</p>
                </div>
                <button onClick={() => setShowReceiptDetailsModal(false)} className="text-gray-500 hover:text-gray-700">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="space-y-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600 mb-1">Supplier</p>
                      <p className="font-semibold text-gray-800">{selectedReceipt.supplier_name}</p>
                    </div>
                    <div>
                      <p className="text-gray-600 mb-1">Date</p>
                      <p className="font-semibold text-gray-800">{new Date(selectedReceipt.receipt_date).toLocaleDateString('en-IN')}</p>
                    </div>
                    <div>
                      <p className="text-gray-600 mb-1">Payment Mode</p>
                      <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                        selectedReceipt.payment_mode === 'cash' ? 'bg-green-100 text-green-800' :
                        selectedReceipt.payment_mode === 'credit' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {selectedReceipt.payment_mode}
                      </span>
                    </div>
                    <div>
                      <p className="text-gray-600 mb-1">Total Amount</p>
                      <p className="font-bold text-xl text-gray-800">₹{selectedReceipt.total_amount.toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                  {selectedReceipt.notes && (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-gray-600 mb-1 text-sm">Notes</p>
                      <p className="text-gray-800">{selectedReceipt.notes}</p>
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="font-semibold text-gray-800 mb-3">Items Received</h4>
                  <div className="space-y-2">
                    {selectedReceipt.items && selectedReceipt.items.length > 0 ? (
                      selectedReceipt.items.map((item, index) => (
                        <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                          <div>
                            <p className="font-medium text-gray-800">{item.item_name}</p>
                            <p className="text-sm text-gray-600">{item.quantity} {item.unit} × ₹{item.price_per_unit}</p>
                          </div>
                          <p className="font-semibold text-gray-800">₹{(item.quantity * item.price_per_unit).toFixed(2)}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-center py-4">No items found</p>
                    )}
                  </div>
                </div>
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <p className="text-sm text-blue-800">
                    💡 This transaction is automatically reflected in the supplier's ledger. Check <strong>Ledger (Khata)</strong> for complete transaction history.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSupplierDetailsModal && selectedSupplier && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-gray-800">{selectedSupplier.supplier_name}</h3>
                  <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                    {selectedSupplier.phone_number && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-4 h-4" />
                        {selectedSupplier.phone_number}
                      </span>
                    )}
                    {selectedSupplier.address && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {selectedSupplier.address}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setShowSupplierDetailsModal(false);
                      openEditSupplierModal(selectedSupplier);
                    }}
                    className="p-2 text-gray-500 hover:text-swiggy-600 transition-colors"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button onClick={() => handleDeleteSupplier(selectedSupplier.id)} className="p-2 text-gray-500 hover:text-red-600 transition-colors">
                    <Trash2 className="w-5 h-5" />
                  </button>
                  <button onClick={() => setShowSupplierDetailsModal(false)} className="text-gray-500 hover:text-gray-700">
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                  <p className="text-xs text-orange-700 mb-1">Total Supplied</p>
                  <p className="text-xl font-bold text-orange-600">₹{(selectedSupplier.total_supplied_value || 0).toLocaleString('en-IN')}</p>
                </div>
                <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                  <p className="text-xs text-green-700 mb-1">Total Paid</p>
                  <p className="text-xl font-bold text-green-600">₹{(selectedSupplier.total_paid || 0).toLocaleString('en-IN')}</p>
                </div>
                <div className={`rounded-lg p-4 border ${
                  (selectedSupplier.balance || 0) > 0 ? 'bg-red-50 border-red-200' :
                  (selectedSupplier.balance || 0) < 0 ? 'bg-blue-50 border-blue-200' : 'bg-green-50 border-green-200'
                }`}>
                  <p className="text-xs text-gray-700 mb-1">
                    {(selectedSupplier.balance || 0) > 0 ? 'Shop Owes' : (selectedSupplier.balance || 0) < 0 ? 'Advance Given' : 'Balance'}
                  </p>
                  <p className={`text-xl font-bold ${
                    (selectedSupplier.balance || 0) > 0 ? 'text-red-600' :
                    (selectedSupplier.balance || 0) < 0 ? 'text-blue-600' : 'text-green-600'
                  }`}>
                    ₹{Math.abs(selectedSupplier.balance || 0).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
              <div className="text-center py-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border-2 border-blue-200">
                <FileText className="w-12 h-12 text-blue-600 mx-auto mb-3" />
                <p className="font-semibold text-gray-800 mb-2">View Complete Transaction History</p>
                <p className="text-sm text-gray-600 mb-4">See all purchases, payments, and balance details in the Ledger (Khata) system</p>
                <button onClick={() => setShowSupplierDetailsModal(false)} className="px-6 py-2 bg-swiggy-600 text-white rounded-lg hover:bg-swiggy-700 transition-colors font-medium">
                  Go to Ledger (Khata)
                </button>
              </div>
              <div className="mt-4 bg-yellow-50 rounded-lg p-4 border border-yellow-200">
                <p className="text-sm text-yellow-800">
                  <strong>💡 How it works:</strong> When you receive goods from this supplier, the transaction automatically appears in their ledger with all item details. When you make a payment, it reduces their balance automatically.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}