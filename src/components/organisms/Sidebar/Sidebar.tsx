import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Sidebar.module.css';

interface SidebarProps {
  onNavigate: (view: string) => void;
  activeView: string;
  role?: 'admin' | 'steward' | 'chef';
}

function Sidebar({ onNavigate, activeView, role = 'admin' }: SidebarProps) {
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleLogout = () => {
    navigate('/');
  };

  const handleSettingsClick = () => {
    setSettingsOpen(!settingsOpen);
  };

  const handleMenuItemClick = (view: string) => {
    onNavigate(view);
    setSettingsOpen(false);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">🍴</div>
        <h2>Restaurant</h2>
      </div>
      <ul className="sidebar-nav">
        {role === 'chef' && (
          <li className="sidebar-item">
            <button
              onClick={() => handleMenuItemClick('chef-dashboard')}
              className={`sidebar-link ${activeView === 'chef-dashboard' ? 'active' : ''}`}
              style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }}
            >
              <span className="sidebar-icon">🍳</span> Chef Dashboard
            </button>
          </li>
        )}

        {role === 'steward' && (
          <li className="sidebar-item">
            <button
              onClick={() => handleMenuItemClick('steward-dashboard')}
              className={`sidebar-link ${activeView === 'steward-dashboard' ? 'active' : ''}`}
              style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }}
            >
              <span className="sidebar-icon">👥</span> Steward Dashboard
            </button>
          </li>
        )}

        {role === 'admin' && (
          <>
            <li className="sidebar-item">
              <button
                onClick={() => handleMenuItemClick('admin-dashboard')}
                className={`sidebar-link ${activeView === 'admin-dashboard' ? 'active' : ''}`}
                style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }}
              >
                <span className="sidebar-icon">👨‍💼</span> Admin Dashboard
              </button>
            </li>

            <li className="sidebar-item">
              <button
                onClick={() => handleMenuItemClick('steward-dashboard')}
                className={`sidebar-link ${activeView === 'steward-dashboard' ? 'active' : ''}`}
                style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }}
              >
                <span className="sidebar-icon">👥</span> Steward Dashboard
              </button>
            </li>

            <li className="sidebar-item">
              <button
                onClick={() => handleMenuItemClick('chef-dashboard')}
                className={`sidebar-link ${activeView === 'chef-dashboard' ? 'active' : ''}`}
                style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }}
              >
                <span className="sidebar-icon">🍳</span> Chef Dashboard
              </button>
            </li>

            <li className="sidebar-item">
              <button
                onClick={handleSettingsClick}
                className={`sidebar-link ${settingsOpen ? 'active' : ''}`}
                style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }}
              >
                <span className="sidebar-icon">⚙️</span> Settings
                <span className="dropdown-arrow" style={{ marginLeft: 'auto' }}>
                  {settingsOpen ? '▼' : '▶'}
                </span>
              </button>
              {settingsOpen && (
                <ul className="sidebar-submenu">
                  <li>
                    <button
                      onClick={() => handleMenuItemClick('user-management')}
                      className={`sidebar-link ${activeView === 'user-management' ? 'active' : ''}`}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left', paddingLeft: '2rem' }}
                    >
                      <span className="sidebar-icon">👤</span> User Management
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => handleMenuItemClick('role-management')}
                      className={`sidebar-link ${activeView === 'role-management' ? 'active' : ''}`}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left', paddingLeft: '2rem' }}
                    >
                      <span className="sidebar-icon">🎭</span> Role Management
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => handleMenuItemClick('role-privileges')}
                      className={`sidebar-link ${activeView === 'role-privileges' ? 'active' : ''}`}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left', paddingLeft: '2rem' }}
                    >
                      <span className="sidebar-icon">🔑</span> Role Privileges
                    </button>
                  </li>

                  <li>
                    <button
                      onClick={() => handleMenuItemClick('email-settings')}
                      className={`sidebar-link ${activeView === 'email-settings' ? 'active' : ''}`}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left', paddingLeft: '2rem' }}
                    >
                      <span className="sidebar-icon">✉️</span> Email Settings
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => handleMenuItemClick('food-content')}
                      className={`sidebar-link ${activeView === 'food-content' ? 'active' : ''}`}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left', paddingLeft: '2rem' }}
                    >
                      <span className="sidebar-icon">🍽️</span> Food Content (Management)
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => handleMenuItemClick('restaurant-management')}
                      className={`sidebar-link ${activeView === 'restaurant-management' ? 'active' : ''}`}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left', paddingLeft: '2rem' }}
                    >
                      <span className="sidebar-icon">🏢</span> Restaurant Management
                    </button>
                  </li>
                </ul>
              )}
            </li>
          </>
        )}

        <li className="sidebar-item">
          <button onClick={handleLogout} className="sidebar-link" style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }}>
            <span className="sidebar-icon">🚪</span> Logout
          </button>
        </li>
      </ul>
    </aside>
  );
}

export default Sidebar;

