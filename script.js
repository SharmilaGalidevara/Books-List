/* Bhakti Books Library - localStorage CRUD, search, and rendering */
(function () {
  const STORAGE_KEY = 'bhakti_books_v1';
  const USERS_KEY = 'bhakti_users_v1';
  const SESSION_KEY = 'bhakti_session_v1';
  const CARTS_KEY = 'bhakti_carts_v1';
  // Static list of cover files present under books/ (derived from project)
  const COVER_FILES = [
    'A Second Chance.avif',
    'Beyond Birth and Death.avif',
    'Bhagavad-gītā As It Is.avif',
    'Civilization and Transcendence.avif',
    'Dharma.jpg',
    'Easy Journey to Other Planets.jpg',
    'Kṛṣṇa, the Supreme Personality of Godhead.avif',
    'Laws of Nature.jpg',
    'Mahābhārata.avif',
    'On the Way to Kṛṣṇa.avif',
    'Perfect Questions, Perfect Answers.avif',
    'Rāja-vidyā The King of Knowledge.avif',
    'Rāmāyaṇa.avif',
    'Teachings of Lord Caitanya.avif',
    'Teachings of Lord Kapila.avif',
    'Teachings of Queen Kuntī.avif',
    'The Journey of Self-Discovery.avif',
    'The Path of Perfection.avif',
    'The Perfection of Yoga.avif',
    'The Science of Self-Realization.avif',
    'Śrī Brahma-saṁhitā.avif',
    'Śrī Īśopaniṣad.avif',
    'Śrīmad-Bhāgavatam.avif',
  ];

  const els = {
    // Sections and containers
    secFeatured: document.getElementById('sec-featured'),
    secGita: document.getElementById('sec-gita'),
    secBhagavatam: document.getElementById('sec-bhagavatam'),
    secCaitanya: document.getElementById('sec-caitanya'),
    secAll: document.getElementById('sec-all'),
    // Common UI elements
    empty: document.getElementById('emptyState'),
    search: document.getElementById('searchInput'),
    addBtn: document.getElementById('addBookBtn'),
    heroAddBtn: document.getElementById('heroAddBtn'),
    allAddBtn: document.getElementById('allAddBtn'),
    emptyAddBtn: document.getElementById('emptyAddBtn'),
    modal: document.getElementById('bookModal'),
    form: document.getElementById('bookForm'),
    modalTitle: document.getElementById('modalTitle'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    cancelBtn: document.getElementById('cancelBtn'),
    saveBtn: document.getElementById('saveBookBtn'),
    cardTpl: document.getElementById('bookCardTemplate'),
    navLinks: Array.from(document.querySelectorAll('.section-nav .nav-link')),
    // Auth
    signInBtn: document.getElementById('signInBtn'),
    signOutBtn: document.getElementById('signOutBtn'),
    authUserLabel: document.getElementById('authUserLabel'),
    authModal: document.getElementById('authModal'),
    authForm: document.getElementById('authForm'),
    closeAuthBtn: document.getElementById('closeAuthBtn'),
    adminBtn: document.getElementById('adminBtn'),
    authCancelBtn: document.getElementById('authCancelBtn'),
    // Admin
    adminSection: document.getElementById('admin'),
    usersTableBody: (function(){ const t=document.getElementById('usersTable'); return t? t.querySelector('tbody'): null; })(),
  };

  let state = {
    books: [],
    query: '',
    users: [],
    session: null, // { email, role, name }
  };

  function uid() {
    return 'b_' + Math.random().toString(36).slice(2, 10);
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state.books = seed();
        persist();
        return;
      }
      state.books = JSON.parse(raw);
      if (!Array.isArray(state.books)) throw new Error('Bad storage');
    } catch (e) {
      console.warn('Storage parse error, resetting:', e);
      state.books = seed();
      persist();
    }

    // Users and session
    try {
      const uraw = localStorage.getItem(USERS_KEY);
      state.users = uraw ? JSON.parse(uraw) : [];
    } catch { state.users = []; }
    // Ensure a default admin exists (demo only)
    if (!state.users.some(u => u.role === 'admin')) {
      state.users.push({ email: 'admin@local', name: 'Admin', role: 'admin', password: 'admin' });
      persistUsers();
    }
    try {
      const sraw = localStorage.getItem(SESSION_KEY);
      state.session = sraw ? JSON.parse(sraw) : null;
    } catch { state.session = null; }
  }

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.books));
  }

  function persistUsers() {
    localStorage.setItem(USERS_KEY, JSON.stringify(state.users));
  }

  function setSession(sess) {
    state.session = sess;
    if (sess) localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
    else localStorage.removeItem(SESSION_KEY);
    updateAuthUI();
  }

  function getCarts() {
    try { return JSON.parse(localStorage.getItem(CARTS_KEY) || '{}'); } catch { return {}; }
  }
  function setCarts(carts) {
    localStorage.setItem(CARTS_KEY, JSON.stringify(carts || {}));
  }

  function addToCart(bookId) {
    if (!state.session) { openAuth(); return; }
    const carts = getCarts();
    const key = state.session.email;
    const arr = Array.isArray(carts[key]) ? carts[key] : [];
    if (!arr.includes(bookId)) arr.push(bookId);
    carts[key] = arr;
    setCarts(carts);
    alert('Added to cart');
    if (isAdmin()) renderUsersTable();
  }

  function isAdmin() {
    return !!(state.session && state.session.role === 'admin');
  }

  function seed() {
    return [
      {
        id: uid(),
        title: 'Bhagavad-gita As It Is',
        author: 'A.C. Bhaktivedanta Swami Prabhupada',
        year: 1972,
        tags: ['gita', 'philosophy', 'bhakti', 'featured'],
        notes: 'Complete edition with purports',
      },
      {
        id: uid(),
        title: 'Srimad-Bhagavatam (Canto 1)',
        author: 'A.C. Bhaktivedanta Swami Prabhupada',
        year: 1972,
        tags: ['bhagavatam', 'canto1', 'scripture', 'featured'],
        notes: 'Creation and introduction to the sages',
      },
      {
        id: uid(),
        title: 'Sri Caitanya-caritamrita (Adi-lila)',
        author: 'A.C. Bhaktivedanta Swami Prabhupada',
        year: 1975,
        tags: ['caitanya', 'gaudiya', 'bhakti'],
        notes: 'Life and teachings of Sri Caitanya Mahaprabhu',
      },
    ];
  }

  function matchesQuery(book, q) {
    if (!q) return true;
    q = q.toLowerCase();
    const hay = [book.title, book.author, (book.tags||[]).join(','), book.notes||'']
      .join(' ').toLowerCase();
    return hay.includes(q);
  }

  function createCard(b) {
    const card = els.cardTpl.content.firstElementChild.cloneNode(true);
    card.querySelector('.book-title').textContent = b.title || '';
    card.querySelector('.book-year').textContent = b.year ? String(b.year) : '';
    card.querySelector('.book-author').textContent = b.author || '';

    const tagsEl = card.querySelector('.book-tags');
    tagsEl.innerHTML = '';
    (b.tags || []).forEach(t => {
      const span = document.createElement('span');
      span.className = 'tag';
      span.textContent = t;
      tagsEl.appendChild(span);
    });

    const notesEl = card.querySelector('.book-notes');
    notesEl.textContent = b.notes || '';

    const editBtn = card.querySelector('[data-action="edit"]');
    const delBtn = card.querySelector('[data-action="delete"]');
    if (isAdmin()) {
      editBtn.addEventListener('click', () => openEdit(b.id));
      delBtn.addEventListener('click', () => removeBook(b.id));
    } else {
      editBtn.style.display = 'none';
      delBtn.style.display = 'none';
      // Inject Add to Cart for regular users
      const actions = card.querySelector('.book-actions');
      const cartBtn = document.createElement('button');
      cartBtn.className = 'btn sm primary';
      cartBtn.textContent = 'Add to Cart';
      cartBtn.addEventListener('click', () => addToCart(b.id));
      actions.appendChild(cartBtn);
    }
    return card;
  }

  function render() {
    const filtered = state.books
      .slice()
      .filter(b => matchesQuery(b, state.query))
      .sort((a, b) => (a.title || '').localeCompare(b.title || ''));

    const hasAny = filtered.length > 0;
    els.empty.classList.toggle('hidden', hasAny);

    // Clear all section containers
    [els.secFeatured, els.secGita, els.secBhagavatam, els.secCaitanya, els.secAll]
      .forEach(sec => { if (sec) sec.innerHTML = ''; });

    if (!hasAny) return;

    const intoFeatured = filtered.filter(b => (b.tags||[]).some(t => ['featured','recommend'].includes(t.toLowerCase()))).slice(0, 12);
    const intoGita = filtered.filter(b => (b.tags||[]).some(t => t.toLowerCase().includes('gita')));
    const intoBhagavatam = filtered.filter(b => (b.tags||[]).some(t => t.toLowerCase().includes('bhagavatam')));
    const intoCaitanya = filtered.filter(b => (b.tags||[]).some(t => t.toLowerCase().includes('caitanya')));
    const intoAll = filtered;

    const map = [
      [els.secFeatured, intoFeatured],
      [els.secGita, intoGita],
      [els.secBhagavatam, intoBhagavatam],
      [els.secCaitanya, intoCaitanya],
      [els.secAll, intoAll],
    ];
    for (const [container, list] of map) {
      if (!container) continue;
      const frag = document.createDocumentFragment();
      list.forEach(b => frag.appendChild(createCard(b)));
      container.appendChild(frag);
    }
  }

  function removeBook(id) {
    if (!isAdmin()) { alert('Only admin can delete.'); return; }
    const b = state.books.find(x => x.id === id);
    if (!b) return;
    const ok = confirm(`Delete "${b.title}" by ${b.author}?`);
    if (!ok) return;
    state.books = state.books.filter(x => x.id !== id);
    persist();
    render();
  }

  // Auth UI
  function updateAuthUI() {
    const u = state.session;
    if (els.authUserLabel) els.authUserLabel.classList.toggle('hide', !u);
    if (els.authUserLabel) els.authUserLabel.textContent = u ? `${u.name || u.email} (${u.role})` : '';
    if (els.signInBtn) els.signInBtn.classList.toggle('hide', !!u);
    if (els.signOutBtn) els.signOutBtn.classList.toggle('hide', !u);
    // Gate add book
    if (els.addBtn) {
      els.addBtn.style.display = isAdmin() ? 'inline-block' : 'none';
    }
    // Admin section
    if (els.adminSection) els.adminSection.classList.toggle('is-visible', isAdmin());
    if (isAdmin()) renderUsersTable();
    render(); // re-render to adjust buttons on cards
  }

  function renderUsersTable() {
    if (!els.usersTableBody) return;
    const carts = getCarts();
    els.usersTableBody.innerHTML = '';
    state.users.forEach(u => {
      const tr = document.createElement('tr');
      const cartItems = Array.isArray(carts[u.email]) ? carts[u.email].length : 0;
      tr.innerHTML = `<td>${u.name || ''}</td><td>${u.email}</td><td>${u.role}</td><td>${cartItems}</td>`;
      els.usersTableBody.appendChild(tr);
    });
  }

  function openAuth() {
    if (els.authModal) els.authModal.showModal();
  }
  function closeAuth() {
    if (els.authModal && typeof els.authModal.close === 'function') els.authModal.close();
  }

  function onAuthSubmit(e) {
    e.preventDefault();
    const fd = new FormData(els.authForm);
    const email = (fd.get('email')||'').toString().trim().toLowerCase();
    const password = (fd.get('password')||'').toString();
    const remember = !!fd.get('remember');
    let user = state.users.find(u => u.email.toLowerCase() === email && u.password === password);
    if (!user) {
      // Create a user on first sign-in (demo only, not secure)
      user = { email, name: email.split('@')[0], role: 'user', password };
      state.users.push(user);
      persistUsers();
    }
    setSession({ email: user.email, role: user.role, name: user.name, remember });
    closeAuth();
  }

  function openAdd() {
    if (!isAdmin()) { alert('Only admin can add books.'); return; }
    els.modalTitle.textContent = 'Add Book';
    els.form.reset();
    document.getElementById('bookId').value = '';
    els.modal.showModal();
  }

  function openEdit(id) {
    if (!isAdmin()) { alert('Only admin can edit.'); return; }
    const b = state.books.find(x => x.id === id);
    if (!b) return;
    els.modalTitle.textContent = 'Edit Book';
    document.getElementById('bookId').value = b.id;
    document.getElementById('title').value = b.title || '';
    document.getElementById('author').value = b.author || '';
    document.getElementById('year').value = b.year || '';
    document.getElementById('tags').value = (b.tags || []).join(', ');
    document.getElementById('notes').value = b.notes || '';
    els.modal.showModal();
  }

  function onSubmit(e) {
    e.preventDefault();
    if (!isAdmin()) { alert('Only admin can save.'); return; }
    const data = new FormData(els.form);
    const id = (data.get('bookId') || '').toString();
    const book = {
      id: id || uid(),
      title: (data.get('title') || '').toString().trim(),
      author: (data.get('author') || '').toString().trim(),
      year: Number(data.get('year') || 0) || undefined,
      tags: ((data.get('tags') || '').toString().split(',').map(s => s.trim()).filter(Boolean)),
      notes: (data.get('notes') || '').toString().trim(),
    };
    if (!book.title || !book.author) { alert('Please provide Title and Author.'); return; }
    const idx = state.books.findIndex(b => b.id === book.id);
    if (idx >= 0) state.books[idx] = book; else state.books.push(book);
    persist();
    if (typeof els.modal.close === 'function') els.modal.close();
    render();
  }

  function initScrollSpy() {
    const sections = ['hero','all','contact']
      .map(id => document.getElementById(id))
      .filter(Boolean);
    const linkFor = (id) => els.navLinks.find(a => a.dataset.section === id);

    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const id = entry.target.id;
        const link = linkFor(id);
        if (!link) return;
        if (entry.isIntersecting) {
          els.navLinks.forEach(a => a.classList.remove('is-active'));
          link.classList.add('is-active');
        }
      });
    }, { rootMargin: '-35% 0px -60% 0px', threshold: [0.25, 0.5, 0.75] });

    sections.forEach(sec => obs.observe(sec));
  }

  function wire() {
    if (els.addBtn) els.addBtn.addEventListener('click', openAdd);
    if (els.heroAddBtn) els.heroAddBtn.addEventListener('click', openAdd);
    if (els.allAddBtn) els.allAddBtn.addEventListener('click', openAdd);
    if (els.emptyAddBtn) els.emptyAddBtn.addEventListener('click', openAdd);
    if (els.closeModalBtn) els.closeModalBtn.addEventListener('click', closeModal);
    if (els.cancelBtn) els.cancelBtn.addEventListener('click', closeModal);
    if (els.form) els.form.addEventListener('submit', onSubmit);

    if (els.search) els.search.addEventListener('input', (e) => {
      state.query = e.currentTarget.value || '';
      render();
    });

    // Backdrop click to close book modal
    if (els.modal) {
      els.modal.addEventListener('click', (ev) => {
        const rect = els.modal.querySelector('form').getBoundingClientRect();
        const inDialog = ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom;
        if (!inDialog) closeModal();
      });
    }

    // Smooth scroll for section nav
    els.navLinks.forEach(a => {
      a.addEventListener('click', (ev) => {
        const href = a.getAttribute('href');
        if (!href || !href.startsWith('#')) return;
        ev.preventDefault();
        const target = document.querySelector(href);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    initScrollSpy();

    // Auth wiring
    if (els.signInBtn) els.signInBtn.addEventListener('click', openAuth);
    if (els.signOutBtn) els.signOutBtn.addEventListener('click', () => setSession(null));
    if (els.closeAuthBtn) els.closeAuthBtn.addEventListener('click', closeAuth);
    if (els.authCancelBtn) els.authCancelBtn.addEventListener('click', closeAuth);
    if (els.authForm) els.authForm.addEventListener('submit', onAuthSubmit);
  }

  // Add interactive enlarge effect to book cards
  function addBookCardClickEffect() {
    function handleCardClick(e) {
      const card = e.currentTarget;
      card.classList.add('enlarged');
      setTimeout(() => card.classList.remove('enlarged'), 180);
    }
    function wireCards() {
      document.querySelectorAll('.book-card').forEach(card => {
        card.removeEventListener('click', handleCardClick);
        card.addEventListener('click', handleCardClick);
      });
    }
    window.addEventListener('load', () => setTimeout(wireCards, 200));
    // Also observe DOM changes for dynamically rendered cards
    const obs = new MutationObserver(() => wireCards());
    obs.observe(document.body, { subtree: true, childList: true });
  }
  addBookCardClickEffect();

  // Book Details Modal logic
  function openBookDetailsModal(book) {
    const modal = document.getElementById('bookDetailsModal');
    if (!modal) return;
    modal.querySelector('.details-cover').src = book.cover || '';
    modal.querySelector('.details-title').textContent = book.title || '';
    modal.querySelector('.details-author').textContent = book.author ? `by ${book.author}` : '';
    let extra = '';
    if (book.year) extra += `<div><b>Year:</b> ${book.year}</div>`;
    if (book.tags && book.tags.length) extra += `<div><b>Tags:</b> ${book.tags.join(', ')}</div>`;
    if (book.notes) extra += `<div>${book.notes}</div>`;
    modal.querySelector('.details-extra').innerHTML = extra || '';
    modal.showModal();
  }
  function closeBookDetailsModal() {
    const modal = document.getElementById('bookDetailsModal');
    if (modal) modal.close();
  }
  document.addEventListener('DOMContentLoaded', function() {
    const modal = document.getElementById('bookDetailsModal');
    if (modal) {
      modal.querySelector('.close-details-btn').addEventListener('click', closeBookDetailsModal);
      modal.addEventListener('click', function(ev) {
        const content = modal.querySelector('.book-details-content');
        if (!content.contains(ev.target)) closeBookDetailsModal();
      });
    }
  });

  // Patch for static grid rendering (BOOK_FILES)
  (function patchStaticBookCards(){
    function getBookDataFromCard(card) {
      const title = card.querySelector('.book-title')?.textContent?.trim() || '';
      // Try to find the book in localStorage or BOOK_FILES
      let books = [];
      try { books = JSON.parse(localStorage.getItem('bhakti_books_v1')) || []; } catch {}
      let book = books.find(b => b.title === title);
      if (!book) {
        // fallback for static
        book = {
          title,
          author: '',
          year: '',
          tags: [],
          notes: '',
          cover: card.querySelector('.book-cover')?.src || '',
        };
      }
      return book;
    }
    function wireStaticCards() {
      document.querySelectorAll('.grid .book-card').forEach(card => {
        card.addEventListener('click', function(e) {
          // Prevent click if clicking a button inside card
          if (e.target.closest('button')) return;
          const book = getBookDataFromCard(card);
          openBookDetailsModal(book);
        });
      });
    }
    window.addEventListener('load', () => setTimeout(wireStaticCards, 300));
    const obs = new MutationObserver(() => wireStaticCards());
    obs.observe(document.body, { subtree: true, childList: true });
  })();

  // Patch for dynamic book cards (template-based)
  (function patchDynamicBookCards(){
    function wireDynamicCards() {
      document.querySelectorAll('.book-card').forEach(card => {
        card.addEventListener('click', function(e) {
          if (e.target.closest('button')) return;
          // Try to get book data from hidden fields
          const title = card.querySelector('.book-title')?.textContent?.trim() || '';
          let books = [];
          try { books = JSON.parse(localStorage.getItem('bhakti_books_v1')) || []; } catch {}
          let book = books.find(b => b.title === title);
          if (!book) {
            book = {
              title,
              author: card.querySelector('.book-author')?.textContent || '',
              year: card.querySelector('.book-year')?.textContent || '',
              tags: [],
              notes: card.querySelector('.book-notes')?.textContent || '',
              cover: card.querySelector('.book-cover')?.src || '',
            };
          }
          openBookDetailsModal(book);
        });
      });
    }
    window.addEventListener('load', () => setTimeout(wireDynamicCards, 400));
    const obs = new MutationObserver(() => wireDynamicCards());
    obs.observe(document.body, { subtree: true, childList: true });
  })();

  // Fix search for static grid rendering
  (function patchStaticSearch(){
    const searchInput = document.getElementById('searchInput');
    if (!searchInput) return;
    searchInput.addEventListener('input', function(e) {
      const q = (e.target.value || '').toLowerCase();
      const grid = document.getElementById('sec-all');
      if (!grid) return;
      grid.querySelectorAll('.book-card').forEach(card => {
        const title = card.querySelector('.book-title')?.textContent?.toLowerCase() || '';
        const author = card.querySelector('.book-author')?.textContent?.toLowerCase() || '';
        const notes = card.querySelector('.book-notes')?.textContent?.toLowerCase() || '';
        if (title.includes(q) || author.includes(q) || notes.includes(q)) {
          card.style.display = '';
        } else {
          card.style.display = 'none';
        }
      });
    });
  })();

  // Init
  load();
  wire();
  updateAuthUI();
})();
