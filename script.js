/* =========================================================
   মাছের রাজা ইলিশ — script.js
   ফিচার: মোবাইল মেনু, অ্যাক্টিভ নেভ লিংক, প্রোডাক্ট → অর্ডার ফর্ম অটো-সিলেক্ট,
   মূল্য হিসাব, পেমেন্ট ট্যাব, কার্ড প্রিভিউ, ফর্ম ভ্যালিডেশন,
   রেসিপি মডাল, গ্যালারি লাইটবক্স, FAQ অ্যাকর্ডিয়ন, ছবির ফলব্যাক।
   ========================================================= */
document.addEventListener('DOMContentLoaded', () => {

  /* ---------- সহায়ক ফাংশন ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  // ইংরেজি সংখ্যাকে বাংলা সংখ্যায় রূপান্তর
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  const toBn = (val) => String(val).replace(/\d/g, d => bnDigits[d]);
  // টাকার ফরম্যাট: ৳১২,৩৪৫
  const taka = (n) => '৳' + toBn(Math.round(n).toLocaleString('en-IN'));

  /* ---------- ১. ছবি লোড না হলে লোকাল ফলব্যাক ---------- */
  $$('img[data-fallback]').forEach(img => {
    const useFallback = () => {
      if (img.dataset.fallbackUsed) return;
      img.dataset.fallbackUsed = '1';
      img.src = img.dataset.fallback;
    };
    img.addEventListener('error', useFallback);
    // ইতিমধ্যে ব্যর্থ হয়ে থাকলে
    if (img.complete && img.naturalWidth === 0) useFallback();
  });

  /* ---------- ২. হেডার শ্যাডো ও "উপরে যান" বাটন ---------- */
  const header = $('#header');
  const backTop = $('#backTop');
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('scrolled', y > 10);
    backTop.classList.toggle('show', y > 600);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- ৩. মোবাইল মেনু ---------- */
  const menuToggle = $('#menuToggle');
  const nav = $('#nav');
  const closeMenu = () => {
    nav.classList.remove('open');
    menuToggle.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  };
  menuToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    menuToggle.classList.toggle('open', isOpen);
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });
  // মেনুর কোনো লিংকে ক্লিক করলে মেনু বন্ধ
  $$('a', nav).forEach(a => a.addEventListener('click', closeMenu));
  // মেনুর বাইরে ক্লিক করলে বন্ধ
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('open') && !nav.contains(e.target) && !menuToggle.contains(e.target)) closeMenu();
  });

  /* ---------- ৪. স্ক্রল অনুযায়ী অ্যাক্টিভ নেভ লিংক ---------- */
  const navLinks = $$('.nav-links a');
  const sections = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => navObserver.observe(s));
  }

  /* ---------- ৫. স্ক্রল রিভিল অ্যানিমেশন ---------- */
  const revealEls = $$('.section-head, .feature-card, .product-card, .recipe-card, .g-item, .review-card, .acc-item, .about-image, .order-form');
  revealEls.forEach(el => el.classList.add('reveal'));
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(el => revealObserver.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('visible'));
  }

  /* ---------- ৬. মূল্য তালিকা ও অর্ডার সারাংশ ----------
     দাম পরিবর্তন করতে শুধু এখানে এবং index.html-এর কার্ড/অপশনে বদলান */
  const PRICES = {
    medium: { label: 'মাঝারি (৮০০ গ্রাম – ১ কেজি)', rate: 1850 },
    large:  { label: 'বড় (১.২ – ১.৫ কেজি)',        rate: 2450 },
    royal:  { label: 'রাজকীয় (১.৫ কেজি +)',         rate: 3200 }
  };
  const DELIVERY_CHARGE = 120;      // ঢাকার ভেতরে
  const FREE_DELIVERY_KG = 5;       // এর বেশি হলে ফ্রি

  const form = $('#orderForm');
  const sizeSel = $('#size');
  const qtyInput = $('#qty');

  function getTotal() {
    const item = PRICES[sizeSel.value];
    const qty = Math.max(1, parseInt(qtyInput.value, 10) || 1);
    if (!item) return { item: null, qty, subtotal: 0, delivery: 0, total: 0 };
    const subtotal = item.rate * qty;
    const delivery = qty > FREE_DELIVERY_KG ? 0 : DELIVERY_CHARGE;
    return { item, qty, subtotal, delivery, total: subtotal + delivery };
  }

  function updateSummary() {
    const { item, qty, delivery, total } = getTotal();
    $('#sumSize').textContent = item ? item.label : '—';
    $('#sumRate').textContent = item ? taka(item.rate) : '—';
    $('#sumQty').textContent = toBn(qty) + ' কেজি';
    $('#sumDelivery').textContent = item ? (delivery === 0 ? 'ফ্রি' : taka(delivery)) : '—';
    $('#sumTotal').textContent = taka(total);
    // পেমেন্ট নির্দেশনায় টাকার পরিমাণ আপডেট
    $$('.pay-amount').forEach(el => (el.textContent = taka(total)));
  }

  sizeSel.addEventListener('change', updateSummary);
  qtyInput.addEventListener('input', updateSummary);

  // পরিমাণ +/− বাটন
  $$('.qty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const step = parseInt(btn.dataset.step, 10);
      const next = Math.min(100, Math.max(1, (parseInt(qtyInput.value, 10) || 1) + step));
      qtyInput.value = next;
      updateSummary();
    });
  });

  /* ---------- ৭. প্রোডাক্ট কার্ডের "অর্ডার করুন" → ফর্মে অটো-সিলেক্ট ---------- */
  $$('.order-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const size = btn.dataset.size;
      sizeSel.value = size;
      clearError(sizeSel);
      updateSummary();
      $('#order').scrollIntoView({ behavior: 'smooth' });

      // সিলেক্ট বক্স হাইলাইট
      const group = sizeSel.closest('.form-group');
      group.classList.remove('highlight');
      void group.offsetWidth; // অ্যানিমেশন রিস্টার্ট
      group.classList.add('highlight');

      showToast(`✔ ${PRICES[size].label} নির্বাচন করা হয়েছে`);
      // স্ক্রল শেষে নাম ফিল্ডে ফোকাস
      setTimeout(() => $('#name').focus({ preventScroll: true }), 700);
    });
  });

  /* ---------- ৮. পেমেন্ট ট্যাব ---------- */
  let paymentMethod = 'bkash';
  const payTabs = $$('.pay-tab');
  const payPanels = $$('.pay-panel');
  payTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      paymentMethod = tab.dataset.pay;
      payTabs.forEach(t => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      payPanels.forEach(p => p.classList.toggle('active', p.dataset.panel === paymentMethod));
    });
  });

  /* ---------- ৯. কার্ড প্রিভিউ (UI সিমুলেশন) ---------- */
  const cardNumber = $('#cardNumber');
  const cardName = $('#cardName');
  const cardExp = $('#cardExp');
  const cardCvv = $('#cardCvv');

  cardNumber.addEventListener('input', () => {
    const digits = cardNumber.value.replace(/\D/g, '').slice(0, 16);
    cardNumber.value = digits.replace(/(.{4})/g, '$1 ').trim();
    const masked = (digits + '•'.repeat(16 - digits.length)).replace(/(.{4})/g, '$1 ').trim();
    $('#cardPreviewNumber').textContent = masked;
  });
  cardName.addEventListener('input', () => {
    $('#cardPreviewName').textContent = cardName.value.trim() || 'কার্ডধারীর নাম';
  });
  cardExp.addEventListener('input', () => {
    let v = cardExp.value.replace(/\D/g, '').slice(0, 4);
    if (v.length >= 3) v = v.slice(0, 2) + '/' + v.slice(2);
    cardExp.value = v;
    $('#cardPreviewExp').textContent = v || 'MM/YY';
  });
  cardCvv.addEventListener('input', () => {
    cardCvv.value = cardCvv.value.replace(/\D/g, '').slice(0, 4);
  });

  /* ---------- ১০. ফর্ম ভ্যালিডেশন ও সাবমিট ---------- */
  const BD_PHONE = /^(?:\+?88)?01[3-9]\d{8}$/;

  function setError(input, msg) {
    const group = input.closest('.form-group');
    group.classList.add('invalid');
    const err = $('.error-msg', group);
    if (err) err.textContent = msg;
  }
  function clearError(input) {
    const group = input.closest('.form-group');
    group.classList.remove('invalid');
    const err = $('.error-msg', group);
    if (err) err.textContent = '';
  }
  $$('input, select, textarea', form).forEach(el => {
    el.addEventListener('input', () => clearError(el));
    el.addEventListener('change', () => clearError(el));
  });

  function validate() {
    let ok = true;
    let firstBad = null;
    const fail = (el, msg) => { setError(el, msg); ok = false; firstBad = firstBad || el; };

    const name = $('#name'), phone = $('#phone'), address = $('#address');
    if (name.value.trim().length < 3) fail(name, 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন');
    if (!BD_PHONE.test(phone.value.replace(/[\s-]/g, ''))) fail(phone, 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (01XXXXXXXXX)');
    if (address.value.trim().length < 8) fail(address, 'বিস্তারিত ডেলিভারি ঠিকানা লিখুন');
    if (!sizeSel.value) fail(sizeSel, 'ইলিশের সাইজ নির্বাচন করুন');
    const q = parseInt(qtyInput.value, 10);
    if (!q || q < 1) fail(qtyInput, 'কমপক্ষে ১ কেজি অর্ডার করুন');

    // পেমেন্ট পদ্ধতি অনুযায়ী অতিরিক্ত যাচাই
    if (paymentMethod === 'bkash' || paymentMethod === 'nagad') {
      const num = $(`#${paymentMethod}Number`), trx = $(`#${paymentMethod}Trx`);
      if (!BD_PHONE.test(num.value.replace(/[\s-]/g, ''))) fail(num, 'সঠিক ওয়ালেট নম্বর দিন');
      if (trx.value.trim().length < 6) fail(trx, 'ট্রানজেকশন আইডি দিন');
    }
    if (paymentMethod === 'card') {
      if (cardNumber.value.replace(/\s/g, '').length < 15) fail(cardNumber, 'সঠিক কার্ড নম্বর দিন');
      if (cardName.value.trim().length < 3) fail(cardName, 'কার্ডধারীর নাম দিন');
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExp.value)) fail(cardExp, 'মেয়াদ MM/YY আকারে দিন');
      if (cardCvv.value.length < 3) fail(cardCvv, 'CVV দিন');
    }

    if (firstBad) firstBad.focus();
    return ok;
  }

  // পেমেন্ট প্যানেলের ইনপুটগুলোর জন্যও error-msg এলিমেন্ট যোগ করা
  $$('.pay-panel .form-group').forEach(g => {
    if (!$('.error-msg', g)) {
      const s = document.createElement('small');
      s.className = 'error-msg';
      g.appendChild(s);
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate()) {
      showToast('⚠ অনুগ্রহ করে লাল চিহ্নিত ঘরগুলো ঠিক করুন');
      return;
    }

    const { item, qty, total } = getTotal();
    const methodLabel = { bkash: 'বিকাশ', nagad: 'নগদ', card: 'কার্ড', cod: 'ক্যাশ অন ডেলিভারি' }[paymentMethod];
    const orderId = 'MRI-' + Date.now().toString().slice(-6);

    /* ডেমো: এখানে আসল ব্যাকএন্ড/API-তে অর্ডার পাঠান, যেমন:
       fetch('/api/orders', { method: 'POST', body: new FormData(form) })
       কার্ড পেমেন্টের জন্য SSLCommerz/aamarPay-এর মতো গেটওয়ে ব্যবহার করুন —
       কার্ডের তথ্য কখনো নিজের সার্ভারে সংরক্ষণ করবেন না। */
    const submitBtn = $('button[type="submit"]', form);
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> প্রক্রিয়াকরণ হচ্ছে...';

    setTimeout(() => {
      showToast(`🎉 ধন্যবাদ! অর্ডার #${orderId} গৃহীত হয়েছে — ${toBn(qty)} কেজি ${item.label}, মোট ${taka(total)} (${methodLabel})। শীঘ্রই কল করা হবে।`, 'success', 6000);
      form.reset();
      qtyInput.value = 1;
      $('#cardPreviewNumber').textContent = '•••• •••• •••• ••••';
      $('#cardPreviewName').textContent = 'কার্ডধারীর নাম';
      $('#cardPreviewExp').textContent = 'MM/YY';
      updateSummary();
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fa-solid fa-bag-shopping"></i> অর্ডার নিশ্চিত করুন';
    }, 1200);
  });

  /* ---------- ১১. রেসিপি মডাল ---------- */
  const RECIPES = {
    shorshe: {
      title: 'সর্ষে ইলিশ',
      img: 'images/hero-ilish.jpg',
      ingredients: ['ইলিশ মাছ – ৬ টুকরা', 'সাদা ও কালো সরিষা বাটা – ৩ টেবিল চামচ', 'কাঁচা মরিচ – ৬-৭টি (চেরা)', 'হলুদ গুঁড়া – ১/২ চা চামচ', 'সরিষার তেল – ৪ টেবিল চামচ', 'লবণ – স্বাদমতো'],
      steps: ['মাছের টুকরায় লবণ ও হলুদ মাখিয়ে ১০ মিনিট রাখুন।', 'সরিষা বাটার সাথে সামান্য লবণ, ২টি কাঁচা মরিচ ও আধা কাপ পানি মিশিয়ে পেস্ট তৈরি করুন।', 'কড়াইয়ে সরিষার তেল গরম করে কালিজিরা ও কাঁচা মরিচ ফোড়ন দিন।', 'সরিষার মিশ্রণ ঢেলে ২ মিনিট কষিয়ে মাছের টুকরা সাজিয়ে দিন।', 'ঢেকে মৃদু আঁচে ১০-১২ মিনিট রান্না করুন; উপরে কাঁচা সরিষার তেল ছিটিয়ে নামান।']
    },
    bhapa: {
      title: 'ভাপা ইলিশ',
      img: 'images/ilish-basket.jpg',
      ingredients: ['ইলিশ মাছ – ৬ টুকরা', 'সরিষা বাটা – ২ টেবিল চামচ', 'নারকেল বাটা – ২ টেবিল চামচ', 'টক দই – ২ টেবিল চামচ', 'কাঁচা মরিচ বাটা – ১ চা চামচ', 'সরিষার তেল – ৩ টেবিল চামচ', 'হলুদ ও লবণ – পরিমাণমতো'],
      steps: ['সরিষা, নারকেল, দই, মরিচ বাটা, হলুদ, লবণ ও তেল একসাথে মিশিয়ে মশলা তৈরি করুন।', 'মাছের টুকরাগুলো মশলায় ভালোভাবে মাখিয়ে ১৫ মিনিট রাখুন।', 'টিফিন বাটি বা ঢাকনাযুক্ত স্টিলের পাত্রে মাছ সাজিয়ে উপরে কয়েকটি কাঁচা মরিচ দিন।', 'বড় হাঁড়িতে পানি ফুটিয়ে পাত্রটি বসিয়ে ২০ মিনিট ভাপে রান্না করুন।', 'গরম ভাতের সাথে পরিবেশন করুন।']
    },
    polao: {
      title: 'ইলিশ পোলাও',
      img: 'images/fishermen-boat.jpg',
      ingredients: ['ইলিশ মাছ – ৬ টুকরা', 'পোলাওয়ের চাল – ৩ কাপ', 'পেঁয়াজ কুচি – ১ কাপ', 'আদা ও রসুন বাটা – ১ টেবিল চামচ', 'টক দই – ১/২ কাপ', 'গরম মশলা (এলাচ, দারুচিনি, তেজপাতা)', 'ঘি ও তেল – ১/২ কাপ', 'কাঁচা মরিচ, লবণ, চিনি – পরিমাণমতো'],
      steps: ['মাছে দই, আদা-রসুন, লবণ ও সামান্য মরিচ মাখিয়ে ২০ মিনিট ম্যারিনেট করুন।', 'তেলে পেঁয়াজ বেরেস্তা করে তুলে রাখুন; একই তেলে মাছ হালকা কষিয়ে ঝোলসহ আলাদা করুন।', 'ঘিয়ে গরম মশলা ফোড়ন দিয়ে ধোয়া চাল ভেজে নিন।', 'মাছের ঝোল ও গরম পানি (চালের দ্বিগুণ) দিয়ে লবণ-চিনি মিশিয়ে ফুটান।', 'পানি কমে এলে মাছ, বেরেস্তা ও কাঁচা মরিচ সাজিয়ে ঢেকে ২০ মিনিট দমে রাখুন।']
    }
  };

  const modal = $('#recipeModal');
  let lastFocus = null;

  function openRecipe(key) {
    const r = RECIPES[key];
    if (!r) return;
    // কার্ডের ছবি সফলভাবে লোড হলে সেটিই মডালে দেখাই
    const cardImg = $(`.recipe-btn[data-recipe="${key}"]`).closest('.recipe-card').querySelector('img');
    $('#modalImg').src = (cardImg && cardImg.naturalWidth) ? cardImg.currentSrc || cardImg.src : r.img;
    $('#modalImg').alt = r.title;
    $('#modalTitle').textContent = r.title;
    $('#modalIngredients').innerHTML = r.ingredients.map(i => `<li>${i}</li>`).join('');
    $('#modalSteps').innerHTML = r.steps.map(s => `<li>${s}</li>`).join('');
    lastFocus = document.activeElement;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    $('.modal-close', modal).focus();
  }
  function closeRecipe() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  $$('.recipe-btn').forEach(btn => btn.addEventListener('click', () => openRecipe(btn.dataset.recipe)));
  $$('[data-close]', modal).forEach(el => el.addEventListener('click', closeRecipe));

  /* ---------- ১২. গ্যালারি লাইটবক্স ---------- */
  const lightbox = $('#lightbox');
  function openLightbox(img, caption) {
    $('#lightboxImg').src = img.currentSrc || img.src;
    $('#lightboxImg').alt = img.alt;
    $('#lightboxCaption').textContent = caption;
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  }
  function closeLightbox() {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  }
  $$('.g-item').forEach(item => {
    item.addEventListener('click', () => {
      const img = $('img', item);
      const cap = $('figcaption', item);
      openLightbox(img, cap ? cap.textContent : '');
    });
  });
  $('#lightboxClose').addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });

  // Esc চাপলে মডাল/লাইটবক্স/মেনু বন্ধ
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (modal.classList.contains('open')) closeRecipe();
    if (lightbox.classList.contains('open')) closeLightbox();
    if (nav.classList.contains('open')) closeMenu();
  });

  /* ---------- ১৩. FAQ অ্যাকর্ডিয়ন (একবারে একটি খোলা থাকে) ---------- */
  const accItems = $$('.acc-item');
  accItems.forEach(item => {
    const head = $('.acc-head', item);
    const body = $('.acc-body', item);
    head.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      accItems.forEach(other => {
        other.classList.remove('open');
        $('.acc-head', other).setAttribute('aria-expanded', 'false');
        $('.acc-body', other).style.maxHeight = null;
      });
      if (!isOpen) {
        item.classList.add('open');
        head.setAttribute('aria-expanded', 'true');
        body.style.maxHeight = body.scrollHeight + 'px';
      }
    });
  });
  // প্রথম প্রশ্নটি ডিফল্টভাবে খোলা
  if (accItems[0]) $('.acc-head', accItems[0]).click();

  /* ---------- ১৪. টোস্ট নোটিফিকেশন ---------- */
  const toast = $('#toast');
  let toastTimer;
  function showToast(msg, type = '', duration = 3000) {
    toast.textContent = msg;
    toast.className = 'toast show ' + type;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
  }

  /* ---------- ১৫. ফুটারে বর্তমান বছর (বাংলায়) ---------- */
  $('#year').textContent = toBn(new Date().getFullYear());

  // শুরুতে সারাংশ দেখানো
  updateSummary();
});
