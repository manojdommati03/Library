// scripts.js — client-side only prototype
(() => {
  // small utility
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  // Demo initial dataset (if empty)
  const SAMPLE = [
    {
      id: 'r1',
      title: 'Introduction to Algorithms — 3rd Edition',
      author: 'Cormen, Leiserson, Rivest, Stein',
      type: 'textbook',
      tags: ['algorithms','data-structures','cs'],
      desc: 'Comprehensive coverage of algorithms with proofs and exercises.',
      url: 'https://example.com/intro-to-algo.pdf',
      uploadedAt: Date.now()-86400000*200,
      feedback: []
    },
    {
      id: 'r2',
      title: 'Convolutional Neural Networks — Survey',
      author: 'A. Researcher',
      type: 'paper',
      tags: ['ml','deep-learning','cv'],
      desc: 'Survey of CNN architectures and practical tips for training.',
      url: '',
      uploadedAt: Date.now()-86400000*90,
      feedback: [{text:'Great summary!', at: Date.now()-86400000*50}]
    },
    {
      id: 'r3',
      title: 'GATE CS — Study Guide: Algorithms',
      author: 'FEDF Contributors',
      type: 'guide',
      tags: ['gate','exam','algorithms'],
      desc: 'Targeted study plan and index of must-know problems for GATE.',
      url: '',
      uploadedAt: Date.now()-86400000*10,
      feedback: []
    }
  ];

  // storage helpers
  const KEY = 'fedf_resources_v1';
  function loadResources() {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      localStorage.setItem(KEY, JSON.stringify(SAMPLE));
      return SAMPLE.slice();
    }
    try {
      return JSON.parse(raw);
    } catch {
      localStorage.setItem(KEY, JSON.stringify(SAMPLE));
      return SAMPLE.slice();
    }
  }
  function saveResources(arr) {
    localStorage.setItem(KEY, JSON.stringify(arr));
  }

  // rendering
  const resourcesGrid = $('#results-grid');
  const resultsMeta = $('#results-meta');
  const tagChips = $('#tag-chips');
  let resources = loadResources();

  function formatDate(ts) {
    const d = new Date(ts);
    return d.toLocaleDateString();
  }

  function uniqueTags(list) {
    const s = new Set();
    list.forEach(r => r.tags.forEach(t => s.add(t)));
    return Array.from(s).slice(0,12);
  }

  function renderChips() {
    const tags = uniqueTags(resources);
    tagChips.innerHTML = '';
    tags.forEach(t => {
      const btn = document.createElement('button');
      btn.className = 'chip';
      btn.innerText = t;
      btn.onclick = () => {
        $('#search-input').value = t;
        $('#search-btn').click();
      };
      tagChips.appendChild(btn);
    });
  }

  function renderGrid(list) {
    resourcesGrid.innerHTML = '';
    if (!list.length) {
      resourcesGrid.innerHTML = `<div class="muted">No results. Try another search or add resources from Admin.</div>`;
      resultsMeta.innerText = '0 results';
      return;
    }
    resultsMeta.innerText = `${list.length} result${list.length>1?'s':''}`;
    list.forEach(r => {
      const card = document.createElement('article');
      card.className = 'card';
      card.innerHTML = `
        <h4>${escapeHTML(r.title)}</h4>
        <div class="meta">${escapeHTML(r.author)} • ${r.type} • ${formatDate(r.uploadedAt)}</div>
        <p class="muted">${truncate(r.desc,110)}</p>
        <div class="tags">${r.tags.map(t=>`<span class="tag">${escapeHTML(t)}</span>`).join('')}</div>
        <div class="actions">
          <button class="btn" data-id="${r.id}">View</button>
          <button class="btn ghost" data-id="dl-${r.id}">Download</button>
        </div>
      `;
      resourcesGrid.appendChild(card);
    });
  }

  // helpers
  function truncate(s,n){ return s.length>n? s.slice(0,n-1)+'…': s; }
  function escapeHTML(s){ return (s||'').replace(/[&<>"']/g,c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]); }

  // search logic
  function searchResources(query='', type='all') {
    query = (query||'').trim().toLowerCase();
    const out = resources.filter(r => {
      if (type !== 'all' && r.type !== type) return false;
      if (!query) return true;
      const hay = `${r.title} ${r.author} ${r.tags.join(' ')} ${r.desc}`.toLowerCase();
      return hay.includes(query);
    });
    return out;
  }

  // modal logic
  const modal = $('#resource-modal');
  const modalTitle = $('#modal-title');
  const modalMeta = $('#modal-meta');
  const modalDesc = $('#modal-desc');
  const modalDownload = $('#modal-download');
  const feedbackList = $('#feedback-list');
  let activeResourceId = null;

  function openModal(id) {
    const r = resources.find(x => x.id === id);
    if (!r) return;
    activeResourceId = id;
    modalTitle.innerText = r.title;
    modalMeta.innerText = `${r.author} • ${r.type} • Uploaded ${formatDate(r.uploadedAt)}`;
    modalDesc.innerText = r.desc;
    modalDownload.href = r.url || '#';
    modalDownload.dataset.url = r.url || '';
    modalDownload.onclick = (ev) => {
      if (!r.url) {
        ev.preventDefault();
        simulateDownload(r);
      } // otherwise allow link to remote file
    };
    renderFeedback(r);
    modal.setAttribute('aria-hidden', 'false');
    modal.style.opacity = 1;
  }

  function closeModal() {
    activeResourceId = null;
    modal.setAttribute('aria-hidden','true');
    modal.style.opacity = 0;
  }

  function renderFeedback(r) {
    if (!r || !r.feedback) { feedbackList.innerHTML = '<div class="muted">No feedback yet.</div>'; return; }
    if (!r.feedback.length) { feedbackList.innerHTML = '<div class="muted">No feedback yet.</div>'; return; }
    const html = r.feedback.map(f => `<div><strong class="muted">${new Date(f.at).toLocaleString()}</strong><div>${escapeHTML(f.text)}</div><hr></div>`).join('');
    feedbackList.innerHTML = html;
  }

  // simulate download (no backend): open a simple blob if no url provided
  function simulateDownload(r) {
    const content = `Title: ${r.title}\nAuthor: ${r.author}\nType: ${r.type}\n\nDescription:\n${r.desc}`;
    const blob = new Blob([content], {type: 'text/plain'});
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = (r.title.replace(/\s+/g,'_') || 'resource') + '.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(href);
  }

  // feedback submit
  function sendFeedback(resourceId, text) {
    if (!text || !text.trim()) return;
    const r = resources.find(x => x.id === resourceId);
    r.feedback = r.feedback || [];
    r.feedback.unshift({text: text.trim(), at: Date.now()});
    saveResources(resources);
    renderFeedback(r);
  }

  // admin — upload
  function addResource(payload) {
    payload.id = 'r' + Math.random().toString(36).slice(2,9);
    payload.uploadedAt = Date.now();
    payload.feedback = [];
    resources.unshift(payload);
    saveResources(resources);
    renderGrid(searchResources($('#search-input').value, $('#filter-type').value));
    renderAdminList();
    renderChips();
  }

  function deleteResource(id) {
    resources = resources.filter(r => r.id !== id);
    saveResources(resources);
    renderGrid(searchResources($('#search-input').value, $('#filter-type').value));
    renderAdminList();
    renderChips();
  }

  function clearAll() {
    if (!confirm('Clear all stored resources? This is irreversible (client-only).')) return;
    resources = [];
    saveResources(resources);
    renderGrid([]);
    renderAdminList();
    renderChips();
  }

  // admin list
  function renderAdminList(){
    const node = $('#admin-resources');
    if(!node) return;
    node.innerHTML = '';
    resources.forEach(r=>{
      const div = document.createElement('div');
      div.className = 'admin-item';
      div.innerHTML = `<div>
        <div><strong>${escapeHTML(r.title)}</strong></div>
        <div class="meta">${escapeHTML(r.author)} • ${r.type} • ${formatDate(r.uploadedAt)}</div>
      </div>
      <div>
        <button class="btn" data-act="edit" data-id="${r.id}">Edit</button>
        <button class="btn ghost" data-act="del" data-id="${r.id}">Delete</button>
      </div>`;
      node.appendChild(div);
    });
  }

  // wire up events
  function attach() {
    // search
    $('#search-btn').onclick = () => {
      const q = $('#search-input').value;
      const t = $('#filter-type').value;
      const out = searchResources(q,t);
      renderGrid(out);
    };
    $('#search-input').addEventListener('keydown', (e)=>{ if (e.key==='Enter') $('#search-btn').click(); });

    // sample data quick load
    const sampleBtn = $('#open-sample');
    if (sampleBtn) sampleBtn.onclick = () => {
      resources = SAMPLE.slice();
      saveResources(resources);
      renderGrid(resources);
      renderAdminList();
      renderChips();
    };

    // delegate view / download
    document.body.addEventListener('click', (ev) => {
      const v = ev.target;
      if (v.matches('.card .btn')) {
        const id = v.dataset.id;
        if (!id) return;
        if (id.startsWith('dl-')) {
          const rid = id.slice(3);
          const r = resources.find(x=>x.id===rid);
          if (!r) return;
          if (r.url) {
            window.open(r.url, '_blank');
          } else simulateDownload(r);
        } else {
          openModal(id);
        }
      }
      // modal close
      if (v.matches('#modal-close') || v.closest('.modal') && v.classList.contains('modal')) {
        closeModal();
      }
      // admin edit/delete
      if (v.dataset.act === 'del') {
        deleteResource(v.dataset.id);
      }
      if (v.dataset.act === 'edit') {
        alert('Edit not implemented in demo. Use delete + upload to change resource.');
      }
      if (v.id === 'modal-feedback-toggle') {
        const f = $('#feedback-form');
        const visible = !f.classList.contains('hidden');
        if (visible) {
          f.classList.add('hidden');
          f.setAttribute('aria-hidden','true');
        } else {
          f.classList.remove('hidden');
          f.setAttribute('aria-hidden','false');
        }
      }
      if (v.id === 'feedback-cancel') {
        $('#feedback-form').classList.add('hidden');
      }
    });

    // modal close via X
    $('#modal-close').onclick = closeModal;

    // feedback send
    const feedbackSend = $('#feedback-send');
    if (feedbackSend) feedbackSend.onclick = () => {
      const text = $('#feedback-text').value;
      if (!activeResourceId) return;
      sendFeedback(activeResourceId, text);
      $('#feedback-text').value = '';
      $('#feedback-form').classList.add('hidden');
    };

    // admin form
    const uploadForm = $('#upload-form');
    if (uploadForm) {
      uploadForm.onsubmit = (ev) => {
        ev.preventDefault();
        const payload = {
          title: $('#res-title').value.trim(),
          author: $('#res-author').value.trim() || 'Unknown',
          type: $('#res-type').value,
          tags: ($('#res-tags').value || '').split(',').map(s=>s.trim()).filter(Boolean),
          desc: $('#res-desc').value.trim(),
          url: $('#res-url').value.trim()
        };
        addResource(payload);
        $('#admin-msg').innerText = 'Uploaded ✔';
        setTimeout(()=>$('#admin-msg').innerText='',1600);
        uploadForm.reset();
      };
    }
    const clearBtn = $('#clear-all');
    if (clearBtn) clearBtn.onclick = clearAll;
  }

  // initial render
  renderGrid(resources);
  renderAdminList();
  renderChips();
  attach();

  // small global helpers for other contexts
  window.FEDF = { loadResources, saveResources };

})();
