import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { getRoleHome } from "../../utils/format";

/**
 * Route-level role check, for example roles={["admin"]}.
 * The backend checks roles again on every API request, so this is only
 * for navigation. Real security lives on the server.
 */
export default function RoleRoute({ roles }) {
  const { user } = useAuth();

  if (!user || !roles.includes(user.role)) {
    return <Navigate to={getRoleHome(user?.role)} replace />;
  }

  return <Outlet />;
}
