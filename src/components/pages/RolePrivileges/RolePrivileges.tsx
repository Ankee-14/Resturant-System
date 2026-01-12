import { useState } from 'react';
import styles from './RolePrivileges.module.css';

type Role = 'admin' | 'steward' | 'chef';
type Permission = 'read' | 'write' | 'maintain';

interface FeaturePermissions {
  feature: string;
  read: boolean;
  write: boolean;
  maintain: boolean;
}

const FEATURES = [
  'Dashboard Access',
  'Users',
  'Roles',
  'Orders',
  'Reports',
  'Settings',
  'Restaurant Management',
  'Categories',
  'Kitchen Orders',
  'Table Management',
  'Tax Management',
  'Menu Items',
];

// Default permissions per role
const getDefaultPermissions = (role: Role): FeaturePermissions[] => {
  return FEATURES.map(feature => {
    if (role === 'admin') {
      return { feature, read: true, write: true, maintain: true };
    }
    if (role === 'steward') {
      const stewardFeatures = ['Dashboard Access', 'Orders', 'Table Management', 'Menu Items'];
      const canAccess = stewardFeatures.includes(feature);
      return { feature, read: canAccess, write: feature === 'Orders', maintain: false };
    }
    // Chef
    const chefFeatures = ['Dashboard Access', 'Kitchen Orders', 'Menu Items', 'Categories'];
    const canAccess = chefFeatures.includes(feature);
    return { feature, read: canAccess, write: feature === 'Kitchen Orders', maintain: false };
  });
};

const ROLES: { id: Role; label: string; icon: string }[] = [
  { id: 'admin', label: 'Admin', icon: '🛡️' },
  { id: 'steward', label: 'Steward', icon: '👤' },
  { id: 'chef', label: 'Chef', icon: '👨‍🍳' },
];

function RolePrivileges() {
  const [activeRole, setActiveRole] = useState<Role>('admin');
  const [permissions, setPermissions] = useState<Record<Role, FeaturePermissions[]>>({
    admin: getDefaultPermissions('admin'),
    steward: getDefaultPermissions('steward'),
    chef: getDefaultPermissions('chef'),
  });
  const [saved, setSaved] = useState(false);

  const togglePermission = (featureIndex: number, permission: Permission) => {
    setPermissions(prev => ({
      ...prev,
      [activeRole]: prev[activeRole].map((item, idx) =>
        idx === featureIndex ? { ...item, [permission]: !item[permission] } : item
      ),
    }));
    setSaved(false);
  };

  const handleSave = () => {
    // Here you would call an API to save permissions
    console.log('Saving permissions for', activeRole, permissions[activeRole]);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const currentPermissions = permissions[activeRole];

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Role Privileges</h1>
        <p className={styles.subtitle}>Manage permissions for Admin, Steward, and Chef.</p>
      </div>

      {/* Role Tabs */}
      <div className={styles.tabs}>
        {ROLES.map(role => (
          <button
            key={role.id}
            className={`${styles.tab} ${activeRole === role.id ? styles.active : ''}`}
            onClick={() => setActiveRole(role.id)}
          >
            <span className={styles.tabIcon}>{role.icon}</span>
            {role.label}
          </button>
        ))}
      </div>

      {/* Save Button */}
      <div className={styles.saveBar}>
        {saved && <span className={styles.savedMessage}>✓ Permissions saved successfully</span>}
        <button className={styles.saveButton} onClick={handleSave}>Save Changes</button>
      </div>

      {/* Permission Matrix Card */}
      <div className={styles.card}>
        <table className={styles.table}>
          <thead className={styles.thead}>
            <tr>
              <th className={styles.th}>Feature</th>
              <th className={`${styles.th} ${styles.center}`}>Read</th>
              <th className={`${styles.th} ${styles.center}`}>Write</th>
              <th className={`${styles.th} ${styles.center}`}>Maintain</th>
            </tr>
          </thead>
          <tbody>
            {currentPermissions.map((item, index) => (
              <tr key={item.feature} className={styles.tr}>
                <td className={styles.td}>
                  <span className={styles.featureName}>{item.feature}</span>
                </td>
                <td className={`${styles.td} ${styles.center}`}>
                  <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={item.read}
                    onChange={() => togglePermission(index, 'read')}
                  />
                </td>
                <td className={`${styles.td} ${styles.center}`}>
                  <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={item.write}
                    onChange={() => togglePermission(index, 'write')}
                  />
                </td>
                <td className={`${styles.td} ${styles.center}`}>
                  <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={item.maintain}
                    onChange={() => togglePermission(index, 'maintain')}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default RolePrivileges;
