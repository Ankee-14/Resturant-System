import instance from "../instance";

// ========== INTERFACES ==========

export interface OrderItemRequest {
  foodId: number;
  quantity: number;
  price: number;
  status?: string;
}

export interface OrderItemUpdate {
  orderItemId?: number;
  foodId?: number;
  quantity: number;
  status: string;
}

export interface OrderItem {
  id?: number | string;
  itemName?: string;
  name?: string;
  foodId?: number;
  quantity: number;
  price: number;
  status?: string | null;
}

export interface Order {
  id: number | string;
  tableId?: number;
  tableNumber?: string;
  table?: string;
  stewardId?: number;
  stewardName?: string;
  steward?: string;
  orderItems: OrderItem[];
  subTotal?: number | null;
  taxTotal?: number | null;
  taxIds?: number[];
  grandTotal?: number;
  orderType: string;
  status: string | null;
  createdDateTime?: string;
  placedAt?: string;
}

export interface PlaceOrderRequest {
  grandTotal: number;
  orderType: string;
  orderstatus: string;
  subtotal: number;
  resturantTablesId: number;
  stewardId: number;
  taxIds: number[];
  orderItems: {
    foodId: number;
    quantity: number;
  }[];
}

export interface UpdateOrderRequest {
  tableId?: number;
  stewardId?: number;
  orderItems: OrderItemUpdate[];
  taxIds?: number[];
  orderType?: string;
  status: string;
}

export interface ApiResponse<T> {
  statusCode: number;
  statusMessage: string;
  data: T;
}

export interface PaginatedResponse<T> {
  content: T[];
  empty: boolean;
  first: boolean;
  last: boolean;
  number: number;
  numberOfElements: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// ========== API FUNCTIONS ==========

// ---------- GET ORDERS (list) ----------
export const getOrders = async (): Promise<any> => {
  try {
    const response = await instance.get<any>('settings/orders');
    // The interceptor returns the full axios response object
    // If the backend returns a flat array, it will be in response.data
    // If it returns ApiResponse wrapper, it will also be in response.data
    return response.data;
  } catch (err) {
    console.error("Failed to fetch orders via API", err);
    throw err;
  }
};

// ---------- POST ORDER (Place Order) ----------
export const placeOrderSummary = async (payload: PlaceOrderRequest): Promise<ApiResponse<any>> => {
  try {
    const response = await instance.post<ApiResponse<any>>('settings/ordersummary/added', payload);
    return response.data;
  } catch (err) {
    console.error("Failed to place order", err);
    throw err;
  }
};

// ---------- PUT ORDER (Update Order) ----------
export const updateOrderSummary = async (id: number | string, payload: UpdateOrderRequest): Promise<ApiResponse<any>> => {
  try {
    const response = await instance.put<ApiResponse<any>>(`settings/ordersummary/${id}`, payload);
    return response.data;
  } catch (err) {
    console.error("Failed to update order", err);
    throw err;
  }
};

// ---------- Legacy createOrder for Dashboard compatibility ----------
export const createOrder = async (payload: any): Promise<ApiResponse<Order>> => {
  // Map to new API format
  const orderItems = payload.orderItems || [];

  const subtotal = orderItems.reduce((sum: number, item: any) => sum + (item.price * item.quantity), 0);

  const requestBody: PlaceOrderRequest = {
    grandTotal: subtotal, // Will be calculated with tax on backend
    orderType: payload.orderType === 'dine-in' ? 'DINE_IN' : 'TAKE_AWAY',
    orderstatus: 'PLACE_ORDER',
    subtotal: subtotal,
    resturantTablesId: payload.tableId || 1,
    stewardId: payload.stewardId || 1,
    taxIds: payload.taxIds || [1],
    orderItems: orderItems.map((item: any) => ({
      foodId: item.foodId || item.id || 1,
      quantity: item.quantity || 1
    }))
  };

  try {
    const response = await placeOrderSummary(requestBody);

    // Map response back to Order format for Dashboard
    const order: Order = {
      id: response.data.id || `ORD-${Date.now().toString(36).toUpperCase()}`,
      orderItems: orderItems,
      orderType: payload.orderType,
      table: payload.table,
      tableId: payload.tableId,
      steward: payload.steward,
      stewardId: payload.stewardId,
      placedAt: new Date().toISOString(),
      createdDateTime: new Date().toLocaleString(),
      status: 'PLACE_ORDER',
      grandTotal: response.data.grandTotal || subtotal,
      subTotal: subtotal,
      taxIds: payload.taxIds
    };

    return {
      statusCode: 2000,
      statusMessage: 'Order placed successfully',
      data: order
    };
  } catch (err) {
    // Fallback to local storage if API fails
    const order: Order = {
      id: `ORD-${Date.now().toString(36).toUpperCase()}`,
      orderItems: orderItems,
      orderType: payload.orderType,
      table: payload.table,
      steward: payload.steward,
      placedAt: new Date().toISOString(),
      createdDateTime: new Date().toLocaleString(),
      status: 'PLACE_ORDER',
      grandTotal: subtotal
    };

    // Save locally
    const existing = JSON.parse(localStorage.getItem('local_orders') || '[]') as Order[];
    localStorage.setItem('local_orders', JSON.stringify([order, ...existing]));

    return {
      statusCode: 2000,
      statusMessage: 'Created locally',
      data: order
    };
  }
};

// ---------- GET ORDER BY ID ----------
export const getOrderById = async (id: string | number): Promise<ApiResponse<Order>> => {
  try {
    const resp = await instance.get<ApiResponse<Order>>(`/orders/${id}`);
    return resp.data;
  } catch (err) {
    throw err;
  }
};

// ---------- DELETE ORDER ----------
export const deleteOrderById = async (id: number | string): Promise<ApiResponse<null>> => {
  try {
    const response = await instance.delete<ApiResponse<null>>(`/orders/${id}`);
    return response.data;
  } catch (err) {
    throw err;
  }
};

// ---------- UPDATE ORDER STATUS (legacy) ----------
export const updateOrderStatus = async (id: number | string, status: string): Promise<ApiResponse<any>> => {
  try {
    const response = await instance.patch(`/orders/${id}`, { status });
    return response.data;
  } catch (err) {
    throw err;
  }
};
