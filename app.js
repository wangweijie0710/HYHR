const state = {
  currentUser: null,
  users: [],
  works: [],
};

const dom = {
  loginForm: document.getElementById('loginForm'),
  registerForm: document.getElementById('registerForm'),
  loginUsername: document.getElementById('loginUsername'),
  loginPassword: document.getElementById('loginPassword'),
  regPhone: document.getElementById('regPhone'),
  regUsername: document.getElementById('regUsername'),
  regPassword: document.getElementById('regPassword'),
  authCard: document.getElementById('authCard'),
  dashboard: document.getElementById('dashboard'),
  library: document.getElementById('library'),
  previewCard: document.getElementById('previewCard'),
  previewTitle: document.getElementById('previewTitle'),
  previewMeta: document.getElementById('previewMeta'),
  previewContent: document.getElementById('previewContent'),
  closePreview: document.getElementById('closePreview'),
  userList: document.getElementById('userList'),
  uploadForm: document.getElementById('uploadForm'),
  htmlFile: document.getElementById('htmlFile'),
  jsFile: document.getElementById('jsFile'),
  workTitle: document.getElementById('workTitle'),
  workAuthor: document.getElementById('workAuthor'),
  workTags: document.getElementById('workTags'),
  worksGrid: document.getElementById('worksGrid'),
  roleTag: document.getElementById('roleTag'),
  userName: document.getElementById('userName'),
  userChip: document.getElementById('userChip'),
  logoutBtn: document.getElementById('logoutBtn'),
  searchInput: document.getElementById('searchInput'),
  sortSelect: document.getElementById('sortSelect'),
};

const STORAGE_KEYS = {
  USERS: 'hyhr_users',
  WORKS: 'hyhr_works',
  SESSION: 'hyhr_session',
};

function seedDefaults() {
  const storedUsers = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
  if (!storedUsers.find((u) => u.username === 'hyhr')) {
    storedUsers.push({ username: 'hyhr', password: '666888', role: 'admin', phone: '+86' });
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(storedUsers));
  }
  const storedWorks = JSON.parse(localStorage.getItem(STORAGE_KEYS.WORKS) || '[]');
  state.users = storedUsers;
  state.works = storedWorks;
}

function persistUsers() {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(state.users));
}

function persistWorks() {
  localStorage.setItem(STORAGE_KEYS.WORKS, JSON.stringify(state.works));
}

function setSession(username) {
  if (username) {
    localStorage.setItem(STORAGE_KEYS.SESSION, username);
  } else {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  }
}

function loadSession() {
  const username = localStorage.getItem(STORAGE_KEYS.SESSION);
  if (!username) return;
  const user = state.users.find((u) => u.username === username);
  if (user) state.currentUser = user;
}

function renderAuthState() {
  const isLogged = Boolean(state.currentUser);
  dom.authCard.hidden = isLogged;
  dom.dashboard.hidden = !isLogged;
  dom.library.hidden = !isLogged;
  dom.userName.textContent = isLogged ? state.currentUser.username : '未登录';
  dom.roleTag.textContent = isLogged ? (state.currentUser.role === 'admin' ? '管理员' : '成员') : '访客';
  dom.uploadForm.style.display = state.currentUser?.role === 'admin' ? 'flex' : 'none';
}

function renderUsers() {
  dom.userList.innerHTML = '';
  state.users.forEach((user) => {
    const li = document.createElement('li');
    li.textContent = `${user.username} · ${user.role === 'admin' ? '管理员' : '成员'}${user.phone ? ` · ${user.phone}` : ''}`;
    dom.userList.appendChild(li);
  });
}

function renderWorks() {
  dom.worksGrid.innerHTML = '';
  const query = dom.searchInput.value.trim().toLowerCase();
  const sortBy = dom.sortSelect.value;
  const sorted = [...state.works].sort((a, b) => {
    if (sortBy === 'title') return a.title.localeCompare(b.title, 'zh');
    if (sortBy === 'author') return a.author.localeCompare(b.author, 'zh');
    return b.updated - a.updated;
  });
  const filtered = sorted.filter((w) => {
    const target = `${w.title} ${w.author} ${w.tags.join(' ')}`.toLowerCase();
    return target.includes(query);
  });

  const template = document.getElementById('workCardTemplate');
  filtered.forEach((work) => {
    const node = template.content.cloneNode(true);
    node.querySelector('[data-field="author"]').textContent = work.author || '未提供作者';
    node.querySelector('[data-field="title"]').textContent = work.title || '未命名巨著';
    const tagsHolder = node.querySelector('[data-field="tags"]');
    tagsHolder.innerHTML = '';
    if (work.tags.length) {
      work.tags.forEach((t) => {
        const span = document.createElement('span');
        span.textContent = t;
        tagsHolder.appendChild(span);
      });
    } else {
      tagsHolder.textContent = '未分类';
    }
    node.querySelector('[data-field="updated"]').textContent = new Date(work.updated).toLocaleString();

    const card = node.querySelector('.work-card');
    card.dataset.id = work.id;
    card.querySelector('[data-action="preview"]').addEventListener('click', () => showPreview(work.id));
    card.querySelector('[data-action="download"]').addEventListener('click', () => downloadWork(work.id));
    dom.worksGrid.appendChild(card);
  });
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('visible'));
  setTimeout(() => toast.classList.remove('visible'), 2500);
  setTimeout(() => toast.remove(), 3000);
}

