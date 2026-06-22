import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_COVER,
  STORE_LOGO_URL,
  bookFilterDefaults,
  orderFilterDefaults,
  filterDictionaries,
  optionLabels,
} from "../constants/config";
import { buildUserFromAuthResponse } from "../auth/jwt";
import {
  cleanBookFilters,
  cleanOrderFilters,
  formatDate,
  isPaymentException,
  matchesBookSearch,
  money,
  normalizeSearch,
  toLocalDateTime,
  toQuery,
} from "../utils/helpers";

function Icon({ name }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    className: "navIcon",
  };

  const icons = {
    catalog: (
      <svg {...common}>
        <path d="M4 19.5V6.75A2.75 2.75 0 0 1 6.75 4H20v13.5H6.75A2.75 2.75 0 0 0 4 20.25" />
        <path d="M8 7h8" />
        <path d="M8 10h6" />
      </svg>
    ),
    orders: (
      <svg {...common}>
        <path d="M7 4h10l2 3v13H5V7l2-3Z" />
        <path d="M7 7h10" />
        <path d="M9 12h6" />
        <path d="M9 16h4" />
      </svg>
    ),
    profile: (
      <svg {...common}>
        <path d="M20 21a8 8 0 0 0-16 0" />
        <circle cx="12" cy="8" r="4" />
      </svg>
    ),
    cart: (
      <svg {...common}>
        <path d="M6 6h15l-1.6 8.2a2 2 0 0 1-2 1.6H9.1a2 2 0 0 1-2-1.7L5.7 3.8H3" />
        <circle cx="9" cy="20" r="1.4" />
        <circle cx="18" cy="20" r="1.4" />
      </svg>
    ),
    admin: (
      <svg {...common}>
        <path d="M12 3l7 3v5c0 4.5-2.9 8.4-7 10-4.1-1.6-7-5.5-7-10V6l7-3Z" />
        <path d="M9.5 12l1.7 1.7 3.7-4" />
      </svg>
    ),
    search: (
      <svg {...common}>
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
    ),
  };

  return icons[name] || null;
}

