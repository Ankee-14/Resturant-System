import { useEffect, useState, useMemo } from 'react';
import styles from './OrderManagement.module.css';
import { SearchBar } from '../../molecules/SearchBar/SearchBar';
import { DataTable, type Column } from '../../organisms/DataTable/DataTable';
import { Pagination } from '../../molecules/Pagination/Pagination';
import { Modal } from '../../organisms/Modal/Modal';
import { FaEye } from 'react-icons/fa';
import { getOrders, type Order } from '../../../api/order/Order.api';

const ITEMS_PER_PAGE = 10;

export default function OrderManagement() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filtered, setFiltered] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    try {
      const response = await getOrders();

      // Handle various possible response structures
      let orderList = [];
      if (Array.isArray(response)) {
        orderList = response;
      } else if (response && response.data && Array.isArray(response.data.content)) {
        orderList = response.data.content;
      } else if (response && response.content && Array.isArray(response.content)) {
        orderList = response.content;
      } else if (response && response.data && Array.isArray(response.data)) {
        orderList = response.data;
      }

      setOrders(orderList);
      setCurrentPage(1);
    } catch (err) {
      console.error('Failed to load orders', err);
    }
  };

  // Derived filtered list
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    const df = dateFrom ? new Date(dateFrom) : null;
    const dt = dateTo ? new Date(dateTo) : null;

    const f = orders.filter(o => {
      if (q) {
        const inId = o.id.toString().includes(q);
        const inTable = (o.tableNumber || '').toLowerCase().includes(q);
        const inSteward = (o.stewardName || '').toLowerCase().includes(q);
        if (!inId && !inTable && !inSteward) return false;
      }

      if (statusFilter !== 'All' && o.status !== statusFilter) return false;

      if (o.createdDateTime) {
        const placed = new Date(o.createdDateTime);
        if (!isNaN(placed.getTime())) {
          if (df && placed < df) return false;
          if (dt) {
            dt.setHours(23, 59, 59, 999);
            if (placed > dt) return false;
          }
        }
      }

      return true;
    });

    setFiltered(f);
    setCurrentPage(1);
  }, [orders, searchQuery, statusFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const pageData = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const columns: Column<Order>[] = useMemo(() => [
    { header: 'Order ID', accessor: (o) => `ORD-${o.id}` },
    { header: 'Date & Time', accessor: (o) => o.createdDateTime || '-' },
    { header: 'Table', accessor: (o) => o.tableNumber || '-' },
    { header: 'Steward', accessor: (o) => o.stewardName || '-' },
    { header: 'Order Type', accessor: (o) => o.orderType || '-' },
    {
      header: 'Status', accessor: (o) => (
        <span className={`${styles.statusBadge} ${o.status === 'ACCEPTED' || o.status === 'PLACED' ? styles.paid : styles.unpaid}`}>
          {o.status || 'N/A'}
        </span>
      )
    },
    { header: 'Total Amount', accessor: (o) => `Rs.${(o.grandTotal || 0).toFixed(2)}` },
    {
      header: 'Action', accessor: (o) => (
        <div className={styles.actions}>
          <button className={styles.actionBtn} title="View" onClick={() => { setSelectedOrder(o); setIsViewOpen(true); }}><FaEye size={20} /></button>

        </div>
      )
    }
  ], [orders]);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Order Management</h1>
      </div>

      <div className={styles.toolbar}>
        <SearchBar placeholder="Search by ID, table or steward..." onSearch={(v) => setSearchQuery(v)} />

        <div className={styles.filters}>
          <select className={styles.select} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option>All</option>
            <option value="PLACE_ORDER">Place Order</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="PENDING">Pending</option>
            <option value="READY_TO_SERVE">Ready to Serve</option>
            <option value="READY_TO_ORDER">Picked (Completed)</option>
            {/* Add more status options as discovered */}
          </select>

          <input className={styles.dateInput} type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          <input className={styles.dateInput} type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
      </div>

      <DataTable columns={columns} data={pageData} keyExtractor={(o) => o.id.toString()} />

      <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />

      <Modal isOpen={isViewOpen} onClose={() => setIsViewOpen(false)} title="Order Details">
        {selectedOrder && (
          <div className={styles.orderDetailContent}>
            <div className={styles.detailGrid}>
              <div className={styles.detailItem}><strong>Order ID:</strong> ORD-{selectedOrder.id}</div>
              <div className={styles.detailItem}><strong>Date:</strong> {selectedOrder.createdDateTime || 'N/A'}</div>
              <div className={styles.detailItem}><strong>Type:</strong> {selectedOrder.orderType}</div>
              <div className={styles.detailItem}><strong>Status:</strong> {selectedOrder.status}</div>
              <div className={styles.detailItem}><strong>Table:</strong> {selectedOrder.tableNumber || 'N/A'}</div>
              <div className={styles.detailItem}><strong>Steward:</strong> {selectedOrder.stewardName || 'N/A'}</div>
            </div>

            <div className={styles.itemListContainer}>
              <h3>Item List</h3>
              <table className={styles.itemTable}>
                <thead>
                  <tr>
                    <th>Item Name</th>
                    <th>Price</th>
                    <th>Qty</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.orderItems.map((it, idx) => (
                    <tr key={idx}>
                      <td>{it.itemName}</td>
                      <td>Rs.{it.price.toFixed(2)}</td>
                      <td>{it.quantity}</td>
                      <td>Rs.{(it.price * it.quantity).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={styles.orderSummary}>
              <div className={styles.summaryRow}>
                <span>Sub Total:</span>
                <strong>Rs.{selectedOrder.subTotal?.toFixed(2) || '0.00'}</strong>
              </div>
              <div className={styles.summaryRow}>
                <span>Grand Total:</span>
                <strong>Rs.{(selectedOrder.grandTotal || 0).toFixed(2)}</strong>
              </div>
            </div>
          </div>
        )}
      </Modal>


    </div>
  );
}
