/**
 * BigQuery Release Notes Viewer — Frontend Logic
 */

const API_URL = '/api/releases';
const releasesContainer = document.getElementById('releases');
const refreshBtn = document.getElementById('btn-refresh');
const statusCount = document.getElementById('status-count');
const statusUpdated = document.getElementById('status-updated');
const toast = document.getElementById('toast');

let selectedCard = null;

/* ── Helpers ─────────────────────────────────────────────── */

/** Strip HTML tags and collapse whitespace for plain-text tweet content. */
function stripHtml(html) {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
}

/** Truncate text to a max length, appending an ellipsis if needed. */
function truncate(text, max = 180) {
  return text.length > max ? text.slice(0, max).trimEnd() + '…' : text;
}

/** Show a brief toast notification. */
function showToast(message, durationMs = 3000) {
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), durationMs);
}

/* ── Tweet ────────────────────────────────────────────────── */

function composeTweetUrl(entry) {
  const plainContent = stripHtml(entry.content);
  const snippet = truncate(plainContent, 160);
  const text = `📢 ${entry.title}\n\n${snippet}\n\n#BigQuery #GoogleCloud`;
  const url = entry.link;
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
}

/* ── X (Twitter) SVG Icon ────────────────────────────────── */

const twitterIcon = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`;

/* ── Render ───────────────────────────────────────────────── */

function renderLoading() {
  releasesContainer.innerHTML = `
    <div class="loading-state">
      <div class="loading-spinner"></div>
      <p>Fetching release notes…</p>
    </div>`;
  statusCount.innerHTML = '';
  statusUpdated.textContent = '';
}

function renderError(message) {
  releasesContainer.innerHTML = `
    <div class="error-state">
      <div class="error-icon">⚠️</div>
      <h2>Something went wrong</h2>
      <p>${message}</p>
    </div>`;
  statusCount.innerHTML = '';
}

function renderEntries(entries) {
  if (!entries.length) {
    releasesContainer.innerHTML = `
      <div class="error-state">
        <div class="error-icon">📭</div>
        <h2>No entries found</h2>
        <p>The feed returned no release notes.</p>
      </div>`;
    return;
  }

  statusCount.innerHTML = `Showing <strong>${entries.length}</strong> release notes`;
  statusUpdated.textContent = `Last refreshed ${new Date().toLocaleTimeString()}`;

  releasesContainer.innerHTML = `<div class="releases-grid">${entries.map(renderCard).join('')}</div>`;

  // Attach tweet-button event listeners
  releasesContainer.querySelectorAll('.btn-tweet').forEach((btn, i) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      window.open(composeTweetUrl(entries[i]), '_blank', 'width=600,height=420');
    });
  });

  // Card selection
  releasesContainer.querySelectorAll('.release-card').forEach((card) => {
    card.addEventListener('click', () => {
      if (selectedCard) selectedCard.classList.remove('selected');
      if (selectedCard === card) {
        selectedCard = null;
      } else {
        card.classList.add('selected');
        selectedCard = card;
      }
    });
  });
}

function renderCard(entry) {
  return `
    <article class="release-card">
      <div class="card-header">
        <h2 class="card-title">
          <a href="${entry.link}" target="_blank" rel="noopener">${entry.title}</a>
        </h2>
        <span class="card-date">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          ${entry.display_date}
        </span>
      </div>
      <div class="card-content">${entry.content}</div>
      <div class="card-actions">
        <button class="btn-tweet" title="Post on X (Twitter)">
          ${twitterIcon}
          Post on X
        </button>
        <a class="btn-read-more" href="${entry.link}" target="_blank" rel="noopener">
          Read more →
        </a>
      </div>
    </article>`;
}

/* ── Fetch ────────────────────────────────────────────────── */

async function fetchReleases() {
  refreshBtn.disabled = true;
  refreshBtn.classList.add('loading');
  renderLoading();

  try {
    const res = await fetch(API_URL);
    const data = await res.json();

    if (data.status === 'ok') {
      renderEntries(data.entries);
      showToast('✅ Release notes refreshed');
    } else {
      renderError(data.message || 'Unknown error');
    }
  } catch (err) {
    renderError('Could not connect to the server. Is Flask running?');
  } finally {
    refreshBtn.disabled = false;
    refreshBtn.classList.remove('loading');
  }
}

/* ── Init ─────────────────────────────────────────────────── */
refreshBtn.addEventListener('click', fetchReleases);

// Load on page open
fetchReleases();