export function Header({ page, go, isAuthorized, isAdmin, user, searchQuery, setSearchQuery, onSearch, onLogout }) {
  const nav = isAdmin
    ? [{ id: "admin", label: "Админ", icon: "admin" }]
    : [
        { id: "catalog", label: "Каталог", icon: "catalog" },
        { id: "orders", label: "Заказы", icon: "orders" },
        { id: "profile", label: "Профиль", icon: "profile" },
      ];

  return (
    <header className="topbar">
      <button className="brand" onClick={() => go(isAdmin ? "admin" : "catalog")}>
        <img className="brandPhoto" src={STORE_LOGO_URL} alt="" />
        <span className="brandText">Время<br />ПриклюЧтений</span>
      </button>

      {!isAdmin && (
        <form className="searchBox" onSubmit={(event) => { event.preventDefault(); onSearch(searchQuery); }}>
          <input
            placeholder="поиск по названию или автору"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
          <button type="submit" aria-label="Найти"><Icon name="search" /></button>
        </form>
      )}

      <nav className="nav">
        {nav.map((item) => (
          <button
            key={item.id}
            className={page === item.id || isAdmin ? "navItem active" : "navItem"}
            onClick={() => go(item.id)}
          >
            <Icon name={item.icon} />
            {item.label}
          </button>
        ))}
      </nav>

      {!isAdmin && (
        <button className={page === "cart" ? "navItem active" : "navItem"} onClick={() => go("cart")}>
          <Icon name="cart" />
          Корзина
        </button>
      )}

      {isAuthorized ? (
        isAdmin ? (
          <button className="loginBtn" onClick={onLogout}>Выйти</button>
        ) : (
          <button className="loginBtn" onClick={() => go("profile")}>{user?.email || "Профиль"}</button>
        )
      ) : (
        <button className="loginBtn" onClick={() => go("login")}>Войти</button>
      )}
    </header>
  );
}
export function AuthPage({ saveAccessToken, apiFetch, notify, onSuccess }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const data = await apiFetch(`/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(form),
        skipAuth: true,
      }, false);

      const user = buildUserFromAuthResponse(data);
      saveAccessToken(data?.accessToken, user);
      notify(mode === "login" ? "Вход выполнен" : "Регистрация выполнена", "success");
      onSuccess?.(user);
    } catch (error) {
      notify(error.message || "Не удалось авторизоваться", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="authPanel">
      <div>
        <h2>{mode === "login" ? "Вход" : "Регистрация"}</h2>
        <p>После входа станут доступны заказы, корзина, оплата и привязанные платёжные реквизиты</p>
      </div>

      <form className="authForm" onSubmit={submit}>
        <input type="email" placeholder="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input type="password" placeholder="пароль" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <button className="primaryBtn" disabled={loading}>{loading ? "Отправка..." : mode === "login" ? "Войти" : "Зарегистрироваться"}</button>
        <button type="button" className="linkBtn" onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Создать аккаунт" : "Уже есть аккаунт"}</button>
      </form>
    </section>
  );
}

export function CatalogPage({ apiFetch, notify, go, isAuthorized, searchQuery }) {
  const [books, setBooks] = useState([]);
  const [selectedBook, setSelectedBook] = useState(null);
  const [filterForm, setFilterForm] = useState(bookFilterDefaults);
  const [appliedFilters, setAppliedFilters] = useState(bookFilterDefaults);
  const [heroHiddenByFilters, setHeroHiddenByFilters] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadBooks = useCallback(async (filtersForRequest = bookFilterDefaults) => {
    setLoading(true);
    try {
      const data = await apiFetch(`/books${toQuery(cleanBookFilters(filtersForRequest))}`);
      setBooks(data?.books || []);
    } catch (error) {
      notify(error.message || "Не удалось загрузить каталог", "error");
    } finally {
      setLoading(false);
    }
  }, [apiFetch, notify]);

  useEffect(() => {
    loadBooks(bookFilterDefaults);
  }, [loadBooks]);

  function applyFilters() {
    setAppliedFilters(filterForm);
    setHeroHiddenByFilters(true);
    loadBooks(filterForm);
  }

  async function openBook(isbn) {
    try {
      setSelectedBook(await apiFetch(`/books/${encodeURIComponent(isbn)}`));
    } catch (error) {
      notify(error.message || "Не удалось открыть книгу", "error");
    }
  }

  const visibleBooks = books.filter((book) => {
    if (appliedFilters.availableOnly && !book.available) return false;
    return matchesBookSearch(book, searchQuery);
  });

  const shouldShowCatalogHero = !normalizeSearch(searchQuery) && !heroHiddenByFilters;

  async function addToBasket(book) {
    try {
      await apiFetch(`/books/basket/${encodeURIComponent(book.isbn)}/add`, { method: "POST" });
      notify("Книга добавлена в корзину", "success");
    } catch (error) {
      notify(error.message || "Не удалось добавить книгу в корзину", "error");
    }
  }

  async function orderNow(book) {
    try {
      const order = await apiFetch(`/orders/${encodeURIComponent(book.isbn)}`, {
        method: "POST",
      });
      notify("Заказ создан, можно перейти к оплате", "success");
      go("payment", { orderId: order?.orderId, paymentId: order?.paymentId, source: "book" });
    } catch (error) {
      notify(error.message || "Не удалось создать заказ", "error");
    }
  }

  return (
    <section className="catalogLayout">
      <aside className="leftFilters">
        <FilterPanel filters={filterForm} setFilters={setFilterForm} onApply={applyFilters} />
      </aside>

      <div className="contentPanel">
        {shouldShowCatalogHero && (
          <section className="catalogHero">
            <div className="eyebrow">Новинки и классика книжного мира</div>
            <h1>Любить чтение — это обменивать часы скуки, неизбежные в жизни, на часы большого наслаждения</h1>
            <p>Выбирайте книги, проверяйте наличие и начинайте новое приключение</p>
            <div className="heroStats">
              <span>{visibleBooks.length} товаров</span>
              <span>Поиск по названию и автору</span>
              <span>Корзина и оплата после входа</span>
            </div>
          </section>
        )}

        <div className="catalogTitle">
          <h2>Каталог книг</h2>
          <span>{visibleBooks.length} товаров</span>
        </div>

        {loading ? <Skeleton text="Загружаю каталог..." /> : (
          <div className="bookRail">
            {visibleBooks.map((book) => (
              <BookCard
                key={book.isbn}
                book={book}
                onOpen={() => openBook(book.isbn)}
                onAddToBasket={() => addToBasket(book)}
                onOrderNow={() => orderNow(book)}
                disabledActions={!isAuthorized}
              />
            ))}
          </div>
        )}

        {!loading && visibleBooks.length === 0 && <EmptyState text="Книг по выбранным условиям пока нет" />}
      </div>

      {selectedBook && (
        <Modal onClose={() => setSelectedBook(null)} title={selectedBook.title}>
          <div className="bookDetails">
            <img src={selectedBook.coverUrl || DEFAULT_COVER} alt="" />
            <div>
              <p><b>ISBN:</b> {selectedBook.isbn}</p>
              <p><b>Автор:</b> {selectedBook.author}</p>
              <p><b>Цена:</b> {money(selectedBook.price)}</p>
              <p><b>Наличие:</b> <span className={selectedBook.available ? "status good" : "status bad"}>{selectedBook.available ? "В наличии" : "Нет в наличии"}</span></p>
              <div className="modalActions">
                <button className="secondaryBtn" onClick={() => addToBasket(selectedBook)}>Добавить в корзину</button>
                <button className="primaryBtn" disabled={!selectedBook.available} onClick={() => orderNow(selectedBook)}>Купить сейчас</button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}

function FilterPanel({ filters, setFilters, onApply }) {
  return (
    <div className="filterStack">
      <section className="filterCard">
        <h3>Фильтры</h3>
        <label className="check"><input type="checkbox" checked={filters.availableOnly} onChange={(e) => setFilters({ ...filters, availableOnly: e.target.checked })} /> В наличии</label>
        <Select label="Тип" value={filters.type} onChange={(type) => setFilters({ ...filters, type })} options={filterDictionaries.type} />
        <Select label="Сортировка" value={filters.field} onChange={(field) => setFilters({ ...filters, field })} options={filterDictionaries.bookField} />
        <Select label="Порядок" value={filters.direction} onChange={(direction) => setFilters({ ...filters, direction })} options={filterDictionaries.direction} />
        <button className="primaryBtn full" onClick={onApply}>Применить</button>
      </section>
    </div>
  );
}
function BookCard({ book, onOpen, onAddToBasket, onOrderNow, disabledActions }) {
  return (
    <article className="bookCard">
      <button className="coverBtn" onClick={onOpen}>
        <img src={book.coverUrl || DEFAULT_COVER} alt={book.title || "Обложка книги"} />
      </button>
      <div className="bookMetaRow">
        <span className="binding">Твёрдая обложка</span>
        <span className="miniBadge">Book</span>
      </div>
      <h3>{book.title}</h3>
      <p>{book.author}</p>
      <div className="rating">★ ★ ★ ★ ☆ <span>16</span></div>
      <div className="priceRow">
        <b>{money(book.price)}</b>
        <span className={book.available ? "status good" : "status bad"}>{book.available ? "В наличии" : "Нет"}</span>
      </div>
      <button className="primaryBtn buy" onClick={onOrderNow} disabled={!book.available || disabledActions}>Купить</button>
      <button className="secondaryBtn buy" onClick={onAddToBasket} disabled={disabledActions}>Добавить в корзину</button>
    </article>
  );
}

export function CartPage({ apiFetch, notify, go, authRequired }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadBasket = useCallback(async () => {
    setLoading(true);
    try {
      // По текущему контроллеру корзина находится в BookController: /books/basket
      // Если на backend из-за двойной аннотации путь отличается, поменять только здесь.
      const data = await apiFetch("/books/basket", { method: "POST" });
      setBooks(data?.books || []);
    } catch (error) {
      if (error.status !== 401) {
        notify(error.message || "Не удалось загрузить корзину", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [apiFetch, notify]);

  useEffect(() => {
    if (!authRequired) {
      loadBasket();
    }
  }, [authRequired, loadBasket]);

  async function removeFromBasket(isbn) {
    try {
      await apiFetch(`/books/basket/${encodeURIComponent(isbn)}/writeOff`, { method: "POST" });
      notify("Книга удалена из корзины", "success");
      loadBasket();
    } catch (error) {
      notify(error.message || "Не удалось удалить книгу", "error");
    }
  }

  async function checkoutBasket() {
    try {
      const order = await apiFetch("/orders", {
        method: "POST",
      });
      notify("Заказ по корзине создан", "success");
      go("payment", { orderId: order?.orderId, paymentId: order?.paymentId, source: "basket" });
    } catch (error) {
      notify(error.message || "Не удалось оформить корзину", "error");
    }
  }

  if (authRequired) {
    return <EmptyState text="Войдите или зарегистрируйтесь, чтобы открыть профиль" />;
  }

  return (
    <section className="page">
      <PageTitle title="Корзина" subtitle="Книги в корзине хранятся на backend и загружаются через BookController" />
      {loading ? <Skeleton text="Загружаю корзину..." /> : !books.length ? <EmptyState text="Корзина пустая" /> : (
        <>
          <div className="cartList">
            {books.map((book) => (
              <div className="cartItem" key={book.isbn}>
                <img src={book.coverUrl || DEFAULT_COVER} alt="" />
                <div>
                  <h3>{book.title}</h3>
                  <p>{book.author}</p>
                  <b>{money(book.price)}</b>
                </div>
                <button className="linkDangerBtn" onClick={() => removeFromBasket(book.isbn)}>Удалить из корзины</button>
              </div>
            ))}
          </div>
          <div className="summary">
            <b>Итого: {money(books.reduce((sum, book) => sum + Number(book.price || 0), 0))}</b>
            <button className="primaryBtn" onClick={checkoutBasket}>Оформить и перейти к оплате</button>
          </div>
        </>
      )}
    </section>
  );
}

export function OrdersPage({ apiFetch, authRequired, notify, go }) {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [filters, setFilters] = useState(orderFilterDefaults);
  const [loading, setLoading] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch(`/orders${toQuery(cleanOrderFilters(filters))}`);
      setOrders(data?.orders || []);
    } catch (error) {
      if (error.status !== 401) notify(error.message || "Не удалось загрузить заказы", "error");
    } finally {
      setLoading(false);
    }
  }, [apiFetch, filters, notify]);

  useEffect(() => {
    if (!authRequired) loadOrders();
  }, [authRequired, loadOrders]);

  async function openOrder(orderId) {
    try {
      setSelectedOrder(await apiFetch(`/orders/${orderId}`));
    } catch (error) {
      notify(error.message || "Не удалось открыть заказ", "error");
    }
  }

  async function cancelOrder(orderId) {
    try {
      await apiFetch(`/orders/${orderId}/cancel`, { method: "POST" });
      notify("Заказ отменён", "success");
      loadOrders();
    } catch (error) {
      notify(error.message || "Не удалось отменить заказ", "error");
    }
  }

  if (authRequired) return <EmptyState text="Войдите или зарегистрируйтесь, чтобы открыть профиль" />;

  return (
    <section className="page">
      <PageTitle title="Мои заказы" subtitle="История заказов пользователя и переход к оплате" />
      <div className="catalogToolbar">
        <Select label="Тип" value={filters.type} onChange={(type) => setFilters({ ...filters, type })} options={filterDictionaries.orderType} />
        <Select label="Сортировка" value={filters.field} onChange={(field) => setFilters({ ...filters, field })} options={filterDictionaries.orderField} />
        <Select label="Порядок" value={filters.direction} onChange={(direction) => setFilters({ ...filters, direction })} options={filterDictionaries.direction} />
        <label className="check"><input type="checkbox" checked={filters.filtered} onChange={(e) => setFilters({ ...filters, filtered: e.target.checked })} /> Фильтр по периоду</label>
        <input type="datetime-local" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} />
        <input type="datetime-local" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} />
        <button className="secondaryBtn" onClick={loadOrders}>Обновить</button>
      </div>
      {loading ? <Skeleton text="Загружаю заказы..." /> : <OrdersTable orders={orders} onOpen={openOrder} onCancel={cancelOrder} onPay={(order) => go("payment", { orderId: order.id })} />}
      {selectedOrder && <OrderModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />}
    </section>
  );
}

function OrdersTable({ orders, onOpen, onCancel, adminMode = false, onComplete, onPay }) {
  if (!orders.length) return <EmptyState text="Заказов пока нет" />;

  return (
    <div className="tableWrap">
      <table>
        <thead><tr><th>ID</th><th>Статус</th><th>Клиент</th><th>Сумма</th><th>ISBN</th><th>Дата завершения</th><th></th></tr></thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>{order.id}</td>
              <td><span className="pill">{order.status}</span></td>
              <td>{order.customerId || "—"}</td>
              <td>{money(order.totalPrice)}</td>
              <td>{(order.isbns || []).join(", ") || "—"}</td>
              <td>{formatDate(order.completionDate)}</td>
              <td className="rowActions">
                <button className="linkBtn" onClick={() => onOpen(order.id)}>открыть</button>
                {!adminMode && <button className="linkBtn" onClick={() => onPay(order)}>оплатить</button>}
                {!adminMode && <button className="linkDangerBtn" onClick={() => onCancel(order.id)}>отменить</button>}
                {adminMode && <button className="linkBtn" onClick={() => onComplete(order.id)}>завершить</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PaymentPage({ apiFetch, notify, initial, go }) {
  const [paymentId, setPaymentId] = useState(initial?.paymentId || "");
  const [orderId] = useState(initial?.orderId || "");
  const [cards, setCards] = useState([]);
  const [selectedCardId, setSelectedCardId] = useState("");
  const [newCard, setNewCard] = useState({ cardNumber: "", cardHolder: "", expiryMonth: "", expiryYear: "", cvc: "" });
  const [paymentError, setPaymentError] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadCards = useCallback(async () => {
    try {
      const data = await apiFetch("/payments/card/bind");
      const nextCards = Array.isArray(data) ? data : [];
      setCards(nextCards);
      setSelectedCardId((prev) => prev || nextCards[0]?.cardId || "");
    } catch (error) {
      if (error.status !== 401 && error.status !== 403) notify(error.message || "Не удалось загрузить карты", "error");
    }
  }, [apiFetch, notify]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  async function bindCard(event) {
    event.preventDefault();
    try {
      const card = await apiFetch("/payments/card/bind", { method: "POST", body: JSON.stringify(newCard) });
      notify("Карта привязана", "success");
      setNewCard({ cardNumber: "", cardHolder: "", expiryMonth: "", expiryYear: "", cvc: "" });
      await loadCards();
      setSelectedCardId(card?.cardId || "");
    } catch (error) {
      notify(error.message || "Не удалось привязать карту", "error");
    }
  }

  async function setDefaultCard(cardId) {
    try {
      await apiFetch("/payments/card/bind", {
        method: "PATCH",
        body: JSON.stringify({ cardId: Number(cardId) }),
      });
      notify("Карта выбрана по умолчанию", "success");
      await loadCards();
      setSelectedCardId(String(cardId));
    } catch (error) {
      notify(error.message || "Не удалось выбрать карту по умолчанию", "error");
    }
  }

  async function startPayment() {
    if (!paymentId) {
      notify("Не передан paymentId. После создания заказа backend должен вернуть paymentId", "warning");
      return;
    }

    setLoading(true);
    setPaymentError(null);
    try {
      const data = await apiFetch(`/payments/${paymentId}/start`, {
        method: "POST",
        body: JSON.stringify(selectedCardId ? { cardId: Number(selectedCardId) } : {}),
      });
      notify(`Платёж: ${data?.status || "запущен"}`, "success");
      go("orders");
    } catch (error) {
      if (isPaymentException(error)) {
        setPaymentError({ title: "Оплата пока недоступна", message: error.message, code: error.code });
        notify("Оплата пока недоступна", "warning");
      } else {
        notify(error.message || "Не удалось начать оплату", "error");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="page paymentPage">
      <PageTitle title="Оплата заказа" subtitle="Отдельная страница оплаты вызывается после создания заказа из карточки книги, каталога или корзины" />

      <div className="paymentGrid">
        <div className="cardForm">
          <h3>Платёж</h3>
          <label>Order ID<input value={orderId || ""} readOnly placeholder="orderId" /></label>
          <label>Payment ID<input value={paymentId} onChange={(e) => setPaymentId(e.target.value)} placeholder="paymentId из CreateOrderOutput" /></label>
          <label>Привязанная карта
            <select value={selectedCardId} onChange={(e) => setSelectedCardId(e.target.value)}>
              <option value="">Карта по умолчанию</option>
              {cards.map((card) => <option key={card.cardId} value={card.cardId}>{card.maskedPan} · {card.paymentSystem}</option>)}
            </select>
          </label>
          {paymentError && <div className="paymentError"><b>{paymentError.title}</b><p>{paymentError.message}</p><small>{paymentError.code || "PAYMENT_ERROR"}</small></div>}
          <button className="primaryBtn" onClick={startPayment} disabled={loading}>{loading ? "Оплата..." : "Оплатить"}</button>
        </div>

        <form className="cardForm" onSubmit={bindCard}>
          <h3>Привязать реквизиты оплаты</h3>
          <input placeholder="Номер карты" value={newCard.cardNumber} onChange={(e) => setNewCard({ ...newCard, cardNumber: e.target.value })} required />
          <input placeholder="Держатель" value={newCard.cardHolder} onChange={(e) => setNewCard({ ...newCard, cardHolder: e.target.value })} required />
          <div className="twoCols">
            <input placeholder="MM" value={newCard.expiryMonth} onChange={(e) => setNewCard({ ...newCard, expiryMonth: e.target.value })} required />
            <input placeholder="YYYY" value={newCard.expiryYear} onChange={(e) => setNewCard({ ...newCard, expiryYear: e.target.value })} required />
          </div>
          <input placeholder="CVC" value={newCard.cvc} onChange={(e) => setNewCard({ ...newCard, cvc: e.target.value })} required />
          <button className="secondaryBtn">Привязать карту</button>
        </form>
      </div>

      <section className="noteBlock">
        <b>Как ловлю PaymentException на фронте</b>
        <p>apiFetch читает errorCode из ErrorResponse. Если Handler вернёт, например, PAYMENT_UNAVAILABLE или PAYMENT_ERROR, функция isPaymentException покажет отдельный блок «Оплата пока недоступна». Дополнительно есть fallback по тексту ошибки, если errorCode ещё не добавлен</p>
      </section>
    </section>
  );
}

export function ProfilePage({ apiFetch, notify, authRequired, user, onLogout }) {
  const [cards, setCards] = useState([]);
  const [newCard, setNewCard] = useState({ cardNumber: "", cardHolder: "", expiryMonth: "", expiryYear: "", cvc: "" });
  const [paymentServiceAvailable, setPaymentServiceAvailable] = useState(true);

  const loadCards = useCallback(async () => {
    try {
      const data = await apiFetch("/payments/card/bind");
      setCards(Array.isArray(data) ? data : []);
      setPaymentServiceAvailable(true);
    } catch (error) {
      if (error.status !== 401 && error.status !== 403) {
        setPaymentServiceAvailable(false);
        notify(error.message || "Сервис оплаты временно недоступен", "warning");
      }
    }
  }, [apiFetch, notify]);

  useEffect(() => {
    if (!authRequired) loadCards();
  }, [authRequired, loadCards]);

  async function bindCard(event) {
    event.preventDefault();
    try {
      const card = await apiFetch("/payments/card/bind", { method: "POST", body: JSON.stringify(newCard) });
      notify("Карта привязана", "success");
      setNewCard({ cardNumber: "", cardHolder: "", expiryMonth: "", expiryYear: "", cvc: "" });
      await loadCards();
    } catch (error) {
      setPaymentServiceAvailable(false);
      notify(error.message || "Не удалось привязать карту", "error");
    }
  }

  async function setDefaultCard(cardId) {
    try {
      await apiFetch("/payments/card/bind", {
        method: "PATCH",
        body: JSON.stringify({ cardId: Number(cardId) }),
      });
      notify("Карта выбрана по умолчанию", "success");
      await loadCards();
    } catch (error) {
      notify(error.message || "Не удалось выбрать карту по умолчанию", "error");
    }
  }

  if (authRequired) return <EmptyState text="Войдите или зарегистрируйтесь, чтобы открыть профиль" />;

  return (
    <section className="page">
      <PageTitle title="Профиль" subtitle="Личные данные и привязанные карты для оплаты заказов" />
      <div className="profileHeader">
        <div>
          <b>{user?.email || "Пользователь"}</b>
          <span>{(user?.roles || []).join(", ") || "ROLE_USER"}</span>
        </div>
        <button className="secondaryBtn" onClick={onLogout}>Выйти</button>
      </div>
      <div className="paymentGrid">
        <div className="cardForm">
          <h3>Привязанные карты</h3>
          {!paymentServiceAvailable && <p className="mutedText">Сервис оплаты сейчас недоступен. Добавление и выбор карты временно невозможны</p>}
          {paymentServiceAvailable && !cards.length && <p className="mutedText">Карт пока нет</p>}
          {cards.map((card) => (
            <div className="savedCard" key={card.cardId}>
              <div>
                <b>{card.maskedPan || `Карта #${card.cardId}`}</b>
                <span>{card.paymentSystem || "Платёжная карта"}</span>
              </div>
              {card.isDefault || card.defaultCard ? (
                <span className="pill">Основная</span>
              ) : (
                <button className="linkBtn" onClick={() => setDefaultCard(card.cardId)}>Основной</button>
              )}
            </div>
          ))}
        </div>

        <form className="cardForm" onSubmit={bindCard}>
          <h3>Добавить карту</h3>
          <input placeholder="Номер карты" value={newCard.cardNumber} onChange={(e) => setNewCard({ ...newCard, cardNumber: e.target.value })} required />
          <input placeholder="Держатель" value={newCard.cardHolder} onChange={(e) => setNewCard({ ...newCard, cardHolder: e.target.value })} required />
          <div className="twoCols">
            <input placeholder="MM" value={newCard.expiryMonth} onChange={(e) => setNewCard({ ...newCard, expiryMonth: e.target.value })} required />
            <input placeholder="YYYY" value={newCard.expiryYear} onChange={(e) => setNewCard({ ...newCard, expiryYear: e.target.value })} required />
          </div>
          <input placeholder="CVC" value={newCard.cvc} onChange={(e) => setNewCard({ ...newCard, cvc: e.target.value })} required />
          <button className="secondaryBtn" disabled={!paymentServiceAvailable}>Добавить карту</button>
        </form>
      </div>
    </section>
  );
}


