const API = 'http://localhost:5003/api';
let token = localStorage.getItem('token');
let userId = localStorage.getItem('userId');
let userName = localStorage.getItem('userName');
let editingPostId = null;

window.onload = () => {
  updateNav();
  showPage('home');
};

function updateNav() {
  const loggedIn = !!token;
  document.getElementById('nav-login').style.display = loggedIn ? 'none' : 'block';
  document.getElementById('nav-logout').style.display = loggedIn ? 'block' : 'none';
  document.getElementById('nav-write').style.display = loggedIn ? 'block' : 'none';
  document.getElementById('nav-myposts').style.display = loggedIn ? 'block' : 'none';
}

function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
  document.getElementById('page-' + page).style.display = 'block';
  if (page === 'home') loadPosts();
  if (page === 'myposts') loadMyPosts();
  if (page === 'write' && !editingPostId) clearWriteForm();
}

function showTab(tab) {
  document.getElementById('login-form').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('register-form').style.display = tab === 'register' ? 'block' : 'none';
  document.querySelectorAll('.auth-tabs .tab-btn').forEach((b, i) => {
    b.classList.toggle('active', (tab === 'login' && i === 0) || (tab === 'register' && i === 1));
  });
}

async function register() {
  const name = document.getElementById('reg-name').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;
  try {
    const res = await fetch(`${API}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const data = await res.json();
    if (!res.ok) return document.getElementById('auth-error').textContent = data.message;
    saveAuth(data);
  } catch { document.getElementById('auth-error').textContent = 'Server error'; }
}

async function login() {
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) return document.getElementById('auth-error').textContent = data.message;
    saveAuth(data);
  } catch { document.getElementById('auth-error').textContent = 'Server error'; }
}

function saveAuth(data) {
  token = data.token;
  userId = data.id;
  userName = data.name;
  localStorage.setItem('token', token);
  localStorage.setItem('userId', userId);
  localStorage.setItem('userName', userName);
  updateNav();
  showPage('home');
}

function logout() {
  token = null; userId = null; userName = null;
  localStorage.clear();
  updateNav();
  showPage('home');
}

async function loadPosts() {
  const search = document.getElementById('search-input')?.value || '';
  const category = document.getElementById('cat-filter')?.value || '';
  let url = `${API}/posts?`;
  if (search) url += `search=${search}&`;
  if (category) url += `category=${category}`;
  try {
    const res = await fetch(url);
    const posts = await res.json();
    const grid = document.getElementById('posts-grid');
    if (!posts.length) { grid.innerHTML = '<p style="text-align:center;color:#888;padding:40px">No posts found</p>'; return; }
    grid.innerHTML = posts.map(p => `
      <div class="post-card" onclick="openPost('${p._id}')">
        <div class="post-card-header">
          <span class="category-tag">${p.category}</span>
          <div class="post-stats">❤️ ${p.likes} &nbsp; 👁 ${p.views}</div>
        </div>
        <h2>${p.title}</h2>
        <p>${p.excerpt || p.content.substring(0, 150)}...</p>
        <div class="post-meta">
          <span>By <strong>${p.authorName}</strong></span>
          <span>${new Date(p.createdAt).toLocaleDateString()}</span>
          ${p.tags?.length ? `<span>${p.tags.map(t => '#'+t).join(' ')}</span>` : ''}
        </div>
      </div>
    `).join('');
  } catch (err) { console.log(err); }
}

async function openPost(id) {
  try {
    const res = await fetch(`${API}/posts/${id}`);
    const post = await res.json();
    document.getElementById('post-content-detail').innerHTML = `
      <h1 class="post-full-title">${post.title}</h1>
      <div class="post-full-meta">
        <span class="category-tag">${post.category}</span>
        <span>By <strong>${post.authorName}</strong></span>
        <span>${new Date(post.createdAt).toLocaleDateString()}</span>
        <span>👁 ${post.views} views</span>
        <span>❤️ ${post.likes} likes</span>
      </div>
      <div class="post-full-content">${post.content}</div>
      <button class="like-btn" onclick="likePost('${post._id}')">❤️ Like this post</button>
    `;
    document.getElementById('comment-form-area').innerHTML = token ? `
      <textarea class="comment-input" id="comment-input" rows="3" placeholder="Write a comment..."></textarea>
      <button class="comment-submit" onclick="submitComment('${post._id}')">Post Comment</button>
    ` : '<p style="color:#888;font-size:14px">Login to comment</p>';
    loadComments(post._id);
    showPage('post');
  } catch (err) { console.log(err); }
}

async function likePost(id) {
  await fetch(`${API}/posts/${id}/like`, { method: 'POST', headers: { 'Authorization': token } });
  openPost(id);
}

async function loadComments(postId) {
  try {
    const res = await fetch(`${API}/comments/${postId}`);
    const comments = await res.json();
    document.getElementById('comments-list').innerHTML = comments.length ? comments.map(c => `
      <div class="comment-card">
        <div class="comment-author">${c.authorName}</div>
        <div class="comment-text">${c.content}</div>
        <div class="comment-date">${new Date(c.createdAt).toLocaleDateString()}</div>
        ${c.author === userId ? `<button class="comment-delete" onclick="deleteComment('${c._id}','${postId}')">Delete</button>` : ''}
      </div>
    `).join('') : '<p style="color:#aaa;font-size:14px">No comments yet. Be the first!</p>';
  } catch (err) { console.log(err); }
}

async function submitComment(postId) {
  const content = document.getElementById('comment-input').value.trim();
  if (!content) return;
  await fetch(`${API}/comments/${postId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': token },
    body: JSON.stringify({ content })
  });
  document.getElementById('comment-input').value = '';
  loadComments(postId);
}

async function deleteComment(commentId, postId) {
  await fetch(`${API}/comments/${commentId}`, { method: 'DELETE', headers: { 'Authorization': token } });
  loadComments(postId);
}

function clearWriteForm() {
  editingPostId = null;
  document.getElementById('write-title').textContent = 'Write New Post';
  document.getElementById('post-title').value = '';
  document.getElementById('post-content').value = '';
  document.getElementById('post-tags').value = '';
}

async function submitPost() {
  const title = document.getElementById('post-title').value.trim();
  const content = document.getElementById('post-content').value.trim();
  const category = document.getElementById('post-category').value;
  const tags = document.getElementById('post-tags').value.split(',').map(t => t.trim()).filter(Boolean);
  if (!title || !content) return alert('Title and content are required');
  const body = { title, content, category, tags };
  const url = editingPostId ? `${API}/posts/${editingPostId}` : `${API}/posts`;
  const method = editingPostId ? 'PUT' : 'POST';
  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', 'Authorization': token },
      body: JSON.stringify(body)
    });
    if (res.ok) {
      editingPostId = null;
      alert(method === 'POST' ? 'Post published!' : 'Post updated!');
      showPage('home');
    }
  } catch (err) { alert('Error saving post'); }
}

