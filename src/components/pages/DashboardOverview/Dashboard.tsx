import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import Header from '../../organisms/Header/Header';
import SettingsSidebar from '../../organisms/SettingsSidebar/SettingsSidebar';
import OrderPanel from '../../organisms/OrderPanel/OrderPanel';
import AdminDashboard from '../AdminDashboard/AdminDashboard';
import StewardDashboard from '../StewardDashboard/StewardDashboard';
import ChefDashboard from '../ChefDashboard/ChefDashboard';
import FoodContentManagement from '../FoodContentManagement/FoodContentManagement';
import UserManagement from '../UserManagement/UserManagement';
import { RoleList as RoleManagement } from '../RoleManagement/RoleList';
import RolePrivileges from '../RolePrivileges/RolePrivileges';
import RestaurantPrivileges from '../RestaurantPrivileges/RestaurantPrivileges';
import UserPrivileges from '../UserPrivileges/UserPrivileges';
import EmailSettings from '../emailSettings/EmailSettings';
import TaxManagement from '../TaxManagement/TaxManagement';
import RestaurantList from "../RestaurantManagement/RestaurantList"; // default import
import TableManagement from '../TableManagement/TableManagement';
import { getAllTables } from '../../../api/tableManagement/TableManagement.api';
import OrderManagement from '../OrderManagement/OrderManagement';
import { createOrder, updateOrderSummary } from '../../../api/order/Order.api';
import type { StatusStats } from '../../molecules/StatusSummary/StatusSummary';
import ConfirmModal from '../../organisms/Modal/ConfirmModal';
import { useOrderNotifications } from '../../../contexts/OrderNotificationContext';

type Role = 'admin' | 'steward' | 'chef';

// Order item type
interface OrderItem {
  id?: string;
  orderItemId?: number;
  foodId?: number;
  name: string;
  price: number;
  quantity: number;
  isRejected?: boolean;
}

// Placed order type for previous orders history
export interface PlacedOrder {
  id: string;
  orderItems: OrderItem[];
  orderType: 'dine-in' | 'take-away';
  table: string;
  steward: string;
  placedAt: Date;
  status: 'placed' | 'preparing' | 'completed';
  apiOrderId?: number;
}

// Generate unique order ID
const generateOrderId = () => `ORD-${Date.now().toString(36).toUpperCase()}`;

// Total available tables
// Total available tables removed (now dynamic)


// Settings-related views
const SETTINGS_VIEWS = [
  'user-management',
  'role-management',
  'role-privileges',
  'user-privileges',
  'restaurant-privilege',
  'email-settings',
  'tax-settings',
  'restaurant-management',
  'table-management',
  'order-management',
  'food-content'
];