export function AdminPage({ apiFetch, notify }) {
  const [tab, setTab] = useState("orders");
  const tabs = [["orders", "Заказы"], ["books", "Склад книг"], ["requests", "Заявки"], ["analytics", "Аналитика"], ["users", "Права"]];

  return (
    <section className="page">
      <PageTitle title="Панель администратора" subtitle="Раздел показывается только если роль пользователя ADMIN" />
      <div className="tabs">{tabs.map(([id, label]) => <button key={id} className={tab === id ? "tab active" : "tab"} onClick={() => setTab(id)}>{label}</button>)}</div>
      {tab === "orders" && <AdminOrders apiFetch={apiFetch} notify={notify} />}
      {tab === "books" && <AdminBooks apiFetch={apiFetch} notify={notify} />}
      {tab === "requests" && <AdminRequests apiFetch={apiFetch} notify={notify} />}
      {tab === "analytics" && <AdminAnalytics apiFetch={apiFetch} notify={notify} />}
      {tab === "users" && <AdminUsers apiFetch={apiFetch} notify={notify} />}
    </section>
  );
}

function AdminOrders({ apiFetch, notify }) {
  const [orders, setOrders] = useState([]);
  const [filters, setFilters] = useState(orderFilterDefaults);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [path, setPath] = useState("");

  const loadOrders = useCallback(async () => {
    try {
      const data = await apiFetch(`/admin${toQuery(cleanOrderFilters(filters))}`);
      setOrders(data?.orders || []);
    } catch (error) {
      notify(error.message || "Не удалось загрузить админские заказы", "error");
    }
  }, [apiFetch, filters, notify]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  async function complete(orderId) {
    try {
      await apiFetch(`/admin/orders/${orderId}/complete`, { method: "POST" });
      notify("Заказ завершён", "success");
      loadOrders();
    } catch (error) { notify(error.message || "Не удалось завершить заказ", "error"); }
  }

  async function csv(action) {
    try {
      await apiFetch(`/admin/orders/${action}${toQuery({ path })}`, { method: action === "import" ? "POST" : "GET" });
      notify(action === "import" ? "Импорт выполнен" : "Экспорт выполнен", "success");
      loadOrders();
    } catch (error) { notify(error.message || "CSV-операция не выполнена", "error"); }
  }

  return <div className="adminBlock">
    <div className="catalogToolbar">
      <Select label="Сортировка" value={filters.field} onChange={(field) => setFilters({ ...filters, field })} options={filterDictionaries.orderField} />
      <Select label="Порядок" value={filters.direction} onChange={(direction) => setFilters({ ...filters, direction })} options={filterDictionaries.direction} />
      <button className="secondaryBtn" onClick={loadOrders}>Обновить</button>
    </div>
    <div className="inlineForm"><input placeholder="Путь к CSV" value={path} onChange={(e) => setPath(e.target.value)} /><button className="secondaryBtn" onClick={() => csv("export")}>Экспорт</button><button className="secondaryBtn" onClick={() => csv("import")}>Импорт</button></div>
    <OrdersTable orders={orders} adminMode onOpen={async (id) => setSelectedOrder(await apiFetch(`/orders/${id}`))} onComplete={complete} />
    {selectedOrder && <OrderModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />}
  </div>;
}

function AdminBooks({ apiFetch, notify }) {
  const [form, setForm] = useState({ isbn: "", title: "", author: "", price: "" });
  const [isbn, setIsbn] = useState("");
  const [path, setPath] = useState("");

  async function createBook(event) {
    event.preventDefault();
    try {
      await apiFetch("/books/stock", { method: "POST", body: JSON.stringify({ ...form, price: Number(form.price) }) });
      notify("Книга создана", "success");
      setForm({ isbn: "", title: "", author: "", price: "" });
    } catch (error) { notify(error.message || "Не удалось создать книгу", "error"); }
  }

  async function stockAction(action) {
    if (!isbn) return notify("Укажите ISBN", "info");
    try {
      await apiFetch(`/books/stock/${encodeURIComponent(isbn)}/${action}`, { method: "POST" });
      notify(action === "add" ? "Книга добавлена на склад" : "Книга списана", "success");
    } catch (error) { notify(error.message || "Операция не выполнена", "error"); }
  }

  async function csv(action) {
    try {
      await apiFetch(`/books/stock/${action}${toQuery({ path })}`, { method: action === "import" ? "POST" : "GET" });
      notify(action === "import" ? "Импорт книг выполнен" : "Экспорт книг выполнен", "success");
    } catch (error) { notify(error.message || "CSV-операция не выполнена", "error"); }
  }

  return <div className="adminGrid">
    <form className="cardForm" onSubmit={createBook}><h3>Создать книгу</h3><input placeholder="ISBN" value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} required /><input placeholder="Название" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /><input placeholder="Автор" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} required /><input type="number" step="0.01" placeholder="Цена" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /><button className="primaryBtn">Создать</button></form>
    <div className="cardForm"><h3>Склад</h3><input placeholder="ISBN" value={isbn} onChange={(e) => setIsbn(e.target.value)} /><button className="secondaryBtn" onClick={() => stockAction("add")}>Добавить на склад</button><button className="secondaryBtn" onClick={() => stockAction("writeoff")}>Списать</button></div>
    <div className="cardForm"><h3>CSV</h3><input placeholder="Путь к файлу" value={path} onChange={(e) => setPath(e.target.value)} /><button className="secondaryBtn" onClick={() => csv("export")}>Экспорт</button><button className="secondaryBtn" onClick={() => csv("import")}>Импорт</button></div>
  </div>;
}

