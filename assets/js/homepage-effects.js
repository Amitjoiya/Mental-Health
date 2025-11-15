// homepage-effects.js — small JS to trigger entrance animations and interactive touches
window.addEventListener('DOMContentLoaded', () => {
  // add page-ready class after small delay to let CSS transitions run
  setTimeout(() => document.body.classList.add('page-ready'), 80);

  // entrance animation for main content
  const main = document.getElementById('mainContent');
  if (main) main.classList.add('page-enter');

  // add gradient + glow to hero title
  const hero = document.querySelector('.hero-title');
  if (hero) hero.classList.add('gradient');

  // AI button pulsing and micro-interactions
  const ai = document.querySelector('.ai-btn');
  if (ai) {
    ai.classList.add('pulse');
    ai.addEventListener('mouseenter', () => ai.style.transform = 'translateY(-4px)');
    ai.addEventListener('mouseleave', () => ai.style.transform = 'translateY(0)');
  }

  // floating blobs: add to DOM
  const b1 = document.createElement('div'); b1.className = 'floating-bg-blob blob1';
  const b2 = document.createElement('div'); b2.className = 'floating-bg-blob blob2';
  const b3 = document.createElement('div'); b3.className = 'floating-bg-blob blob3';
  document.body.appendChild(b1); document.body.appendChild(b2); document.body.appendChild(b3);

  // Parallax movement for blobs
  const blobs = [b1, b2, b3];
  window.addEventListener('mousemove', (e) => {
    const x = (e.clientX / window.innerWidth) - 0.5;
    const y = (e.clientY / window.innerHeight) - 0.5;
    blobs.forEach((b, idx) => {
      const depth = (idx + 1) * 6; // different parallax depth
      b.style.transform = `translate3d(${x * depth}px, ${y * depth}px, 0)`;
    });
  });

  // scroll-triggered animations using IntersectionObserver
  const sections = document.querySelectorAll('.feature-section .feature-card');
  const obsOptions = { root: null, rootMargin: '0px 0px -12% 0px', threshold: 0.15 };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        // sync sidebar highlighting and timeline
        const id = entry.target.id;
        if (id) {
          document.querySelectorAll('.site-nav .nav-btn').forEach(nb => nb.classList.remove('active'));
          const targetBtn = document.querySelector(`.site-nav .nav-btn[data-target="#${id}"]`);
          if (targetBtn) targetBtn.classList.add('active');

          // timeline dot
          document.querySelectorAll('.tl-dot').forEach(d=>d.classList.remove('active'));
          const dot = document.querySelector(`.tl-dot[data-target="#${id}"]`);
          if (dot) dot.classList.add('active');
        }
      }
    });
  }, obsOptions);

  sections.forEach(s => observer.observe(s));

  // small accessibility: respect prefers-reduced-motion
  const prefersReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduce) {
    document.querySelectorAll('.floating-bg-blob').forEach(b=>b.style.animation='none');
    document.querySelectorAll('.feature-card').forEach(b=>b.style.transition='none');
  }

  // Tooltip handling for sidebar
  const tooltip = document.createElement('div'); tooltip.className = 'tooltip'; document.body.appendChild(tooltip);
  document.querySelectorAll('.site-nav .nav-btn[data-tooltip]').forEach(el => {
    el.addEventListener('mouseenter', (ev) => {
      const txt = el.getAttribute('data-tooltip');
      tooltip.innerText = txt;
      const rect = el.getBoundingClientRect();
      tooltip.style.left = `${rect.right + 12}px`;
      tooltip.style.top = `${rect.top + rect.height/2 - 18}px`;
      tooltip.classList.add('show');
    });
    el.addEventListener('mouseleave', () => {
      tooltip.classList.remove('show');
    });
  });

  // Custom cursor glow
  const cursor = document.createElement('div'); cursor.className = 'cursor-glow'; document.body.appendChild(cursor);
  window.addEventListener('mousemove', (e) => {
    cursor.style.left = e.clientX + 'px'; cursor.style.top = e.clientY + 'px';
  });
  // enlarge cursor on interactive hover
  document.querySelectorAll('a, button, .nav-btn, .feature-card').forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('big'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('big'));
  });

  // FAB (floating action button)
  const fabWrap = document.createElement('div'); fabWrap.className = 'fab-wrap';
  fabWrap.innerHTML = `
    <div class="fab" id="fabMain">+</div>
    <div class="fab-menu" id="fabMenu">
      <div class="fab-item" data-action="add-journal">Add journal</div>
      <div class="fab-item" data-action="quick-breathe">Quick breathe</div>
      <div class="fab-item" data-action="open-safe">Open SafeRoom</div>
      <div class="fab-item" data-action="chat-ai">Chat with AI</div>
    </div>
  `;
  document.body.appendChild(fabWrap);

  const fabMain = document.getElementById('fabMain');
  const fabMenu = document.getElementById('fabMenu');
  fabMain.addEventListener('click', () => {
    fabMenu.classList.toggle('open');
    fabMain.classList.toggle('pulse');
  });
  // FAB item actions (wire to existing pages / simple triggers)
  fabMenu.querySelectorAll('.fab-item').forEach(item => {
    item.addEventListener('click', () => {
      const act = item.getAttribute('data-action');
      if (act === 'add-journal') window.location.href = 'journal.html';
      if (act === 'quick-breathe') window.location.href = 'breathe.html';
      if (act === 'open-safe') window.location.href = 'crisis.html';
      if (act === 'chat-ai') window.location.href = 'chat-health.html';
    });
  });
});

// Time-based greeting logic (run on window load as requested)
function getGreeting() {
  const d = new Date();
  const h = d.getHours();
  // 5-12 => morning, 12-17 => afternoon, 17-21 => evening, else night
  if (h >= 5 && h < 12) return 'Good morning dear 🌞';
  if (h >= 12 && h < 17) return 'Good afternoon dear ☀️';
  if (h >= 17 && h < 21) return 'Good evening dear 🌆';
  return 'Good night dear 🌙';
}

window.addEventListener('load', () => {
  const el = document.getElementById('dynamicGreeting');
  if (el) el.innerText = getGreeting();
});