function Dashboard() {
  const { clearRejectedOrder } = useOrderNotifications();

  const [searchParams, setSearchParams] = useSearchParams();
  const roleFromUrl = searchParams.get('role') as Role | null;
  const viewFromUrl = searchParams.get('view');
  const [userRole] = useState<Role>(roleFromUrl || 'admin');

  const getDefaultView = () => {
    if (userRole === 'steward') return 'steward-dashboard';
    if (userRole === 'chef') return 'chef-dashboard';
    return 'admin-dashboard';
  };

  const [activeView, setActiveView] = useState(viewFromUrl || getDefaultView());
  const [showSettingsSidebar, setShowSettingsSidebar] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState('');

  // Single order state
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [orderType, setOrderType] = useState<'dine-in' | 'take-away'>('dine-in');
  const [table, setTable] = useState('');
  const [steward, setSteward] = useState('');
  const [totalTables, setTotalTables] = useState(0);

  // Fetch total tables for statistics
  useEffect(() => {
    const fetchTotalTables = async () => {
      try {
        const response = await getAllTables(0, 100); // Fetch all to get total count
        setTotalTables(response.data?.totalElements || 0);
      } catch (err) {
        console.error('Failed to fetch total tables', err);
      }
    };
    fetchTotalTables();
  }, [activeView]); // Re-fetch when switching views to keep stats fresh

  // Previous orders history
  const [previousOrders, setPreviousOrders] = useState<PlacedOrder[]>([]);

  // Calculate status summary stats
  const statusStats: StatusStats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaysOrders = previousOrders.filter(order => {
      const orderDate = new Date(order.placedAt);
      orderDate.setHours(0, 0, 0, 0);
      return orderDate.getTime() === today.getTime();
    });

    const todaysSales = todaysOrders.reduce((sum, order) => {
      return sum + order.orderItems.reduce((orderSum, item) => orderSum + (item.price * item.quantity), 0);
    }, 0);

    const tablesOccupied = new Set(
      previousOrders
        .filter(o => o.status !== 'completed' && o.table)
        .map(o => o.table)
    ).size;

    const ordersInPreparation = previousOrders.filter(o => o.status === 'preparing').length;

    return {
      todaysSales,
      totalOrdersToday: todaysOrders.length,
      tablesOccupied,
      tablesFree: Math.max(0, totalTables - tablesOccupied),
      ordersInPreparation
    };
  }, [previousOrders]);

  // Note: Back navigation prevention removed to allow normal in-app navigation.
  // If login-page back prevention is needed, handle it in the Login component instead.

  // Sync activeView when URL params change (for back/forward navigation)
  useEffect(() => {
    if (viewFromUrl && viewFromUrl !== activeView) {
      setActiveView(viewFromUrl);
    }
  }, [viewFromUrl]);

  // Auto-open sidebar when navigating to a settings view
  useEffect(() => {
    if (SETTINGS_VIEWS.includes(activeView)) {
      setShowSettingsSidebar(true);
    }
    // Update search params when activeView changes
    const newParams = new URLSearchParams(searchParams);
    newParams.set('view', activeView);
    setSearchParams(newParams, { replace: false });
  }, [activeView]);

  const handleOrderTypeChange = (newType: 'dine-in' | 'take-away') => {
    if (userRole === 'steward') return;
    setOrderType(newType);
  };

  const handleNavigate = (view: string) => {
    setActiveView(view);
    if (!SETTINGS_VIEWS.includes(view)) {
      setShowSettingsSidebar(false);
    }
  };

  const handleSettingsClick = () => {
    setShowSettingsSidebar(!showSettingsSidebar);
    if (!showSettingsSidebar && !SETTINGS_VIEWS.includes(activeView)) {
      setActiveView('role-management');
    }
  };

  const handleRoleChange = (role: Role) => {
    let newView = 'admin-dashboard';
    if (role === 'steward') newView = 'steward-dashboard';
    else if (role === 'chef') newView = 'chef-dashboard';

    setActiveView(newView);
    setSearchParams({ role, view: newView });
    setShowSettingsSidebar(false);
  };

  // Add item to order
  const addToOrder = (item: any) => {
    setOrderItems(prev => {
      const existing = prev.find(p => p.name === item.name);
      if (existing) {
        return prev.map(p => p.name === item.name ? { ...p, quantity: p.quantity + 1 } : p);
      }
      return [...prev, {
        name: item.name,
        price: item.price,
        quantity: 1,
        foodId: typeof item.id === 'number' ? item.id : parseInt(String(item.id))
      }];
    });
  };

  const incrementItem = (name: string) => {
    setOrderItems(prev => prev.map(p => p.name === name ? { ...p, quantity: p.quantity + 1 } : p));
  };

  const decrementItem = (name: string) => {
    setOrderItems(prev =>
      prev
        .map(p => p.name === name ? { ...p, quantity: p.quantity - 1 } : p)
        .filter(p => p.quantity > 0)
    );
  };

  // Clear current order
  const clearOrder = () => {
    setOrderItems([]);
    setTable('');
    setSteward('');
    setLoadingRejectedOrderId(null);
    setLoadedOrderData(null);
  };

  // New Order button handler - resets current order
  const handleNewOrder = () => {
    // Save to previous orders if there are items
    if (orderItems.length > 0) {
      const activeOrder: PlacedOrder = {
        id: generateOrderId(),
        orderItems: [...orderItems],
        orderType,
        table,
        steward,
        placedAt: new Date(),
        status: 'placed'
      };
      setPreviousOrders(prev => [activeOrder, ...prev]);
    }

    clearOrder();
    setOrderType('dine-in');
  };

  const [loadingRejectedOrderId, setLoadingRejectedOrderId] = useState<string | null>(null);
  const [loadedOrderData, setLoadedOrderData] = useState<any>(null);

  useEffect(() => {
    const handleLoadRejected = (e: any) => {
      const order = e.detail;
      // Handle both 'items' (from Chef) and 'orderItems' (from Dashboard) property names
      const itemsToLoad = order.items || order.orderItems || [];

      // Mark individual items as rejected if they are in the rejectedItems list
      const mappedItems = itemsToLoad.map((item: any) => {
        const isItemRejected = order.rejectedItems?.some((ri: any) => ri.orderItemId === item.orderItemId || ri.name === item.name);
        return {
          ...item,
          isRejected: isItemRejected,
          // Ensure we carry over orderItemId and foodId
          orderItemId: item.orderItemId,
          foodId: item.foodId
        };
      });

      setOrderItems([...mappedItems]);
      setOrderType(order.orderType?.toLowerCase().replace('_', '-') || 'dine-in');
      setTable(order.table || `Table ${order.tableId || 1}`);
      setSteward(order.stewardName || order.steward || 'Default Steward');
      setLoadingRejectedOrderId(order.id);
      setLoadedOrderData(order);
    };

    window.addEventListener('loadRejectedOrder', handleLoadRejected);
    return () => window.removeEventListener('loadRejectedOrder', handleLoadRejected);
  }, []);

  // Place order and add to previous orders
  const placeOrder = async () => {
    if (orderItems.length === 0) return;

    // Handle Re-Place Order
    if (loadingRejectedOrderId) {
      try {
        console.log('Re-placing/Updating rejected order:', loadingRejectedOrderId);

        // Determine IDs
        const tableId = loadedOrderData?.tableId || parseInt(table.replace(/\D/g, '')) || 1;
        const stewardId = loadedOrderData?.stewardId || 1;

        // Call update API with status: PLACE_ORDER
        const updatePayload: any = {
          tableId,
          stewardId,
          orderType: orderType.toUpperCase().replace('-', '_'),
          status: 'PLACE_ORDER',
          orderItems: orderItems.map((item: any) => {
            if (item.orderItemId) {
              return {
                orderItemId: item.orderItemId,
                quantity: item.quantity,
                status: 'PENDING'
              };
            }
            return {
              foodId: item.foodId || (typeof item.id === 'number' ? item.id : parseInt(String(item.id))) || 1,
              quantity: item.quantity,
              status: 'PENDING'
            };
          }),
          taxIds: loadedOrderData?.taxIds || [1]
        };


        const apiId = loadingRejectedOrderId.replace('ORD-', '');
        await updateOrderSummary(apiId, updatePayload);

        // Clear from rejected orders in context
        clearRejectedOrder(loadingRejectedOrderId);

        // Update local state
        setPreviousOrders(prev => prev.map(o => o.id === loadingRejectedOrderId ? { ...o, status: 'placed', placedAt: new Date() } : o));

        setPlacedOrderId(loadingRejectedOrderId);
        setShowSuccessModal(true);
      } catch (err) {
        console.error('Re-place failed', err);
        alert('Failed to update order. Please try again.');
      } finally {
        handleNewOrder();
        return;
      }
    }

    const localPlacedOrder: PlacedOrder = {
      id: generateOrderId(),
      orderItems: [...orderItems],
      orderType,
      table,
      steward,
      placedAt: new Date(),
      status: 'placed'
    };

    // Optimistically add to previous orders (will be updated when server/order created)
    setPreviousOrders(prev => [localPlacedOrder, ...prev]);

    console.log('Order placed (local):', localPlacedOrder);

    try {
      // 1) Persist order (backend or local fallback)
      // Extract IDs from strings (e.g., "Table 5" -> tableId: 5)
      const tableId = parseInt(localPlacedOrder.table.replace(/\D/g, '')) || 1;
      const stewardId = 1; // Default, should come from steward selection

      const orderResp = await createOrder({
        orderItems: localPlacedOrder.orderItems.map(item => ({
          ...item,
          foodId: item.id ? parseInt(String(item.id)) : 1
        })),
        orderType: localPlacedOrder.orderType,
        table: localPlacedOrder.table,
        tableId: tableId,
        steward: localPlacedOrder.steward,
        stewardId: stewardId,
        taxIds: [1] // Default tax, should come from settings
      });

      const savedOrder = orderResp.data;

      // Replace local optimistic entry with saved order (if IDs differ)
      setPreviousOrders(prev => {
        const others = prev.filter(o => o.id !== localPlacedOrder.id);
        const savedAsPlaced: PlacedOrder = {
          id: String(savedOrder.id),
          orderItems: savedOrder.orderItems.map(i => ({ ...i, id: String(i.id || ''), name: i.itemName || i.name || 'Unknown Item' })),
          orderType: (savedOrder.orderType.toLowerCase().replace('_', '-') as "dine-in" | "take-away") || "dine-in",
          table: savedOrder.table || '',
          steward: savedOrder.steward || '',
          placedAt: savedOrder.placedAt ? new Date(savedOrder.placedAt) : new Date(),
          status: savedOrder.status as any,
          apiOrderId: typeof savedOrder.id === 'number' ? savedOrder.id : undefined
        };
        return [savedAsPlaced, ...others];
      });

      // 2) Notify user
      setPlacedOrderId(String(savedOrder.id));
      setShowSuccessModal(true);

    } catch (err) {
      console.error('Order placement failed', err);
      alert('Failed to place order. Please try again.');
    } finally {
      // Reset for new order
      handleNewOrder();
    }
  };

  // Load a previous order into current order summary
  const loadPreviousOrder = (order: PlacedOrder) => {
    setOrderItems([...order.orderItems]);
    setOrderType(order.orderType);
    setTable(order.table);
    setSteward(order.steward);
  };

  const showOrderPanel = ['admin-dashboard', 'steward-dashboard'].includes(activeView);

  const renderContent = () => {
    switch (activeView) {
      case 'admin-dashboard':
        return <AdminDashboard searchQuery={searchQuery} setSearchQuery={setSearchQuery} onAddToOrder={addToOrder} table={table} steward={steward} orderType={orderType} orderItems={orderItems} statusStats={statusStats} />;
      case 'steward-dashboard':
        return <StewardDashboard searchQuery={searchQuery} setSearchQuery={setSearchQuery} onAddToOrder={addToOrder} />;
      case 'chef-dashboard':
        return <ChefDashboard />;
      case 'food-content':
        return <FoodContentManagement />;
      case 'user-management':
        return <UserManagement />;
      case 'role-management':
        return <RoleManagement />;
      case 'role-privileges':
        return <RolePrivileges />;
      case 'user-privileges':
        return <UserPrivileges />;
      case 'restaurant-privilege':
        return <RestaurantPrivileges />;
      case 'email-settings':
        return <EmailSettings />;
      case 'tax-settings':
        return <TaxManagement />;
      case 'restaurant-management':
        return <RestaurantList />;
      case 'table-management':
        return <TableManagement />;
      case 'order-management':
        return <OrderManagement />;

      default:
        return <AdminDashboard searchQuery={searchQuery} setSearchQuery={setSearchQuery} onAddToOrder={addToOrder} table={table} steward={steward} orderType={orderType} orderItems={orderItems} statusStats={statusStats} />;
    }
  };

  // Cancel order handler
  const cancelRejectedOrder = async () => {
    if (!loadingRejectedOrderId) return;

    try {
      console.log('Cancelling rejected order:', loadingRejectedOrderId);

      // Determine IDs
      const tableId = loadedOrderData?.tableId || parseInt(table.replace(/\D/g, '')) || 1;
      const stewardId = loadedOrderData?.stewardId || 1;
      const grandTotal = orderItems.reduce((acc, item) => acc + (item.price * item.quantity), 0); // Approx total

      // Call update API with status: CANCELLED
      // User requested explicit payload structure for cancellation
      const updatePayload: any = {
        grandTotal: grandTotal,
        orderType: orderType.toUpperCase().replace('-', '_'),
        orderstatus: 'CANCELLED',
        status: 'CANCELLED',
        subtotal: grandTotal,
        resturantTablesId: tableId,
        tableId: tableId,
        stewardId,
        orderItems: orderItems.map((item: any) => {
          if (item.orderItemId) {
            return {
              orderItemId: item.orderItemId,
              quantity: item.quantity,
              status: 'PENDING'
            };
          }
          return {
            foodId: item.foodId || (typeof item.id === 'number' ? item.id : parseInt(String(item.id))) || 1,
            quantity: item.quantity,
            status: 'PENDING'
          };
        }),
        taxIds: loadedOrderData?.taxIds || [1, 2]
      };

      // Use robust ID extraction similar to Header.tsx to ensure we target the correct backend ID
      const orderIdToUse = loadedOrderData?.apiOrderId ||
        (typeof loadedOrderData?.id === 'number' ? loadedOrderData.id :
          (loadingRejectedOrderId.startsWith('ORD-') ? loadingRejectedOrderId.replace('ORD-', '') : loadingRejectedOrderId));

      await updateOrderSummary(orderIdToUse, updatePayload);

      // Clear from rejected orders in context
      clearRejectedOrder(loadingRejectedOrderId);

      // Update local state - maybe mark as cancelled/removed from history or update status?
      setPreviousOrders(prev => prev.map(o => o.id === loadingRejectedOrderId ? { ...o, status: 'cancelled' as any } : o));

      setPlacedOrderId(loadingRejectedOrderId);
      // Optional: Show success modal or just clear?
      clearOrder();
    } catch (err) {
      console.error('Cancellation failed', err);
      alert('Failed to cancel order. Please try again.');
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f5f7' }}>
      <Header activeView={activeView} userRole={userRole} onNavigate={handleNavigate} onRoleChange={handleRoleChange} onSettingsClick={handleSettingsClick} />

      <SettingsSidebar activeView={activeView} onNavigate={handleNavigate} isOpen={showSettingsSidebar && userRole === 'admin'} />

      <div style={{
        display: 'flex',
        paddingTop: '64px',
        paddingLeft: showSettingsSidebar && userRole === 'admin' ? '260px' : '0',
        height: '100vh',
        width: '100%',
        maxWidth: '100%',
        overflow: 'hidden',
        boxSizing: 'border-box',
        transition: 'padding-left 0.2s ease'
      }}>
        <div style={{ flex: 1, minWidth: 0, maxWidth: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {renderContent()}
        </div>

        {showOrderPanel && (
          <OrderPanel
            orderItems={orderItems}
            orderType={userRole === 'steward' ? 'dine-in' : orderType}
            setOrderType={handleOrderTypeChange}
            table={table}
            setTable={setTable}
            steward={steward}
            setSteward={setSteward}
            placeOrder={placeOrder}
            clearOrder={clearOrder}
            onCancelOrder={cancelRejectedOrder}
            incrementItem={incrementItem}
            decrementItem={decrementItem}
            userRole={userRole}
            previousOrders={previousOrders}
            onNewOrder={handleNewOrder}
            onLoadPreviousOrder={loadPreviousOrder}
            isRejectedOrder={!!loadingRejectedOrderId}
          />
        )}
      </div>

      <ConfirmModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title="Success"
        message={`Order ${placedOrderId} placed successfully`}
        showSuccess={true}
      />
    </div>
  );
}

export default Dashboard;

