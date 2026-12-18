// Trải nghiệm & chuyển động cho SSA: chỉ phần giao diện, không chạm vào logic xếp lịch.
// Mọi hiệu ứng tự tắt khi người dùng bật "giảm chuyển động" trong hệ điều hành.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const smooth = reduce ? 'auto' : 'smooth';
  const hasIO = 'IntersectionObserver' in window;

  // 1. Hiện dần khi cuộn tới
  try {
    const items = [...document.querySelectorAll('[data-reveal]')];
    if (reduce || !hasIO) items.forEach(el => el.classList.add('in'));
    else {
      document.documentElement.classList.add('rv');
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      items.forEach(el => io.observe(el));
    }
  } catch (e) { document.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('in')); }

  // 2. Thanh tiến độ, thanh trên cùng, nút lên đầu trang
  try {
    const bar = $('#progress'), top = $('.topbar'), up = $('#to-top');
    let busy = false;
    const onScroll = () => {
      if (busy) return;
      busy = true;
      requestAnimationFrame(() => {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        if (bar) bar.style.setProperty('--p', h > 0 ? Math.min(1, window.scrollY / h) : 0);
        if (top) top.classList.toggle('is-scrolled', window.scrollY > 8);
        if (up) {
          const on = window.scrollY > 700;
          up.classList.toggle('show', on);
          up.tabIndex = on ? 0 : -1;
        }
        busy = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
    if (up) up.onclick = () => window.scrollTo({ top: 0, behavior: smooth });
  } catch (e) {}

  // 3. Đánh dấu mục điều hướng đang xem
  try {
    const links = [...document.querySelectorAll('.nav a[href^="#"]')];
    const pairs = [['planner', document.getElementById('planner')], ['planner', $('main')], ['how', document.getElementById('how')]].filter(p => p[1]);
    if (hasIO && links.length && pairs.length) {
      const ratio = new Map();
      const io = new IntersectionObserver(es => {
        es.forEach(e => ratio.set(e.target, e.isIntersecting ? e.intersectionRatio : 0));
        let best = null, r = 0;
        pairs.forEach(([id, el]) => { const v = ratio.get(el) || 0; if (v > r) { r = v; best = id; } });
        links.forEach(a => a.classList.toggle('active', !!best && a.getAttribute('href') === '#' + best));
      }, { threshold: [0, 0.1, 0.3, 0.6], rootMargin: '-18% 0px -30% 0px' });
      pairs.forEach(([, el]) => io.observe(el));
    }
  } catch (e) {}

  // 4. Số liệu đếm lên (lấy từ dữ liệu thật đang nạp)
  try {
    const box = $('#stats');
    if (box && typeof DATA !== 'undefined') {
      const rows = Object.values(DATA.sheets).flat();
      const vals = {
        groups: new Set(rows.map(r => r[1])).size,
        courses: new Set(rows.map(r => r[0])).size,
        codes: new Set(DATA.cls.flatMap(s => s.split(',').map(x => x.trim()).filter(Boolean))).size
      };
      const nums = [...box.querySelectorAll('[data-k]')];
      const fmt = n => n.toLocaleString('vi-VN');
      const run = () => nums.forEach(n => {
        const to = vals[n.dataset.k] || 0;
        if (reduce) { n.textContent = fmt(to); return; }
        const t0 = performance.now(), d = 1100;
        const f = t => {
          const p = Math.min(1, (t - t0) / d);
          n.textContent = fmt(Math.round(to * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(f);
        };
        requestAnimationFrame(f);
      });
      if (reduce || !hasIO) run();
      else new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { run(); o.disconnect(); } }, { threshold: 0.4 }).observe(box);
    } else if (box) box.hidden = true;
  } catch (e) {}

  // 5. Lời kêu gọi cuối trang: cuộn lên và đưa con trỏ vào ô mã lớp
  try {
    const cta = $('#cta-top');
    if (cta) cta.onclick = () => {
      window.scrollTo({ top: 0, behavior: smooth });
      setTimeout(() => { const c = $('#code'); if (c) c.focus({ preventScroll: true }); }, reduce ? 0 : 700);
    };
  } catch (e) {}

  // 6. Ánh sáng đi theo con trỏ trên thẻ "Cách hoạt động"
  try {
    if (!reduce) document.querySelectorAll('.how article').forEach(a => a.addEventListener('pointermove', e => {
      const r = a.getBoundingClientRect();
      a.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      a.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
  } catch (e) {}
})();
