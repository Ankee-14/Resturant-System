import { useState, useEffect } from "react";
import styles from "../FoodContentManagement/FoodContentManagement.module.css";
import type {
  addTableRequest,
  UpdateTableRequest,
} from "../../../api/tableManagement/TableManagement.api";
import {
  getAllTables,
  deleteTable,
  createTable,
  updateTable,
} from "../../../api/tableManagement/TableManagement.api";
import { Pagination } from "../../molecules/Pagination/Pagination";
import ConfirmModal from '../../organisms/Modal/ConfirmModal';
import { FiEdit } from 'react-icons/fi';
import { MdDelete } from 'react-icons/md';
import { SearchBar } from '../../molecules/SearchBar/SearchBar';

type Status = "Reserved" | "Unreserved";

interface TableItem {
  id: number;
  tableNumber: string;
  guestCount: number;
  status: Status;
}

function filterTables(list: TableItem[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter(t => {
    const tableNum = String(t.tableNumber).toLowerCase();
    const status = t.status.toLowerCase();
    const guest = String(t.guestCount).toLowerCase();
    return tableNum.includes(q) || status.includes(q) || guest.includes(q);
  });
}

export default function TableManagement() {
  const [tables, setTables] = useState<TableItem[]>([]);
  const [, setError] = useState<string | null>(null);
  const [filteredTables, setFilteredTables] = useState<TableItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<any | null>(null);

  // confirm modal state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTitle, setConfirmTitle] = useState('');
  const [confirmMessage, setConfirmMessage] = useState('');
  const [confirmConfirmText, setConfirmConfirmText] = useState('Confirm');
  const [confirmShowSuccess, setConfirmShowSuccess] = useState(false);
  const [confirmAction, setConfirmAction] = useState<(() => Promise<void>) | undefined>(undefined);

  const [form, setForm] = useState<Partial<TableItem>>({
    tableNumber: undefined,
    guestCount: undefined,
    status: "Unreserved",
  });

  const ITEMS_PER_PAGE = 10;
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    setFilteredTables(filterTables(tables, searchQuery));
  }, [tables, searchQuery]);

  //fetch tables api
  const fetchTables = async (page = 0) => {
    try {
      const response = await getAllTables(page, ITEMS_PER_PAGE);

      if (!response.data?.content) {
        console.error("No content array in response");
        return;
      }

      const fetchedTables: TableItem[] = response.data.content.map(
        (t: any) => ({
          id: Number(t.id),
          tableNumber: t.tableNumber,
          guestCount: t.guestCount,
          status: t.status ? "Reserved" : "Unreserved", // boolean → Status
        })
      );

      setTables(fetchedTables);
      setTotalPages(response.data.totalPages || 0);
    } catch (error) {
      console.error("Error fetching tables:", error);
    }
  };

  useEffect(() => {
    fetchTables(currentPage - 1);
  }, [currentPage]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      tableNumber: undefined,
      guestCount: undefined,
      status: "Unreserved",
    });
    setIsModalOpen(true);
  };

  const openEdit = (t: TableItem) => {
    setEditingId(t.id);
    setForm({ ...t });
    setIsModalOpen(true);
  };

  const closeModal = () => setIsModalOpen(false);

  const validateForm = () => {
    if (form.tableNumber === undefined || form.guestCount === undefined) {
      setConfirmTitle('Error');
      setConfirmMessage("Please fill in all required fields");
      setConfirmShowSuccess(false);
      setConfirmConfirmText('OK');
      setConfirmAction(undefined);
      setConfirmOpen(true);
      return false;
    }

    return true;
  };

  //handle save api
  const handleSave = async () => {
    if (!validateForm()) return;
    const payload: addTableRequest = {
      tableNumber: form.tableNumber!,
      guestCount: form.guestCount!,
      status: form.status === "Reserved",
    };
    try {
      const response = await createTable(payload);
      console.log({ response });

      // show consistent success popup
      closeModal();
      setConfirmTitle('Success');
      setConfirmMessage('Created successfully');
      setConfirmShowSuccess(true);
      setConfirmAction(undefined);
      setConfirmConfirmText('OK');
      setConfirmOpen(true);

      await fetchTables(currentPage - 1);
      setError(response.data.statusMessage);
    } catch (err: any) {
      console.error("API Error:", err);

      const backendMessage =
        err?.response?.data?.data?.[0]?.message ||
        err?.response?.data?.statusMessage ||
        "Something went wrong";

      setError(backendMessage);

      setConfirmTitle('Error');
      setConfirmMessage(backendMessage);
      setConfirmShowSuccess(false);
      setConfirmAction(undefined);
      setConfirmConfirmText('Close');
      setConfirmOpen(true);
    }
    closeModal();
  };

  //handle update api
  const handleUpdate = async () => {
    if (!validateForm()) return;

    const payload: UpdateTableRequest = {
      tableNumber: form.tableNumber!,
      guestCount: form.guestCount!,
      status: form.status === "Reserved",
    };

    try {
      await updateTable(editingId, payload);

      // success popup
      setConfirmTitle('Success');
      setConfirmMessage('Updated successfully');
      setConfirmShowSuccess(true);
      setConfirmAction(undefined);
      setConfirmConfirmText('OK');
      setConfirmOpen(true);

      await fetchTables(currentPage - 1);
      setError(null);
      closeModal();
    } catch (err: any) {
      console.error("Error updating table:", err);

      const backendMessage =
        err?.response?.data?.data?.[0]?.message ||
        err?.response?.data?.statusMessage ||
        "Update failed";

      setError(backendMessage);

      setConfirmTitle('Error');
      setConfirmMessage(backendMessage);
      setConfirmShowSuccess(false);
      setConfirmAction(undefined);
      setConfirmConfirmText('Close');
      setConfirmOpen(true);
    }
  };

  //handle delete api
  const handleDelete = async (id: number) => {
    try {
      await deleteTable(id);

      // show success inside confirm modal
      setConfirmMessage('Deleted successfully');
      setConfirmTitle('Success');
      setConfirmShowSuccess(true);

      await fetchTables(currentPage - 1);
    } catch (err: any) {
      console.error("Error deleting table:", err);
      const backend = err?.response?.data?.statusMessage || err?.message || 'Delete failed';

      setConfirmTitle('Error');
      setConfirmMessage(backend);
      setConfirmShowSuccess(false);
      setConfirmConfirmText('OK');
      setConfirmAction(undefined);
      setConfirmOpen(true);
    }
  };

  return (
    <div className={styles.pageContainer}>
      <div className={styles.mainContent}>
        <div className={styles.pageHeader}>
          <div>
            <h1 className={styles.pageTitle}>Table Management</h1>
            <p className={styles.pageSubtitle}>
              Manage table numbers and seating configuration
            </p>
          </div>
          <button className={styles.addBtn} onClick={openAdd}>
            + Add Table
          </button>
        </div>
        <div className={styles.toolbar}>
          <SearchBar placeholder="Search by table number, status, or guest count..." onSearch={(val) => { setSearchQuery(val); }} />
        </div>
        <div className={styles.section}>
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead className={styles.thead}>
                <tr>
                  <th className={styles.th}>Table Number</th>
                  <th className={styles.th}>Guest Count</th>
                  <th className={styles.th}>Status</th>
                  <th className={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTables.length === 0 ? (
                  <tr><td colSpan={4} className={styles.emptyState}>{searchQuery ? `No tables match "${searchQuery}"` : 'No tables available'}</td></tr>
                ) : (
                  filteredTables.map((t) => (
                    <tr key={t.id} className={styles.tr}>
                      <td className={styles.td}>{t.tableNumber}</td>
                      <td className={styles.td}>{t.guestCount}</td>
                      <td className={styles.td}>
                        <span
                          className={`${styles.statusBadge} ${t.status === "Reserved"
                            ? styles.active
                            : styles.inactive
                            }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className={styles.td}>
                        <div className={styles.actions}>
                          <button
                            className={styles.actionBtn}
                            onClick={() => openEdit(t)}
                            title="Edit"
                          >
                            <FiEdit size={20} aria-hidden="true" />
                          </button>
                          <button
                            className={styles.actionBtn}
                            onClick={() => {
                              setConfirmTitle('Confirm Delete');
                              setConfirmMessage('Are you sure you want to delete this table?');
                              setConfirmConfirmText('Delete');
                              setConfirmShowSuccess(false);
                              setConfirmAction(() => async () => {
                                try {
                                  await handleDelete(t.id);
                                } catch (e) {
                                  throw e;
                                }
                              });

                              setConfirmOpen(true);
                            }}
                            title="Delete"
                          >
                            <MdDelete size={20} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>

        {/* Modal */}
        {isModalOpen && (
          <div className={styles.modalOverlay} onClick={closeModal}>
            <div
              className={styles.modalContent}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.modalHeader}>
                <h2 className={styles.modalTitle}>
                  {editingId ? "Edit" : "Add"} Table
                </h2>
                <button className={styles.closeBtn} onClick={closeModal}>
                  ×
                </button>
              </div>

              <div className={styles.form}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Table Number</label>
                  <input
                    className={styles.input}
                    type="text"
                    value={form.tableNumber ?? ""}
                    disabled={!!editingId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        tableNumber: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Guest Count</label>
                  <input
                    className={styles.input}
                    type="number"
                    min={1}
                    value={form.guestCount ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        guestCount: Number(e.target.value),
                      }))
                    }
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label}>Status</label>
                  <select
                    className={styles.select}
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as Status,
                      }))
                    }
                  >
                    <option value="Reserved">Reserved</option>
                    <option value="Unreserved">Unreserved</option>
                  </select>
                </div>

                <div className={styles.formActions}>
                  <button className={styles.cancelBtn} onClick={closeModal}>
                    Cancel
                  </button>
                  <button
                    className={styles.saveBtn}
                    onClick={editingId ? handleUpdate : handleSave}
                  >
                    {editingId ? "Update" : "Save"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <ConfirmModal
          isOpen={confirmOpen}
          onClose={() => { setConfirmOpen(false); setConfirmShowSuccess(false); }}
          title={confirmTitle}
          message={confirmMessage}
          confirmText={confirmConfirmText}
          showSuccess={confirmShowSuccess}
          onConfirm={confirmAction}
        />
      </div>
    </div>
  );
}
