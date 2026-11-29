import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import useAuth from "../../hooks/useAuth";
import { getErrorMessage } from "../../services/api";
import { getRoleHome } from "../../utils/format";
import { loadGoogleIdentityServices } from "../../utils/googleAuth";

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function GoogleSignInButton() {
  const containerRef = useRef(null);
  const callbackRef = useRef(null);
  const { googleLogin } = useAuth();
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  const handleCredential = useCallback(
    async (response) => {
      if (!response?.credential) {
        setError("Google did not return a sign-in credential. Please try again.");
        return;
      }
      try {
        const signedInUser = await googleLogin(response.credential);
        toast.success(`Welcome, ${signedInUser.name.split(" ")[0]}`);
        navigate(getRoleHome(signedInUser.role), { replace: true });
      } catch (err) {
        setError(getErrorMessage(err));
      }
    },
    [googleLogin, navigate]
  );

  useEffect(() => {
    callbackRef.current = handleCredential;
  }, [handleCredential]);

  useEffect(() => {
    if (!clientId) {
      setError("Google Sign-In is not configured. Add VITE_GOOGLE_CLIENT_ID to client/.env.");
      return undefined;
    }

    let isActive = true;

    loadGoogleIdentityServices()
      .then(() => {
        if (!isActive || !containerRef.current) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => callbackRef.current?.(response),
          ux_mode: "popup",
        });
        containerRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: "outline",
          size: "large",
          shape: "rect",
          text: "signin_with",
          width: containerRef.current.clientWidth || 320,
        });
        setReady(true);
      })
      .catch((err) => {
        if (isActive) setError(getErrorMessage(err));
      });

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <div>
      {!ready && !error && (
        <div className="flex h-11 w-full items-center justify-center rounded-lg border border-slate-200 bg-white text-sm text-slate-400">
          Loading Google Sign-In...
        </div>
      )}
      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-center text-xs text-red-700">
          {error}
        </p>
      )}
      <div ref={containerRef} className="flex w-full justify-center" />
    </div>
  );
}
