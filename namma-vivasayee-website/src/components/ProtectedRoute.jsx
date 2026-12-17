import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { signedIn, checking } = useAuth();
  const location = useLocation();

  if (checking) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-200 border-t-forest" />
      </div>
    );
  }

  if (!signedIn) {
    return <Navigate to="/login" replace state={{ from: location.pathname, gated: true }} />;
  }

  return children;
}
