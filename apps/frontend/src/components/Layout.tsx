import React, { useState } from 'react';
import { useAuth } from '../store/auth.store';
import { useNavigate, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  const navigationItems = [
    { name: 'CRM', icon: '📊', path: '/crm', submenu: [
      { name: 'Dashboard', icon: '📈', path: '/crm' },
      { name: 'Leads', icon: '🎯', path: '/crm/leads' },
      { name: 'Accounts', icon: '👥', path: '/crm/accounts' },
      { name: 'Opportunities', icon: '💼', path: '/crm/opportunities' },
      { name: 'Activities', icon: '📋', path: '/crm/activities' },
      { name: 'Segments', icon: '🏷️', path: '/crm/segments' },
    ]},
    { name: 'Accounting', icon: '💰', path: '/accounting', submenu: [
      { name: 'Dashboard', icon: '📊', path: '/accounting' },
      { name: 'Invoices', icon: '📄', path: '/accounting/invoices' },
      { name: 'Expenses', icon: '💸', path: '/accounting/expenses' },
      { name: 'Chart of Accounts', icon: '📑', path: '/accounting/accounts' },
      { name: 'Reports', icon: '📈', path: '/accounting/reports' },
    ]},
  ];

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } bg-gray-900 text-white transition-all duration-300 flex flex-col`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-800">
          {sidebarOpen && <h1 className="text-xl font-bold">Logicus</h1>}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1 hover:bg-gray-800 rounded transition"
          >
            {sidebarOpen ? '❮' : '❯'}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-4 space-y-2 overflow-y-auto">
          {navigationItems.map((item) => (
            <div key={item.path}>
              {/* Main navigation item */}
              <button
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center px-3 py-2 rounded-lg transition ${
                  isActive(item.path)
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-gray-800'
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                {sidebarOpen && <span className="ml-3 font-medium">{item.name}</span>}
              </button>

              {/* Submenu */}
              {sidebarOpen && item.submenu && (
                <div className="ml-4 space-y-1 mt-1">
                  {item.submenu.map((subitem) => (
                    <button
                      key={subitem.path}
                      onClick={() => navigate(subitem.path)}
                      className={`w-full flex items-center px-3 py-2 rounded-lg text-sm transition ${
                        isActive(subitem.path)
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-400 hover:bg-gray-800'
                      }`}
                    >
                      <span className="text-lg">{subitem.icon}</span>
                      <span className="ml-2">{subitem.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* User Section */}
        <div className="border-t border-gray-800 p-4">
          {sidebarOpen ? (
            <div className="space-y-3">
              <div className="text-sm">
                <p className="text-gray-300 truncate">{user?.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-sm font-medium transition"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              className="w-full bg-red-600 hover:bg-red-700 text-white px-2 py-2 rounded-lg text-xs transition"
              title="Logout"
            >
              ⚙️
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navigation Bar */}
        <div className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8 shadow-sm">
          <div className="flex items-center">
            <h2 className="text-lg font-semibold text-gray-900">
              {navigationItems
                .flatMap((item) => [item, ...(item.submenu || [])])
                .find((item) => isActive(item.path))?.name || 'Dashboard'}
            </h2>
          </div>
          <div className="flex items-center space-x-4">
            <button className="p-2 hover:bg-gray-100 rounded-lg transition">
              <span className="text-xl">🔔</span>
            </button>
            <button className="p-2 hover:bg-gray-100 rounded-lg transition">
              <span className="text-xl">⚙️</span>
            </button>
          </div>
        </div>

        {/* Page Content */}
        <div className="flex-1 overflow-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Layout;
