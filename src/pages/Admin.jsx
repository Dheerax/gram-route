import { useState, useEffect } from "react";
import { useAuth } from './AuthContext';
import { motion } from 'framer-motion';
import { API_BASE_URL } from '../config/api';
import { 
  Shield, 
  FileText, 
  Users, 
  BarChart3, 
  CheckCircle, 
  Clock, 
  Activity,
  RefreshCw
} from 'lucide-react';

function Admin() {
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { authenticatedFetch, user } = useAuth();

  // Redirect if not admin
  console.log('Current user:', user); // Debug line
  if (!user?.isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50 to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-red-600 mb-2">Access Denied</h2>
          <p className="text-gray-600">Admin privileges required</p>
          <p className="text-sm text-gray-500 mt-2">Current user: {JSON.stringify(user)}</p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      
      // Fetch reports and stats in parallel
      const [reportsRes, statsRes] = await Promise.all([
        authenticatedFetch(`${API_BASE_URL}/api/admin/reports`),
        authenticatedFetch(`${API_BASE_URL}/api/admin/stats`)
      ]);

      if (reportsRes.ok && statsRes.ok) {
        const reportsData = await reportsRes.json();
        const statsData = await statsRes.json();
        
        setReports(reportsData.reports);
        setStats(statsData.stats);
      } else {
        setError("Failed to load admin data");
      }
    } catch (error) {
      console.error("Admin data fetch error:", error);
      setError("Failed to connect to server");
    } finally {
      setLoading(false);
    }
  };

  const updateReportStatus = async (reportId, newStatus) => {
    try {
      const response = await authenticatedFetch(`${API_BASE_URL}/api/admin/reports/${reportId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus })
      });

      if (response.ok) {
        // Update local state
        setReports(reports.map(report => 
          report.id === reportId 
            ? { ...report, status: newStatus }
            : report
        ));
      } else {
        setError("Failed to update report status");
      }
    } catch (error) {
      console.error("Status update error:", error);
      setError("Failed to update status");
    }
  };

  const deactivateUser = async (userId, isActive) => {
    try {
      const endpoint = isActive ? 'deactivate' : 'activate';
      const response = await authenticatedFetch(`${API_BASE_URL}/api/admin/users/${userId}/${endpoint}`, {
        method: 'PUT'
      });

      if (response.ok) {
        setReports(reports.map(report =>
          report.user_id === userId ? {...report, is_active: !isActive} : report
        ));
      } else {
        setError(`Failed to ${endpoint} user`);
      }
    } catch (error) {
      console.error("User activation/deactivation error:", error);
      setError("Failed to update user status");
    }
  };
  const getStatusColor = (status) => {
    const colors = {
      'pending': 'bg-yellow-100 text-yellow-800',
      'in-progress': 'bg-blue-100 text-blue-800',
      'resolved': 'bg-green-100 text-green-800'
    };
    return colors[status] || colors.pending;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <Shield className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
          </div>
          <p className="text-gray-600">Manage reports and monitor system activity</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white/80 backdrop-blur-xl p-6 rounded-2xl shadow-xl border border-gray-200/50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 uppercase tracking-wide">Total Reports</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total_reports || 0}</p>
              </div>
              <FileText className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          
          <div className="bg-white/80 backdrop-blur-xl p-6 rounded-2xl shadow-xl border border-gray-200/50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 uppercase tracking-wide">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pending_reports || 0}</p>
              </div>
              <Clock className="w-8 h-8 text-yellow-600" />
            </div>
          </div>
          
          <div className="bg-white/80 backdrop-blur-xl p-6 rounded-2xl shadow-xl border border-gray-200/50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 uppercase tracking-wide">In Progress</p>
                <p className="text-2xl font-bold text-blue-600">{stats.in_progress_reports || 0}</p>
              </div>
              <Activity className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          
          <div className="bg-white/80 backdrop-blur-xl p-6 rounded-2xl shadow-xl border border-gray-200/50">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 uppercase tracking-wide">Resolved</p>
                <p className="text-2xl font-bold text-green-600">{stats.resolved_reports || 0}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </div>
        </div>

        {/* Reports Table */}
        <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-200/50 overflow-hidden">
          <div className="p-6 border-b border-gray-200/50">
            <h2 className="text-xl font-bold text-gray-900">All Reports</h2>
            <p className="text-gray-500">Manage and update report statuses</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50/50">
                <tr>
                  <th className="text-left py-4 px-6 font-semibold text-gray-700">Title</th>
                  <th className="text-left py-4 px-6 font-semibold text-gray-700">User</th>
                  <th className="text-left py-4 px-6 font-semibold text-gray-700">Status</th>
                  <th className="text-left py-4 px-6 font-semibold text-gray-700">Category</th>
                  <th className="text-left py-4 px-6 font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report.id} className="border-b border-gray-200/50 hover:bg-gray-50/50">
                    <td className="py-4 px-6">
                      <div>
                        <p className="font-medium text-gray-900">{report.title}</p>
                        <p className="text-sm text-gray-500">ID: #{report.id}</p>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div>
                        <div className="flex items-center gap-3">
                          <div>
                            <p className="font-medium text-gray-900">{report.username}</p>
                            <p className="text-sm text-gray-500">{report.email}</p>
                          </div>
                          <button
                            onClick={() => deactivateUser(report.user_id, report.is_active)}
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              report.is_active 
                                ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                                : 'bg-red-100 text-red-800 hover:bg-red-200'
                            }`}
                          >
                            {report.is_active ? 'Active' : 'Deactivated'}
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(report.status)}`}>
                        {report.status.replace('-', ' ')}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="capitalize text-gray-600">{report.category}</span>
                    </td>
                    <td className="py-4 px-6">
                      <select
                        value={report.status}
                        onChange={(e) => updateReportStatus(report.id, e.target.value)}
                        className="bg-white border border-gray-300 rounded-lg px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="pending">Pending</option>
                        <option value="in-progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {reports.length === 0 && (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-500 mb-2">No reports found</h3>
              <p className="text-gray-400">Reports will appear here when users submit them</p>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 p-4 bg-red-100 border border-red-300 text-red-700 rounded-lg">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

export default Admin;