async function loadMyPosts() {
  try {
    const res = await fetch(`${API}/posts`);
    const all = await res.json();
    const mine = all.filter(p => p.author === userId);
    const list = document.getElementById('my-posts-list');
    if (!mine.length) { list.innerHTML = '<p style="color:#888">You have no posts yet. Write one!</p>'; return; }
    list.innerHTML = mine.map(p => `
      <div class="my-post-row">
        <div>
          <h4>${p.title}</h4>
          <p>${p.category} — ${new Date(p.createdAt).toLocaleDateString()} — ❤️ ${p.likes} likes</p>
        </div>
        <div class="my-post-actions">
          <button class="edit-btn" onclick="editPost('${p._id}','${p.title.replace(/'/g,'')}','${p.category}','${p.tags?.join(',')}')">Edit</button>
          <button class="del-btn" onclick="deletePost('${p._id}')">Delete</button>
        </div>
      </div>
    `).join('');
  } catch (err) { console.log(err); }
}

async function editPost(id, title, category, tags) {
  const res = await fetch(`${API}/posts/${id}`);
  const post = await res.json();
  editingPostId = id;
  document.getElementById('write-title').textContent = 'Edit Post';
  document.getElementById('post-title').value = post.title;
  document.getElementById('post-content').value = post.content;
  document.getElementById('post-category').value = post.category;
  document.getElementById('post-tags').value = post.tags?.join(', ') || '';
  showPage('write');
}

async function deletePost(id) {
  if (!confirm('Delete this post?')) return;
  await fetch(`${API}/posts/${id}`, { method: 'DELETE', headers: { 'Authorization': token } });
  loadMyPosts();
}