function AdminRequests({ apiFetch, notify }) {
  const [requests, setRequests] = useState([]);
  const [filters, setFilters] = useState({ type: "REQUEST", direction: "ASC", field: "TITLE" });
  const load = useCallback(async () => {
    try { const data = await apiFetch(`/requests${toQuery(filters)}`); setRequests(data?.bookRequests || []); }
    catch (error) { notify(error.message || "Не удалось загрузить заявки", "error"); }
  }, [apiFetch, filters, notify]);
  useEffect(() => { load(); }, [load]);

  return <div><div className="catalogToolbar"><Select label="Сортировка" value={filters.field} onChange={(field) => setFilters({ ...filters, field })} options={filterDictionaries.bookField} /><Select label="Порядок" value={filters.direction} onChange={(direction) => setFilters({ ...filters, direction })} options={filterDictionaries.direction} /><button className="secondaryBtn" onClick={load}>Обновить</button></div><div className="bookRail">{requests.map((request) => <BookCard key={request.isbn} book={request} onOpen={() => {}} onAddToBasket={() => {}} onOrderNow={() => {}} disabledActions />)}</div>{!requests.length && <EmptyState text="Заявок пока нет" />}</div>;
}

function AdminAnalytics({ apiFetch, notify }) {
  const [period, setPeriod] = useState({ from: "", to: "" });
  const [earnings, setEarnings] = useState(null);
  const [count, setCount] = useState(null);
  const query = toQuery({ from: toLocalDateTime(period.from), to: toLocalDateTime(period.to) });
  async function loadEarnings() { try { setEarnings((await apiFetch(`/admin/earnings${query}`))?.totalEarnings); } catch (e) { notify(e.message || "Не удалось получить выручку", "error"); } }
  async function loadCount() { try { setCount((await apiFetch(`/admin/orders/completed/count${query}`))?.count); } catch (e) { notify(e.message || "Не удалось получить количество", "error"); } }
  return <div className="analytics"><div className="catalogToolbar"><input type="datetime-local" value={period.from} onChange={(e) => setPeriod({ ...period, from: e.target.value })} /><input type="datetime-local" value={period.to} onChange={(e) => setPeriod({ ...period, to: e.target.value })} /><button className="secondaryBtn" onClick={loadEarnings}>Выручка</button><button className="secondaryBtn" onClick={loadCount}>Кол-во завершённых</button></div><div className="statGrid"><div className="statCard"><span>Выручка</span><b>{earnings === null ? "—" : money(earnings)}</b></div><div className="statCard"><span>Завершённые заказы</span><b>{count === null ? "—" : count}</b></div></div></div>;
}

