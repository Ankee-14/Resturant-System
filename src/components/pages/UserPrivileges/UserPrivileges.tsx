import { useState, useEffect } from 'react';
import styles from './UserPrivileges.module.css';
import { getUserPrivileges, updateUserPrivileges } from '../../../api/userPrivileges/UserPrivileges.api';
import { getRestaurant, type Restaurant } from '../../../api/restaurantManagement/RestaurantManagement.api';
import { Modal } from '../../organisms/Modal/Modal';

interface PrivilegeAssignment {
    id: number;
    name: string;
    read: boolean;
    write: boolean;
    maintain: boolean;
}

interface User {
    id: number;
    name: string;
    email?: string;
    role?: string;
}

function UserPrivileges() {
    const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
    const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
    const [users, setUsers] = useState<User[]>([]);
    const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
    const [privileges, setPrivileges] = useState<PrivilegeAssignment[]>([]);
    const [hasChanges, setHasChanges] = useState(false);

    // Fetch restaurants on mount
    useEffect(() => {
        const fetchRestaurants = async () => {
            try {
                const response = await getRestaurant();
                if (response.statusCode === 2000) {
                    setRestaurants(response.data);
                    if (response.data.length > 0) {
                        setSelectedRestaurantId(response.data[0].id?.toString() || '');
                    }
                }
            } catch (error) {
                console.error('Failed to fetch restaurants:', error);
            }
        };
        fetchRestaurants();
    }, []);

    // Fetch users when restaurant is selected
    useEffect(() => {
        if (!selectedRestaurantId) return;

        const fetchUsers = async () => {
            try {
                // Placeholder: This will need to be updated with your actual users API
                // For now, we'll use sample data
                setUsers([
                    { id: 1, name: 'Admin User', email: 'admin@example.com', role: 'Admin' },
                    { id: 2, name: 'Manager User', email: 'manager@example.com', role: 'Manager' },
                    { id: 3, name: 'Staff User', email: 'staff@example.com', role: 'Staff' },
                ]);
                setSelectedUserId(null);
                setPrivileges([]);
            } catch (error) {
                console.error('Failed to fetch users:', error);
            }
        };
        fetchUsers();
    }, [selectedRestaurantId]);

    // Load privileges when user is selected
    useEffect(() => {
        if (!selectedUserId) return;
        setLoading(true);
        setHasChanges(false);

        const fetchPrivileges = async () => {
            try {
                const response = await getUserPrivileges(selectedUserId);
                if (response.statusCode === 2000 && response.data) {
                    const mapped: PrivilegeAssignment[] = Array.isArray(response.data)
                        ? response.data.map((p: any) => ({
                            id: p.id,
                            name: p.name || p.privilege_name,
                            read: p.read || false,
                            write: p.write || false,
                            maintain: p.maintain || false
                        }))
                        : [];
                    setPrivileges(mapped);
                }
            } catch (error) {
                console.error('Failed to fetch user privileges:', error);
                // Set default privileges on error
                setPrivileges([
                    { id: 1, name: 'Dashboard Access', read: true, write: false, maintain: false },
                    { id: 2, name: 'User Management', read: false, write: false, maintain: false },
                    { id: 3, name: 'Role Management', read: false, write: false, maintain: false },
                    { id: 4, name: 'Order Management', read: false, write: false, maintain: false },
                    { id: 5, name: 'Reports', read: false, write: false, maintain: false },
                    { id: 6, name: 'Settings', read: false, write: false, maintain: false },
                ]);
            } finally {
                setLoading(false);
            }
        };

        fetchPrivileges();
    }, [selectedUserId]);

    const handleToggle = (id: number, permission: 'read' | 'write' | 'maintain') => {
        setPrivileges(prev => prev.map(p =>
            p.id === id ? { ...p, [permission]: !p[permission] } : p
        ));
        setHasChanges(true);
    };

    const handleSave = async () => {
        if (!selectedUserId) return;

        setSaving(true);
        try {
            const response = await updateUserPrivileges(selectedUserId, privileges);
            if (response.statusCode === 2000) {
                setHasChanges(false);
                setIsSuccessModalOpen(true);
                setTimeout(() => setIsSuccessModalOpen(false), 3000);
            }
        } catch (error) {
            console.error('Failed to save user privileges:', error);
            alert('Failed to save privileges. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleCloseSuccessModal = () => {
        setIsSuccessModalOpen(false);
    };

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <div className={styles.headerInfo}>
                    <h1 className={styles.title}>User Privileges</h1>
                    <p className={styles.subtitle}>Assign and manage permissions for individual users.</p>
                </div>

                <div className={styles.mainActions}>
                    <div className={styles.restaurantSelectWrapper}>
                        <label className={styles.selectLabel}>Select Restaurant</label>
                        <select
                            className={styles.userSelect}
                            value={selectedRestaurantId || ''}
                            onChange={(e) => setSelectedRestaurantId(e.target.value)}
                        >
                            <option value="">-- Choose a Restaurant --</option>
                            {restaurants.map(restaurant => (
                                <option key={restaurant.id} value={restaurant.id}>
                                    {restaurant.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className={styles.userSelectWrapper}>
                        <label className={styles.selectLabel}>Select User</label>
                        <select
                            className={styles.userSelect}
                            value={selectedUserId || ''}
                            onChange={(e) => setSelectedUserId(parseInt(e.target.value))}
                            disabled={!selectedRestaurantId}
                        >
                            <option value="">-- Choose a User --</option>
                            {users.map(user => (
                                <option key={user.id} value={user.id}>
                                    {user.name} ({user.email})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Save Button */}
            <div className={styles.saveBar}>
                {hasChanges && <span className={styles.changedMessage}>● Unsaved changes</span>}
                <button
                    onClick={handleSave}
                    disabled={!hasChanges || saving || !selectedUserId}
                    className={styles.saveButton}
                >
                    {saving ? 'Saving...' : 'Save Changes'}
                </button>
            </div>

            {/* User Info Card */}
            {selectedUserId && users.find(u => u.id === selectedUserId) && (
                <div className={styles.card}>
                    <div className={styles.userInfo}>
                        <div className={styles.userAvatar}>
                            {users.find(u => u.id === selectedUserId)?.name.charAt(0).toUpperCase()}
                        </div>
                        <div className={styles.userDetails}>
                            <h2 className={styles.userName}>
                                {users.find(u => u.id === selectedUserId)?.name}
                            </h2>
                            <p className={styles.userEmail}>
                                {users.find(u => u.id === selectedUserId)?.email}
                            </p>
                            <p className={styles.userRole}>
                                Role: {users.find(u => u.id === selectedUserId)?.role || 'Not assigned'}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Permissions Card */}
            {loading ? (
                <div className={styles.loadingContainer}>
                    <p>Loading privileges...</p>
                </div>
            ) : (
                <div className={styles.card}>
                    <table className={styles.table}>
                        <thead className={styles.thead}>
                            <tr>
                                <th className={styles.th}>Privilege</th>
                                <th className={`${styles.th} ${styles.center}`}>Read</th>
                                <th className={`${styles.th} ${styles.center}`}>Write</th>
                                <th className={`${styles.th} ${styles.center}`}>Maintain</th>
                            </tr>
                        </thead>
                        <tbody>
                            {privileges.length > 0 ? (
                                privileges.map((privilege) => (
                                    <tr key={privilege.id} className={styles.tr}>
                                        <td className={styles.td}>
                                            <span className={styles.featureName}>{privilege.name}</span>
                                        </td>
                                        <td className={`${styles.td} ${styles.center}`}>
                                            <input
                                                type="checkbox"
                                                className={styles.checkbox}
                                                checked={privilege.read}
                                                disabled={privilege.read}
                                                onChange={() => handleToggle(privilege.id, 'read')}
                                            />
                                        </td>
                                        <td className={`${styles.td} ${styles.center}`}>
                                            <input
                                                type="checkbox"
                                                className={styles.checkbox}
                                                checked={privilege.write}
                                                disabled={privilege.write}
                                                onChange={() => handleToggle(privilege.id, 'write')}
                                            />
                                        </td>
                                        <td className={`${styles.td} ${styles.center}`}>
                                            <input
                                                type="checkbox"
                                                className={styles.checkbox}
                                                checked={privilege.maintain}
                                                disabled={privilege.maintain}
                                                onChange={() => handleToggle(privilege.id, 'maintain')}
                                            />
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={4} className={styles.noPrivileges}>
                                        No privileges found
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Success Modal */}
            {isSuccessModalOpen && (
                <Modal
                    isOpen={isSuccessModalOpen}
                    title="Success"
                    onClose={handleCloseSuccessModal}
                >
                    <div className={styles.modalContent}>
                        <p>✓ User privileges updated successfully</p>
                    </div>
                </Modal>
            )}
        </div>
    );
}

export default UserPrivileges;
