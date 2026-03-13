import React, { useState, useEffect, createContext, useContext } from 'react';
import { 
  Shield, 
  Users, 
  Lock, 
  Activity, 
  LogOut, 
  Plus, 
  Edit2, 
  UserMinus, 
  UserPlus,
  CheckCircle2,
  XCircle,
  Mail,
  FileText,
  Server,
  LayoutDashboard,
  UserCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// --- Types ---

interface User {
  id: number;
  username: string;
  fullName: string;
  role: string;
  role_name?: string;
  role_id?: number;
  status: 'active' | 'disabled';
  created_at?: string;
}

interface Permission {
  resource: string;
  action: 'read' | 'write' | 'admin';
}

interface Role {
  id: number;
  name: string;
  description: string;
}

interface ActivityLog {
  id: number;
  username: string;
  action: string;
  details: string;
  timestamp: string;
}

// --- Auth Context ---

const AuthContext = createContext<{
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
} | null>(null);

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

// --- Components ---

const Navbar = () => {
  const { user, logout } = useAuth();
  return (
    <nav className="bg-white border-b border-zinc-200 px-6 py-4 flex justify-between items-center sticky top-0 z-50">
      <div className="flex items-center gap-2">
        <div className="bg-indigo-600 p-2 rounded-lg">
          <Shield className="text-white w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-zinc-900">IAM Prototype</h1>
      </div>
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm font-semibold text-zinc-900">{user?.fullName}</p>
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-bold">{user?.role}</p>
          </div>
          <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center border border-zinc-200">
            <UserCircle className="text-zinc-400 w-6 h-6" />
          </div>
        </div>
        <button 
          onClick={logout}
          className="p-2 text-zinc-400 hover:text-red-500 transition-colors"
          title="Logout"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </nav>
  );
};

const Sidebar = ({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (t: string) => void }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'Admin';

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'resources', label: 'Resources', icon: Lock },
    ...(isAdmin ? [
      { id: 'users', label: 'User Management', icon: Users },
      { id: 'matrix', label: 'Permission Matrix', icon: Shield },
      { id: 'logs', label: 'Activity Logs', icon: Activity },
    ] : [])
  ];

  return (
    <aside className="w-64 bg-zinc-50 border-r border-zinc-200 h-[calc(100vh-73px)] p-4 flex flex-col gap-2">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={cn(
            "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
            activeTab === tab.id 
              ? "bg-white text-indigo-600 shadow-sm border border-zinc-200" 
              : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          )}
        >
          <tab.icon className="w-4 h-4" />
          {tab.label}
        </button>
      ))}
    </aside>
  );
};

// --- Tab Views ---