function AdminUsers({ apiFetch, notify }) {
  const [id, setId] = useState("");
  async function assignAdmin() { if (!id) return notify("Укажите ID пользователя", "info"); try { await apiFetch(`/admin/assign-admin/${id}`, { method: "POST" }); notify("Пользователь назначен администратором", "success"); setId(""); } catch (e) { notify(e.message || "Не удалось назначить администратора", "error"); } }
  return <div className="cardForm"><h3>Назначить администратора</h3><input type="number" placeholder="ID пользователя" value={id} onChange={(e) => setId(e.target.value)} /><button className="primaryBtn" onClick={assignAdmin}>Назначить</button></div>;
}

function OrderModal({ order, onClose }) {
  return <Modal onClose={onClose} title={`Заказ #${order.id}`}><div className="orderDetails"><p><b>Клиент:</b> {order.customerId || "—"}</p><p><b>Статус:</b> {order.status}</p><p><b>Создан:</b> {formatDate(order.createdDate)}</p><p><b>Завершён:</b> {formatDate(order.completionDate)}</p><p><b>Сумма:</b> {money(order.totalPrice)}</p><p><b>ISBN:</b> {(order.isbns || []).join(", ") || "—"}</p></div></Modal>;
}

function PageTitle({ title, subtitle }) { return <div className="pageTitle"><h1>{title}</h1><p>{subtitle}</p></div>; }
function Select({ label, value, onChange, options }) { return <label className="selectLabel"><span>{label}</span><select value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option value={o} key={o}>{optionLabels[o] || o}</option>)}</select></label>; }
function FilterChip({ label, value }) { return <div className="filterChip"><span>{label}:</span><b>{value}</b></div>; }
function Modal({ title, children, onClose }) { return <div className="modalBackdrop" onMouseDown={onClose}><section className="modal" onMouseDown={(e) => e.stopPropagation()}><div className="modalHeader"><h2>{title}</h2><button className="ghostBtn" onClick={onClose}>✕</button></div>{children}</section></div>; }
export function Toast({ toast }) { return <div className={`toast ${toast.variant}`}>{toast.message}</div>; }
function Skeleton({ text }) { return <div className="skeleton">{text}</div>; }
function EmptyState({ text }) { return <div className="empty">{text}</div>; }

