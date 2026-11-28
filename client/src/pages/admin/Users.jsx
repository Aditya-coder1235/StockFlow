import { useEffect, useState } from "react";
import { ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import PageHeader from "../../components/ui/PageHeader";
import Pagination from "../../components/ui/Pagination";
import SearchInput from "../../components/ui/SearchInput";
import { TableSkeleton } from "../../components/ui/Skeleton";
import useAuth from "../../hooks/useAuth";
import useDebounce from "../../hooks/useDebounce";
import { getErrorMessage } from "../../services/api";
import userService from "../../services/userService";
import { ROLES } from "../../utils/constants";
import { formatDate, getInitials } from "../../utils/format";

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const debouncedSearch = useDebounce(search, 350);

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await userService.getUsers({
        search: debouncedSearch || undefined,
        page,
        limit: 20,
      });
      setUsers(data.users);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, page]);

  const changeRole = async (user, role) => {
    if (role === user.role) return;
    setUpdatingId(user._id);
    try {
      const data = await userService.updateUserRole(user._id, role);
      setUsers((current) =>
        current.map((item) => (item._id === user._id ? data.user : item))
      );
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="User management"
        description="Review registered accounts and assign the right role."
      />

      <Card className="mb-5 p-4">
        <SearchInput
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by name or email..."
        />
        <p className="mt-3 text-xs text-slate-500">
          {loading ? "Loading users..." : `${pagination.total} registered user(s)`}
        </p>
      </Card>

      <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs leading-5 text-indigo-800">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Roles decide what a user can access. Customers can only shop, staff can manage
          products and orders, and admins can also manage users. You cannot change your
          own role, and the last admin cannot be demoted.
        </p>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadUsers} />
      ) : loading ? (
        <Card>
          <TableSkeleton rows={6} columns={5} />
        </Card>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description="Try a different search term."
        />
      ) : (
        <Card>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left">
              <thead className="border-b border-slate-100 bg-slate-50/70">
                <tr>
                  <th className="table-th">User</th>
                  <th className="table-th">Email</th>
                  <th className="table-th">Joined</th>
                  <th className="table-th">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => {
                  const isSelf = user._id === currentUser._id;
                  return (
                    <tr key={user._id} className="transition hover:bg-slate-50">
                      <td className="table-td">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                            {getInitials(user.name)}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">
                              {user.name}
                              {isSelf && (
                                <span className="ml-2 text-[10px] font-medium uppercase text-slate-400">
                                  You
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="table-td text-slate-500">{user.email}</td>
                      <td className="table-td text-slate-500">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="table-td">
                        <select
                          value={user.role}
                          onChange={(event) => changeRole(user, event.target.value)}
                          disabled={isSelf || updatingId === user._id}
                          className="input h-9 w-36 py-1.5 text-xs capitalize"
                          aria-label={`Role for ${user.name}`}
                        >
                          {ROLES.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </select>
                        {isSelf && (
                          <p className="mt-1 text-[10px] text-slate-400">
                            You cannot change your own role
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden">
            {users.map((user) => {
              const isSelf = user._id === currentUser._id;
              return (
                <div key={user._id} className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                      {getInitials(user.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {user.name}
                        {isSelf && (
                          <span className="ml-2 text-[10px] font-medium uppercase text-slate-400">
                            You
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Joined {formatDate(user.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <select
                      value={user.role}
                      onChange={(event) => changeRole(user, event.target.value)}
                      disabled={isSelf || updatingId === user._id}
                      className="input h-9 py-1.5 text-xs capitalize"
                      aria-label={`Role for ${user.name}`}
                    >
                      {ROLES.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onChange={setPage}
          />
        </Card>
      )}
    </div>
  );
}