const DashboardView = () => {
  const { user } = useAuth();
  return (
    <div className="space-y-6">
      <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm">
        <h2 className="text-3xl font-bold text-zinc-900 mb-2">Welcome, {user?.fullName}</h2>
        <p className="text-zinc-500">You are currently logged in with the <span className="font-bold text-indigo-600">{user?.role}</span> role.</p>
        
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-indigo-50 rounded-2xl border border-indigo-100">
            <h3 className="text-indigo-900 font-bold mb-1">Identity Verified</h3>
            <p className="text-sm text-indigo-700">Your account is active and permissions are mapped to your organizational role.</p>
          </div>
          <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-100">
            <h3 className="text-emerald-900 font-bold mb-1">Least Privilege</h3>
            <p className="text-sm text-emerald-700">Access is restricted to only the resources necessary for your specific job function.</p>
          </div>
          <div className="p-6 bg-amber-50 rounded-2xl border border-amber-100">
            <h3 className="text-amber-900 font-bold mb-1">Audit Ready</h3>
            <p className="text-sm text-amber-700">All access attempts and administrative actions are logged for security compliance.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const ResourcesView = () => {
  const [myPerms, setMyPerms] = useState<Permission[]>([]);
  const { token } = useAuth();

  useEffect(() => {
    fetch('/api/my-permissions', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(setMyPerms);
  }, [token]);

  const resources = [
    { id: 'Email System', icon: Mail, color: 'bg-blue-500' },
    { id: 'HR System', icon: UserPlus, color: 'bg-pink-500' },
    { id: 'Project Files', icon: FileText, color: 'bg-amber-500' },
    { id: 'Server Access', icon: Server, color: 'bg-zinc-800' },
    { id: 'Admin Dashboard', icon: Shield, color: 'bg-indigo-600' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-zinc-900">System Resources</h2>
          <p className="text-zinc-500">Access control based on your assigned role.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {resources.map((res) => {
          const perm = myPerms.find(p => p.resource === res.id);
          const hasAccess = !!perm;
          
          return (
            <div 
              key={res.id}
              className={cn(
                "p-6 rounded-3xl border transition-all",
                hasAccess 
                  ? "bg-white border-zinc-200 shadow-sm hover:shadow-md" 
                  : "bg-zinc-50 border-zinc-100 opacity-60 grayscale"
              )}
            >
              <div className="flex justify-between items-start mb-4">
                <div className={cn("p-3 rounded-2xl text-white", res.color)}>
                  <res.icon className="w-6 h-6" />
                </div>
                {hasAccess ? (
                  <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full uppercase tracking-wider">
                    {perm.action} Access
                  </span>
                ) : (
                  <span className="px-3 py-1 bg-zinc-200 text-zinc-500 text-xs font-bold rounded-full uppercase tracking-wider">
                    No Access
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-zinc-900 mb-1">{res.id}</h3>
              <p className="text-sm text-zinc-500 mb-6">
                {hasAccess 
                  ? `You have ${perm.action} privileges for this system.` 
                  : "Access denied. Contact IT Support for permission updates."}
              </p>
              <button 
                disabled={!hasAccess}
                className={cn(
                  "w-full py-3 rounded-xl font-bold text-sm transition-all",
                  hasAccess 
                    ? "bg-zinc-900 text-white hover:bg-zinc-800" 
                    : "bg-zinc-200 text-zinc-400 cursor-not-allowed"
                )}
              >
                Open Resource
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const UserManagementView = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const { token } = useAuth();

  const [newUser, setNewUser] = useState({
    username: '',
    password: '',
    fullName: '',
    roleId: 3 // Default Employee
  });

  const fetchUsers = () => {
    fetch('/api/users', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(setUsers);
  };

  useEffect(() => {
    fetchUsers();
    fetch('/api/roles', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(setRoles);
  }, [token]);

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    fetch('/api/users', {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(newUser)
    })
    .then(res => {
      if (res.ok) {
        setShowAddModal(false);
        fetchUsers();
        setNewUser({ username: '', password: '', fullName: '', roleId: 3 });
      }
    });
  };

  const toggleStatus = (id: number, currentStatus: string) => {
    fetch(`/api/users/${id}`, {
      method: 'PATCH',
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ status: currentStatus === 'active' ? 'disabled' : 'active' })
    })
    .then(fetchUsers);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-zinc-900">User Management</h2>
          <p className="text-zinc-500">Onboard, offboard, and manage user roles.</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-sm"
        >
          <UserPlus className="w-4 h-4" />
          Onboard New User
        </button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-zinc-50 border-b border-zinc-200">
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">User</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Role</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Joined</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-zinc-50 transition-colors">
                <td className="px-6 py-4">
                  <div>
                    <p className="font-bold text-zinc-900">{u.fullName}</p>
                    <p className="text-sm text-zinc-500">@{u.username}</p>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="px-3 py-1 bg-zinc-100 text-zinc-700 text-xs font-bold rounded-full border border-zinc-200">
                    {u.role_name}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    {u.status === 'active' ? (
                      <><CheckCircle2 className="w-4 h-4 text-emerald-500" /> <span className="text-sm text-emerald-700 font-medium">Active</span></>
                    ) : (
                      <><XCircle className="w-4 h-4 text-red-500" /> <span className="text-sm text-red-700 font-medium">Disabled</span></>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-zinc-500">
                  {new Date(u.created_at!).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 text-right">
                  <button 
                    onClick={() => toggleStatus(u.id, u.status)}
                    className={cn(
                      "p-2 rounded-lg transition-colors",
                      u.status === 'active' ? "text-zinc-400 hover:text-red-500 hover:bg-red-50" : "text-zinc-400 hover:text-emerald-500 hover:bg-emerald-50"
                    )}
                    title={u.status === 'active' ? "Disable Account" : "Enable Account"}
                  >
                    {u.status === 'active' ? <UserMinus className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add User Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl p-8"
            >
              <h3 className="text-2xl font-bold text-zinc-900 mb-6">Onboard New User</h3>
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Full Name</label>
                  <input 
                    required
                    type="text" 
                    value={newUser.fullName}
                    onChange={e => setNewUser({...newUser, fullName: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Username</label>
                  <input 
                    required
                    type="text" 
                    value={newUser.username}
                    onChange={e => setNewUser({...newUser, username: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="jdoe"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Temporary Password</label>
                  <input 
                    required
                    type="password" 
                    value={newUser.password}
                    onChange={e => setNewUser({...newUser, password: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Assigned Role</label>
                  <select 
                    value={newUser.roleId}
                    onChange={e => setNewUser({...newUser, roleId: parseInt(e.target.value)})}
                    className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all appearance-none bg-white"
                  >
                    {roles.map(r => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-3 rounded-xl font-bold text-zinc-500 hover:bg-zinc-100 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all"
                  >
                    Create Account
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const PermissionMatrixView = () => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [perms, setPerms] = useState<any[]>([]);
  const { token } = useAuth();

  useEffect(() => {
    fetch('/api/roles', { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json())
      .then(setRoles);
    fetch('/api/permissions', { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json())
      .then(setPerms);
  }, [token]);

  const resources = ['Email System', 'HR System', 'Project Files', 'Server Access', 'Admin Dashboard'];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-zinc-900">Permission Matrix</h2>
        <p className="text-zinc-500">Visualization of Role-Based Access Control (RBAC) mapping.</p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-3xl overflow-x-auto shadow-sm">
        <table className="w-full text-left min-w-[800px]">
          <thead>
            <tr className="bg-zinc-50 border-b border-zinc-200">
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Resource / Role</th>
              {roles.map(r => (
                <th key={r.id} className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider text-center">{r.name}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {resources.map(res => (
              <tr key={res} className="hover:bg-zinc-50 transition-colors">
                <td className="px-6 py-6 font-bold text-zinc-900">{res}</td>
                {roles.map(role => {
                  const perm = perms.find(p => p.resource === res && p.role_id === role.id);
                  return (
                    <td key={role.id} className="px-6 py-6 text-center">
                      {perm ? (
                        <div className={cn(
                          "inline-flex items-center justify-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter border",
                          perm.action === 'admin' ? "bg-indigo-100 text-indigo-700 border-indigo-200" :
                          perm.action === 'write' ? "bg-emerald-100 text-emerald-700 border-emerald-200" :
                          "bg-blue-100 text-blue-700 border-blue-200"
                        )}>
                          {perm.action}
                        </div>
                      ) : (
                        <div className="w-2 h-2 bg-zinc-200 rounded-full mx-auto" />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const LogsView = () => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const { token } = useAuth();

  useEffect(() => {
    fetch('/api/logs', { headers: { 'Authorization': `Bearer ${token}` } })
      .then(res => res.json())
      .then(setLogs);
  }, [token]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-zinc-900">Activity Logs</h2>
        <p className="text-zinc-500">Audit trail of all system actions and access attempts.</p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-sm">
        <div className="max-h-[600px] overflow-y-auto">
          <table className="w-full text-left">
            <thead className="sticky top-0 bg-zinc-50 border-b border-zinc-200 z-10">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Timestamp</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">User</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Action</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="px-6 py-4 text-xs font-mono text-zinc-400">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 font-bold text-zinc-900 text-sm">
                    @{log.username}
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider",
                      log.action === 'LOGIN' ? "bg-emerald-100 text-emerald-700" :
                      log.action.includes('CREATE') ? "bg-indigo-100 text-indigo-700" :
                      "bg-zinc-100 text-zinc-600"
                    )}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-zinc-500">
                    {log.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// --- Main App ---

const LoginView = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (res.ok) {
      login(data.token, data.user);
    } else {
      setError(data.error);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6">
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white w-full max-w-md rounded-[40px] shadow-2xl border border-zinc-200 p-10"
      >
        <div className="flex flex-col items-center mb-10">
          <div className="bg-indigo-600 p-4 rounded-3xl shadow-lg shadow-indigo-200 mb-6">
            <Shield className="text-white w-10 h-10" />
          </div>
          <h1 className="text-3xl font-black text-zinc-900 tracking-tight">IAM Prototype</h1>
          <p className="text-zinc-500 font-medium mt-2">Secure Identity Gateway</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3 ml-1">Username</label>
            <input 
              required
              type="text" 
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full px-6 py-4 rounded-2xl border border-zinc-200 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all bg-zinc-50/50"
              placeholder="admin"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3 ml-1">Password</label>
            <input 
              required
              type="password" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full px-6 py-4 rounded-2xl border border-zinc-200 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all bg-zinc-50/50"
              placeholder="••••••••"
            />
          </div>
          
          {error && (
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-red-500 text-sm font-bold text-center bg-red-50 py-3 rounded-xl border border-red-100"
            >
              {error}
            </motion.p>
          )}

          <button 
            type="submit"
            className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 active:scale-[0.98]"
          >
            Sign In
          </button>
        </form>

        <div className="mt-10 pt-8 border-t border-zinc-100">
          <p className="text-xs text-center text-zinc-400 font-medium uppercase tracking-widest">Demo Credentials</p>
          <div className="mt-4 flex justify-center gap-4">
            <div className="text-[10px] bg-zinc-100 px-3 py-1 rounded-full font-bold text-zinc-500">admin / admin123</div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('iam_token'));
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    const savedUser = localStorage.getItem('iam_user');
    if (savedUser) setUser(JSON.parse(savedUser));
  }, []);

  const login = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('iam_token', newToken);
    localStorage.setItem('iam_user', JSON.stringify(newUser));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('iam_token');
    localStorage.removeItem('iam_user');
  };

  if (!token) {
    return (
      <AuthContext.Provider value={{ user, token, login, logout }}>
        <LoginView />
      </AuthContext.Provider>
    );
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900">
        <Navbar />
        <div className="flex">
          <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
          <main className="flex-1 p-8 overflow-y-auto h-[calc(100vh-73px)]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === 'dashboard' && <DashboardView />}
                {activeTab === 'resources' && <ResourcesView />}
                {activeTab === 'users' && <UserManagementView />}
                {activeTab === 'matrix' && <PermissionMatrixView />}
                {activeTab === 'logs' && <LogsView />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </AuthContext.Provider>
  );
}
