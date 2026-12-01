import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  Shield,
  CheckCircle2,
  XCircle,
  Pencil,
  Trash2,
  Phone,
  Mail,
  UserCheck,
  UserX,
} from "lucide-react";
import { userApi } from "../api/user.api";
import { Button } from "../../../shared/components/ui/Button";
import { Badge } from "../../../shared/components/ui/Badge";
import { Loader } from "../../../shared/components/feedback/Loader";
import { EmptyState } from "../../../shared/components/feedback/EmptyState";
import { ErrorState } from "../../../shared/components/feedback/ErrorState";
import { ConfirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { Pagination } from "../../../shared/components/tables/Pagination";
import { useToast } from "../../../shared/components/feedback/toast/ToastProvider";
import { KpiCard } from "../../../shared/components/ui/KpiCard";
import { UserModal } from "../components/UserModal";
import { cn } from "../../../shared/utils/cn";
import { useAuth } from "../../auth/hooks/useAuth";

const ROLE_BADGE_STYLES = {
  ADMIN: "bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border-purple-300 dark:border-purple-800",
  MANAGEMENT: "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800",
  MANAGER: "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
  ACCOUNTANT: "bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-800",
};

export function UserManagementPage() {
  const { user: currentUser, role, isManagement } = useAuth();
  const userIsManagement =
    isManagement ||
    String(role || currentUser?.role || "").replace(/^ROLE_/i, "").toUpperCase() === "MANAGEMENT";
  const { success, error: toastError } = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errorDetails, setErrorDetails] = useState(null);

  // Search & Filters
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 15;

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving] = useState(false);

  // Delete & Status Confirm Dialog
  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    title: "",
    description: "",
    onConfirm: null,
    loading: false,
  });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    setErrorDetails(null);
    try {
      const data = await userApi.getAll();
      if (!Array.isArray(data) || data.length === 0) {
        setUsers([]);
        setError("Users not getting from backend");
      } else {
        setUsers(data);
      }
    } catch (err) {
      console.error("Failed to load users:", err);
      setUsers([]);
      setError("Users not getting from backend");
      setErrorDetails(err?.response?.data?.message || err?.message || null);
      toastError("Users not getting from backend");
    } finally {
      setLoading(false);
    }
  }, [toastError]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Client-side filtering
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const uRole = String(u.role || "").replace(/^ROLE_/i, "").toUpperCase();
      // Role filter
      if (roleFilter !== "ALL" && uRole !== roleFilter) {
        return false;
      }
      // Status filter
      if (statusFilter === "ACTIVE" && !u.active) return false;
      if (statusFilter === "INACTIVE" && u.active) return false;

      // Text search
      if (!search.trim()) return true;
      const q = search.toLowerCase().trim();
      const name = String(u.name || "").toLowerCase();
      const email = String(u.email || "").toLowerCase();
      const role = uRole.toLowerCase();
      const phone = String(u.mobileNo || "").toLowerCase();

      return name.includes(q) || email.includes(q) || role.includes(q) || phone.includes(q);
    });
  }, [users, roleFilter, statusFilter, search]);

  // Pagination slice
  const paginatedUsers = useMemo(() => {
    const start = currentPage * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  // Metrics
  const metrics = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.active).length;
    const inactive = total - active;
    const admins = users.filter((u) => String(u.role || "").replace(/^ROLE_/i, "").toUpperCase() === "ADMIN").length;
    const management = users.filter((u) => String(u.role || "").replace(/^ROLE_/i, "").toUpperCase() === "MANAGEMENT").length;
    const managers = users.filter((u) => String(u.role || "").replace(/^ROLE_/i, "").toUpperCase() === "MANAGER").length;
    const accountants = users.filter((u) => String(u.role || "").replace(/^ROLE_/i, "").toUpperCase() === "ACCOUNTANT").length;

    return { total, active, inactive, admins, management, managers, accountants };
  }, [users]);

  // Modal Handlers
  const handleOpenAdd = () => {
    setEditingUser(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (user) => {
    setEditingUser(user);
    setModalOpen(true);
  };

  const handleSaveUser = async (formData) => {
    setSaving(true);
    try {
      if (editingUser) {
        // Update user name and mobileNo
        await userApi.update(editingUser.id, {
          name: formData.name,
          mobileNo: formData.mobileNo,
        });

        // Update role if changed
        if (formData.role && formData.role !== editingUser.role) {
          await userApi.updateRole(editingUser.id, formData.role);
        }

        success(`User ${formData.name} updated successfully`);
      } else {
        // Create user
        await userApi.create({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          mobileNo: formData.mobileNo,
          role: formData.role,
        });
        success(`User ${formData.name} created successfully`);
      }
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      console.error("Save user error:", err);
      toastError(err?.response?.data?.message || err?.message || "Failed to save user");
    } finally {
      setSaving(false);
    }
  };

  // Status Toggle (Directly toggle without confirmation modal)
  const handleToggleStatus = async (u) => {
    if (currentUser?.id === u.id && u.active) {
      toastError("You cannot deactivate your own account.");
      return;
    }

    const willActivate = !u.active;

    // Optimistically update local state for instant UI toggle feedback
    setUsers((prev) =>
      prev.map((user) => (user.id === u.id ? { ...user, active: willActivate } : user))
    );

    try {
      await userApi.updateStatus(u.id, willActivate);
      success(`User ${u.name} has been ${willActivate ? "activated" : "deactivated"}`);
    } catch (err) {
      // Revert optimistic update on failure
      setUsers((prev) =>
        prev.map((user) => (user.id === u.id ? { ...user, active: u.active } : user))
      );
      toastError(err?.response?.data?.message || err?.message || "Failed to update user status");
    }
  };

  // Delete User
  const handleDeleteUser = (u) => {
    if (currentUser?.id === u.id) {
      toastError("You cannot delete your own account.");
      return;
    }

    setConfirmDialog({
      open: true,
      title: "Delete User Account",
      description: `Are you sure you want to permanently delete user ${u.name} (${u.email})? This action cannot be undone.`,
      loading: false,
      onConfirm: async () => {
        setConfirmDialog((prev) => ({ ...prev, loading: true }));
        try {
          await userApi.delete(u.id);
          success(`User ${u.name} deleted`);
          setConfirmDialog({ open: false, title: "", description: "", onConfirm: null, loading: false });
          await loadUsers();
        } catch (err) {
          toastError(err?.response?.data?.message || err?.message || "Failed to delete user");
          setConfirmDialog((prev) => ({ ...prev, loading: false }));
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/70 dark:border-stone-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-purple-500/10 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0 border border-purple-400/30">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-stone-900 dark:text-white tracking-tight">
                User Management
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Manage system users, assigned roles, credentials, and access authorization.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="md"
            onClick={loadUsers}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          {/* Add User button hidden/disabled for MANAGEMENT role */}
          {!userIsManagement && (
            <Button
              variant="primary"
              size="md"
              onClick={handleOpenAdd}
              className="gap-1.5 bg-[#1E1C1A] dark:bg-[#C88A35] dark:text-stone-950 font-bold"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add User</span>
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard
          title="Total Users"
          value={metrics.total}
          subtitle="Registered accounts"
          icon={Users}
        />
        <KpiCard
          title="Active Users"
          value={metrics.active}
          subtitle="Allowed access"
          icon={CheckCircle2}
          valueClassName="text-emerald-600 dark:text-emerald-400"
        />
        <KpiCard
          title="Inactive Accounts"
          value={metrics.inactive}
          subtitle="Deactivated"
          icon={XCircle}
          valueClassName="text-rose-600 dark:text-rose-400"
        />
        <KpiCard
          title="Roles Distribution"
          value={`${metrics.admins}A / ${metrics.management}Mgt`}
          subtitle={`${metrics.managers} Mgr / ${metrics.accountants} Acct`}
          icon={Shield}
        />
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-white dark:bg-[#141923] p-3 rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(0);
              }}
              placeholder="Search user name, email, mobile, role..."
              className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] bg-transparent text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-hidden focus:border-[#C88A35]"
            />
          </div>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setCurrentPage(0);
            }}
            className="h-9 px-2.5 text-xs rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] bg-transparent text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-[#C88A35] cursor-pointer"
          >
            <option value="ALL">All Roles</option>
            <option value="ADMIN">Admin</option>
            <option value="MANAGEMENT">Management</option>
            <option value="MANAGER">Manager</option>
            <option value="ACCOUNTANT">Accountant</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(0);
            }}
            className="h-9 px-2.5 text-xs rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] bg-transparent text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-[#C88A35] cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Inactive Only</option>
          </select>
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto text-xs text-stone-500 dark:text-stone-400">
          <span>Showing {paginatedUsers.length} of {filteredUsers.length} users</span>
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center">
            <Loader label="Loading users..." />
          </div>
        ) : error ? (
          <ErrorState
            title="Users not getting from backend"
            message="No users were received from the backend."
            technicalDetails={errorDetails}
            onRetry={loadUsers}
          />
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No Users Found"
            description="No user records match your applied filter conditions."
            actionLabel={!userIsManagement ? "Create User" : undefined}
            onAction={!userIsManagement ? handleOpenAdd : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6E4DD] dark:border-[#262E3F] bg-[#FAF9F5] dark:bg-[#191F2B] text-stone-700 dark:text-stone-300 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Mobile</th>
                  <th className="py-3 px-4 text-center">Role</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center w-28">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DD]/60 dark:divide-[#262E3F]/60">
                {paginatedUsers.map((u) => {
                  const normalizedRole = String(u.role || "").replace(/^ROLE_/i, "").toUpperCase();
                  const badgeStyle = ROLE_BADGE_STYLES[normalizedRole] || "bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700";

                  return (
                    <tr
                      key={u.id}
                      className={cn(
                        "transition-colors duration-150",
                        u.active
                          ? "hover:bg-[#FAF9F5]/70 dark:hover:bg-[#1A202C]/60"
                          : "bg-rose-50/40 dark:bg-rose-950/25 border-l-2 border-l-rose-500/70 hover:bg-rose-50/60 dark:hover:bg-rose-950/35"
                      )}
                    >
                      {/* Name / Avatar */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs uppercase shrink-0",
                              u.active
                                ? "bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300"
                                : "bg-rose-200/80 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200"
                            )}
                          >
                            {u.name ? u.name.slice(0, 2) : "U"}
                          </div>
                          <div>
                            <p className={cn("font-semibold", u.active ? "text-stone-900 dark:text-white" : "text-stone-600 dark:text-stone-300 line-through decoration-rose-400/50")}>
                              {u.name}
                            </p>
                            <p className="text-[10px] text-stone-400 font-mono">ID: #{u.id}</p>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="py-3 px-4 font-mono text-stone-600 dark:text-stone-300">
                        <div className="flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                          <span>{u.email}</span>
                        </div>
                      </td>

                      {/* Mobile */}
                      <td className="py-3 px-4 font-mono text-stone-600 dark:text-stone-300">
                        <div className="flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                          <span>{u.mobileNo || "—"}</span>
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td className="py-3 px-4 text-center">
                        <span
                          className={cn(
                            "inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border shadow-2xs",
                            badgeStyle
                          )}
                        >
                          {u.role || "—"}
                        </span>
                      </td>

                      {/* Status Toggle Switch */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={u.active}
                            onClick={() => handleToggleStatus(u)}
                            className={cn(
                              "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                              u.active ? "bg-emerald-500" : "bg-stone-300 dark:bg-stone-700"
                            )}
                            title={u.active ? "Click to deactivate user" : "Click to activate user"}
                          >
                            <span
                              className={cn(
                                "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
                                u.active ? "translate-x-4" : "translate-x-0"
                              )}
                            />
                          </button>
                          <span
                            className={cn(
                              "text-[11px] font-bold select-none min-w-[50px] text-left",
                              u.active ? "text-emerald-700 dark:text-emerald-400" : "text-stone-400 dark:text-stone-500"
                            )}
                          >
                            {u.active ? "Active" : "Inactive"}
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Edit User */}
                          <button
                            onClick={() => handleOpenEdit(u)}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                            title="Edit User"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>

                          {/* Delete User */}
                          <button
                            onClick={() => handleDeleteUser(u)}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                            title="Delete User"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filteredUsers.length > pageSize && (
          <Pagination
            currentPage={currentPage}
            totalPages={Math.ceil(filteredUsers.length / pageSize)}
            totalElements={filteredUsers.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {/* User Create / Edit Modal */}
      <UserModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveUser}
        user={editingUser}
        loading={saving}
      />

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={confirmDialog.open}
        onClose={() =>
          setConfirmDialog({ open: false, title: "", description: "", onConfirm: null, loading: false })
        }
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        description={confirmDialog.description}
        loading={confirmDialog.loading}
      />
    </div>
  );
}
