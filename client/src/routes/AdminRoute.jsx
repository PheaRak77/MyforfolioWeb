import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApplePageLoader } from "../components/AppleLoader";

const AdminRoute = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <ApplePageLoader label="Loading…" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user?.role !== "admin") {
    // User is logged in but not an admin — send them back to homepage
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default AdminRoute;
