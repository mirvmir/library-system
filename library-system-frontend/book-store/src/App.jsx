import { useCallback, useMemo, useState } from "react";
import "./styles/App.css";

import { createApiFetch } from "./api/apiClient";
import { hasRole } from "./auth/jwt";
import { useAuth } from "./auth/useAuth";
import {
  AdminPage,
  AuthPage,
  CartPage,
  CatalogPage,
  Header,
  OrdersPage,
  PaymentPage,
  ProfilePage,
  Toast,
} from "./components/AppSections";

function App() {
  const [page, setPage] = useState("catalog");
  const [pagePayload, setPagePayload] = useState(null);
  const [toast, setToast] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const {
    accessToken,
    currentUser,
    authRequired,
    setAuthRequired,
    saveAccessToken,
    logout,
  } = useAuth();

  const isAdmin = hasRole(currentUser, "ADMIN");

  const notify = useCallback((message, variant = "info") => {
    setToast({ message, variant, id: Date.now() });
    window.clearTimeout(window.__bookStoreToastTimer);
    window.__bookStoreToastTimer = window.setTimeout(() => setToast(null), 3600);
  }, []);

  const apiFetch = useMemo(
    () => createApiFetch({ saveAccessToken, setAuthRequired }),
    [saveAccessToken, setAuthRequired]
  );

  function go(nextPage, payload = null) {
    setPage(nextPage);
    setPagePayload(payload);
  }

  function handleSearch(query) {
    setSearchQuery(query);
    go("catalog");
  }

  async function handleLogout() {
    await logout();
    go("login");
    notify("Вы вышли из аккаунта", "info");
  }

  return (
    <div className="app">
      <Header
        page={page}
        go={go}
        isAuthorized={Boolean(accessToken)}
        isAdmin={isAdmin}
        user={currentUser}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onSearch={handleSearch}
        onLogout={handleLogout}
      />

      <main className="shell">
        {isAdmin ? (
          <AdminPage apiFetch={apiFetch} notify={notify} />
        ) : (
          <>
            {page === "login" && (
              <AuthPage
                saveAccessToken={saveAccessToken}
                apiFetch={apiFetch}
                notify={notify}
                onSuccess={(user) => go(hasRole(user, "ADMIN") ? "admin" : "catalog")}
              />
            )}

            {page === "catalog" && (
              <CatalogPage
                apiFetch={apiFetch}
                notify={notify}
                go={go}
                isAuthorized={Boolean(accessToken)}
                searchQuery={searchQuery}
              />
            )}

            {page === "orders" && (
              <OrdersPage apiFetch={apiFetch} authRequired={!accessToken || authRequired} notify={notify} go={go} />
            )}

            {page === "cart" && (
              <CartPage apiFetch={apiFetch} notify={notify} go={go} authRequired={!accessToken || authRequired} />
            )}

            {page === "profile" && (
              <ProfilePage
                apiFetch={apiFetch}
                notify={notify}
                authRequired={!accessToken || authRequired}
                user={currentUser}
                onLogout={handleLogout}
              />
            )}

            {page === "payment" && (
              <PaymentPage apiFetch={apiFetch} notify={notify} initial={pagePayload} go={go} />
            )}
          </>
        )}
      </main>

      {toast && <Toast toast={toast} />}
    </div>
  );
}

export default App;
