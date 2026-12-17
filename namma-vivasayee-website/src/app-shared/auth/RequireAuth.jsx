import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

// Trending Vivasayee, Farming, Book My Slot, Promotions and My Profile need a signed-in user.
// Anyone else is sent to Login / Sign up and returned to the page they asked for afterwards.
export default function RequireAuth({ children }) {
  const { signedIn } = useAuth();
  const location = useLocation();
  if (!signedIn) return <Navigate to="/auth" replace state={{ from: location.pathname, gated: true }} />;
  return children;
}