function validatePhone(phone) {
  return /^(\+?86)?1[3-9]\d{9}$/.test(phone);
}

function register(event) {
  event.preventDefault();
  const phone = dom.regPhone.value.trim();
  const username = dom.regUsername.value.trim();
  const password = dom.regPassword.value.trim();

  if (!validatePhone(phone)) {
    showToast('手机号仅支持 +86 大陆号码');
    return;
  }
  if (state.users.find((u) => u.username === username)) {
    showToast('用户名已存在');
    return;
  }
  state.users.push({ username, password, phone: phone.startsWith('+86') ? phone : `+86${phone}`, role: 'member' });
  persistUsers();
  renderUsers();
  showToast('注册成功，可以登录了');
  dom.registerForm.reset();
}

function login(event) {
  event.preventDefault();
  const username = dom.loginUsername.value.trim();
  const password = dom.loginPassword.value.trim();
  const user = state.users.find((u) => u.username === username && u.password === password);
  if (!user) {
    showToast('账号或密码错误');
    return;
  }
  state.currentUser = user;
  setSession(user.username);
  renderAuthState();
  showToast(`欢迎回来，${user.username}`);
  renderUsers();
  renderWorks();
}

function logout() {
  state.currentUser = null;
  setSession(null);
  renderAuthState();
}

async function uploadWork(event) {
  event.preventDefault();
  if (state.currentUser?.role !== 'admin') {
    showToast('只有管理员可以上传');
    return;
  }
  const htmlFile = dom.htmlFile.files[0];
  const jsFile = dom.jsFile.files[0];
  if (!htmlFile) {
    showToast('请先选择 HTML 文件');
    return;
  }
  const [htmlContent, jsContent] = await Promise.all([
    htmlFile.text(),
    jsFile ? jsFile.text() : Promise.resolve(''),
  ]);

  const work = {
    id: crypto.randomUUID(),
    title: dom.workTitle.value.trim() || htmlFile.name,
    author: dom.workAuthor.value.trim() || '未提供作者',
    tags: dom.workTags.value.split(',').map((t) => t.trim()).filter(Boolean),
    html: htmlContent,
    js: jsContent,
    htmlName: htmlFile.name,
    jsName: jsFile?.name,
    updated: Date.now(),
  };
  state.works.push(work);
  persistWorks();
  renderWorks();
  dom.uploadForm.reset();
  showToast('已上传并入库，不会影响旧内容');
}

function showPreview(id) {
  const work = state.works.find((w) => w.id === id);
  if (!work) return;
  dom.previewTitle.textContent = work.title;
  dom.previewMeta.textContent = `${work.author} · ${work.tags.join(' / ') || '未分类'} · ${new Date(work.updated).toLocaleString()}`;
  const parser = new DOMParser();
  const doc = parser.parseFromString(work.html, 'text/html');
  dom.previewContent.innerHTML = '';
  dom.previewContent.append(...doc.body.childNodes);
  if (work.js) {
    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.textContent = work.js;
    dom.previewContent.appendChild(script);
  }
  dom.previewCard.hidden = false;
  dom.previewCard.scrollIntoView({ behavior: 'smooth' });
}

function closePreview() {
  dom.previewCard.hidden = true;
  dom.previewContent.innerHTML = '';
}

function downloadWork(id) {
  const work = state.works.find((w) => w.id === id);
  if (!work) return;
  const zipParts = [];
  const htmlBlob = new Blob([work.html], { type: 'text/html' });
  const jsBlob = new Blob([work.js || '' ], { type: 'application/javascript' });
  const pack = [
    { blob: htmlBlob, name: work.htmlName || `${work.title}.html` },
    ...(work.js ? [{ blob: jsBlob, name: work.jsName || `${work.title}.js` }] : []),
  ];
  pack.forEach((file) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file.blob);
    link.download = file.name;
    link.click();
    URL.revokeObjectURL(link.href);
  });
}

function init() {
  seedDefaults();
  loadSession();
  renderAuthState();
  renderUsers();
  renderWorks();
}

function bindEvents() {
  dom.registerForm.addEventListener('submit', register);
  dom.loginForm.addEventListener('submit', login);
  dom.logoutBtn.addEventListener('click', logout);
  dom.uploadForm.addEventListener('submit', uploadWork);
  dom.closePreview.addEventListener('click', closePreview);
  dom.searchInput.addEventListener('input', renderWorks);
  dom.sortSelect.addEventListener('change', renderWorks);
}

bindEvents();
init();
