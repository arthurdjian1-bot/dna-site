const body = document.body;
const nav = document.getElementById('nav');
const prog = document.getElementById('progress');
const bt = document.getElementById('back-top');
const burger = document.getElementById('burger');
const mm = document.getElementById('mobile-menu');
const form = document.getElementById('cform');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer:fine)').matches;

document.getElementById('year').textContent = new Date().getFullYear();

if (finePointer) {
  const cur = document.getElementById('cursor');
  const ring = document.getElementById('cursor-ring');
  let mx = 0;
  let my = 0;
  let rx = 0;
  let ry = 0;

  document.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
  });

  const tick = () => {
    cur.style.left = `${mx}px`;
    cur.style.top = `${my}px`;
    rx += (mx - rx) * .12;
    ry += (my - ry) * .12;
    ring.style.left = `${rx}px`;
    ring.style.top = `${ry}px`;
    requestAnimationFrame(tick);
  };

  tick();

  document.querySelectorAll('a,button').forEach((el) => {
    el.addEventListener('mouseenter', () => body.classList.add('cursor-big'));
    el.addEventListener('mouseleave', () => body.classList.remove('cursor-big'));
  });

  document.addEventListener('mouseleave', () => {
    cur.style.opacity = '0';
    ring.style.opacity = '0';
  });

  document.addEventListener('mouseenter', () => {
    cur.style.opacity = '1';
    ring.style.opacity = '1';
  });
} else {
  document.getElementById('cursor').style.display = 'none';
  document.getElementById('cursor-ring').style.display = 'none';
}

window.addEventListener('scroll', () => {
  const s = window.scrollY;
  const h = document.documentElement.scrollHeight - window.innerHeight;
  nav.classList.toggle('scrolled', s > 60);
  prog.style.width = h > 0 ? `${(s / h) * 100}%` : '0%';
  bt.classList.toggle('show', s > 600);
}, {passive:true});

const closeMenu = () => {
  mm.classList.remove('open');
  mm.hidden = true;
  burger.classList.remove('open');
  burger.setAttribute('aria-expanded', 'false');
  body.style.overflow = '';
};

burger.addEventListener('click', () => {
  mm.hidden = false;
  const open = mm.classList.toggle('open');
  burger.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  if (!open) mm.hidden = true;
  body.style.overflow = open ? 'hidden' : '';
});
document.querySelectorAll('.ml').forEach((a) => a.addEventListener('click', closeMenu));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && mm.classList.contains('open')) closeMenu();
});

const revealItems = document.querySelectorAll('[data-reveal]');
if (!prefersReducedMotion && 'IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold:.07, rootMargin:'0px 0px -40px 0px' });
  revealItems.forEach((el) => revealObserver.observe(el));
} else {
  revealItems.forEach((el) => el.classList.add('in'));
}

if (finePointer && !prefersReducedMotion) {
  document.querySelectorAll('.btn-gold, .btn-outline').forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.transform = `translate(${(e.clientX-(r.left+r.width/2))*.1}px, ${(e.clientY-(r.top+r.height/2))*.1}px)`;
    });
    btn.addEventListener('mouseleave', () => btn.style.transform = '');
  });
}

document.querySelectorAll('.service-panel-link').forEach((panel) => {
  const target = panel.dataset.target;
  if (!target) return;

  panel.addEventListener('click', (event) => {
    if (event.target.closest('a, button, input, select, textarea, label')) return;
    window.location.href = target;
  });

  panel.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    window.location.href = target;
  });
});

const sections = document.querySelectorAll('section[id]');
const navAs = document.querySelectorAll('.nav-links a:not(.nav-cta)');
if (sections.length && navAs.length && 'IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navAs.forEach((a) => {
        const active = a.getAttribute('href') === `#${entry.target.id}`;
        if (active) {
          a.setAttribute('aria-current', 'page');
        } else {
          a.removeAttribute('aria-current');
        }
      });
    });
  }, {threshold:.35});

  sections.forEach((section) => sectionObserver.observe(section));
}

const dynamicReviews = document.getElementById('dynamic-reviews');
if (dynamicReviews) {
  const reviews = [
    {
      quote: '"An unforgettable experience for our wedding."',
      author: 'Sarah & Marc'
    },
    {
      quote: '"True professionals. The cocktails were a masterpiece."',
      author: 'Corporate Gala'
    },
    {
      quote: '"Seamless service and premium quality."',
      author: 'Private Villa Event'
    },
    {
      quote: '"The best bartending team on the Riviera."',
      author: 'Event Planner'
    }
  ];

  const quoteNode = dynamicReviews.querySelector('.review-quote');
  const authorNode = dynamicReviews.querySelector('.review-author');
  let reviewIndex = 0;

  const renderReview = (index) => {
    quoteNode.textContent = reviews[index].quote;
    authorNode.textContent = reviews[index].author;
  };

  window.setInterval(() => {
    dynamicReviews.classList.add('is-fading');

    window.setTimeout(() => {
      reviewIndex = (reviewIndex + 1) % reviews.length;
      renderReview(reviewIndex);
      dynamicReviews.classList.remove('is-fading');
    }, 800);
  }, 4800);
}

if (form) {
  const errorBox = document.getElementById('form-errors');
  const emailField = document.getElementById('fe');
  const emailError = document.getElementById('email-error');
  const requiredFields = Array.from(form.querySelectorAll('[required]'));

  const updateErrors = () => {
    const invalidFields = requiredFields.filter((field) => !field.checkValidity());
    const emailInvalid = emailField && emailField.value.trim() !== '' && !emailField.checkValidity();

    if (emailError) {
      emailError.classList.toggle('is-visible', emailInvalid);
    }

    if (!invalidFields.length) {
      errorBox.hidden = true;
      errorBox.textContent = '';
      return true;
    }

    const labels = invalidFields.map((field) => {
      const label = form.querySelector(`label[for="${field.id}"]`);
      return label ? label.textContent.replace('*', '').trim() : field.name;
    });

    errorBox.hidden = false;
    errorBox.textContent = `Please review the following fields: ${labels.join(', ')}.`;
    return false;
  };

  requiredFields.forEach((field) => {
    field.addEventListener('input', updateErrors);
    field.addEventListener('blur', updateErrors);
  });

  form.addEventListener('submit', function(event){
    if (!updateErrors()) {
      event.preventDefault();
      return;
    }

    const t = this.querySelector('[type=submit] .btn-text');
    if (!t) return;
    t.textContent = 'Opening your email app...';
    setTimeout(() => t.textContent = 'Send request', 3000);
  });
}
