// V Money Gold — Interactive, Toggle & Page Transition Controller
(function () {
  'use strict';

  var isReducedMotion = function () {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  // ==========================================================================
  // 1. Mobile Navigation Menu Controller
  // ==========================================================================
  var nav = document.getElementById('nav');
  var menuBtn = document.querySelector('.menu-btn');
  var menuBtnText = menuBtn ? menuBtn.querySelector('.menu-btn-text') : null;

  function closeMobileNav() {
    if (nav && nav.classList.contains('open')) {
      nav.classList.remove('open');
      if (menuBtn) {
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.classList.remove('is-active');
      }
      if (menuBtnText) menuBtnText.textContent = 'Menu';
    }
  }

  function initMobileNav() {
    if (!menuBtn || !nav || menuBtn._hasNavListener) return;
    menuBtn._hasNavListener = true;

    menuBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.classList.toggle('is-active', open);
      if (menuBtnText) menuBtnText.textContent = open ? 'Close' : 'Menu';
    });

    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !nav.contains(e.target) && !menuBtn.contains(e.target)) {
        closeMobileNav();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMobileNav();
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 920) closeMobileNav();
    });
  }

  // ==========================================================================
  // 2. Sticky Glass Header & Scroll-to-Top Controller
  // ==========================================================================
  var topHeader = document.querySelector('.top');
  var scrollTopBtn = document.getElementById('scrollTopBtn');

  var checkScroll = function () {
    var y = window.scrollY;
    if (topHeader) {
      if (y > 20) {
        topHeader.classList.add('top-scrolled');
      } else {
        topHeader.classList.remove('top-scrolled');
      }
    }
    if (scrollTopBtn) {
      if (y > 350) {
        scrollTopBtn.classList.add('visible');
      } else {
        scrollTopBtn.classList.remove('visible');
      }
    }
  };
  window.addEventListener('scroll', checkScroll, { passive: true });
  checkScroll();

  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', function () {
      window.scrollTo({
        top: 0,
        behavior: isReducedMotion() ? 'auto' : 'smooth'
      });
    });
  }

  // ==========================================================================
  // 3. Smooth Scroll-Reveal Observer
  // ==========================================================================
  var revealObserver = null;

  function initScrollReveal(container) {
    var root = container || document;

    if (!('IntersectionObserver' in window) || isReducedMotion()) {
      root.querySelectorAll('.reveal, .reveal-card, .reveal-head').forEach(function (el) {
        el.classList.add('in-view');
      });
      return;
    }

    document.documentElement.classList.add('js-ready');

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            revealObserver.unobserve(entry.target);
          }
        });
      }, {
        rootMargin: '0px 0px 50px 0px',
        threshold: 0.01
      });
    }

    // 1. Major Section Wrappers, Banners & Prose Elements
    var sectionTargets = root.querySelectorAll(
      '.band-cta .cta-inner, .prose > h2, .prose > blockquote, .prose > table, .facts, .map, footer.foot'
    );
    sectionTargets.forEach(function (el) {
      el.classList.add('reveal');
      revealObserver.observe(el);
    });

    // 2. Headings, Eyebrows and Section Introductions
    var headTargets = root.querySelectorAll(
      '.hero-copy, .section-head, .eyebrow, .band > .wrap > h2, .band > .wrap > p:not(.fine), .faq-head, .col-visit > h2, .col-visit > .visit-intro, .col-text > h2, .col-text > .section-lead-p'
    );
    headTargets.forEach(function (el) {
      el.classList.add('reveal-head');
      revealObserver.observe(el);
    });

    root.querySelectorAll('.page-head, .crumbs, .page-pic').forEach(function (el) {
      el.classList.add('in-view');
    });

    // 3. All Cards, Interactive Slips, Lists, and Calculators
    var cardTargets = root.querySelectorAll(
      '.slip, .paths .path, .steps li, .steps-long li, .calc, .lead, .rates-terminal-card, table.rates, .visit-card, .checklist-card, .counter-guarantees .cg-item, .v-info-item, .visit-actions, .faq details, .foot-grid > div, .area-card, .areas-list li, .card, .guide-card'
    );
    cardTargets.forEach(function (el) {
      el.classList.add('reveal-card');
      revealObserver.observe(el);
    });

    // 4. Stagger Delays for Grouped Cards and Grid Containers
    var cardContainers = [
      '.paths',
      '.steps',
      '.steps-long',
      '.counter-guarantees',
      '.visit-info-cards',
      '.checklist-items',
      '.faq',
      '.foot-grid'
    ];
    cardContainers.forEach(function (selector) {
      root.querySelectorAll(selector).forEach(function (parent) {
        var items = parent.children;
        for (var i = 0; i < items.length; i++) {
          var item = items[i];
          var delay = (i * 0.08);
          item.style.transitionDelay = delay.toFixed(2) + 's';
        }
      });
    });

    // 5. Initial Choreographed Entrance for Above-the-Fold Elements
    var triggerAboveTheFold = function () {
      var headBlock = root.querySelector('.hero-head-block');
      var slipCard = root.querySelector('.hero .slip');
      var detailsBlock = root.querySelector('.hero-details-block');

      if (headBlock) {
        headBlock.style.transitionDelay = '0.04s';
        headBlock.classList.add('in-view');
      }
      if (slipCard) {
        slipCard.style.transitionDelay = '0.18s';
        slipCard.classList.add('in-view');
      }
      if (detailsBlock) {
        detailsBlock.style.transitionDelay = '0.32s';
        detailsBlock.classList.add('in-view');
      }

      root.querySelectorAll('.page-head, .band-proof').forEach(function (el) {
        el.classList.add('in-view');
      });
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', triggerAboveTheFold, { once: true });
    } else {
      setTimeout(triggerAboveTheFold, 40);
    }
  }

  // ==========================================================================
  // 4. WhatsApp Estimate Forms
  // ==========================================================================
  function initWhatsAppForms(container) {
    var root = container || document;
    root.querySelectorAll('form.lead').forEach(function (f) {
      if (f._hasLeadSubmit) return;
      f._hasLeadSubmit = true;
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var el = f.elements;
        var name = el['name'].value.trim();
        var old = f.querySelector('.err');
        if (old) old.remove();
        if (!name) {
          var p = document.createElement('p');
          p.className = 'err';
          p.textContent = 'Enter your name so we know who to reply to.';
          el['name'].insertAdjacentElement('afterend', p);
          el['name'].focus();
          return;
        }
        var lines = [
          'Hello V Money Gold, I would like a free estimate.',
          'Name: ' + name,
          'Selling: ' + el['type'].value
        ];
        if (el['grams'].value.trim()) lines.push('Approx. weight: ' + el['grams'].value.trim() + ' g');
        if (el['area'].value.trim()) lines.push('Area: ' + el['area'].value.trim());
        window.location.href = 'https://wa.me/' + f.getAttribute('data-wa') + '?text=' + encodeURIComponent(lines.join('\n'));
      });
    });
  }

  // ==========================================================================
  // 5. Value Calculator on Rate Pages
  // ==========================================================================
  function initCalc(container) {
    var root = container || document;
    var calc = root.querySelector('#calc') || document.getElementById('calc');
    if (!calc || calc._hasCalcInit) return;
    calc._hasCalcInit = true;

    var rates = {};
    try {
      rates = JSON.parse(calc.getAttribute('data-rates')) || {};
    } catch (e) {}
    var out = calc.querySelector('.calc-out');
    var run = function () {
      var g = parseFloat(String(calc.elements['g'].value).replace(',', '.'));
      var r = rates[calc.elements['k'].value];
      if (!g || g <= 0) {
        out.textContent = 'Enter a weight to see an estimate.';
        return;
      }
      if (!r) {
        out.textContent = "Call or WhatsApp us for today's rate for this purity.";
        return;
      }
      var oldVal = out.textContent;
      var newVal = 'About ₹' + Math.round(g * r).toLocaleString('en-IN');
      out.textContent = newVal;
      if (oldVal !== newVal) {
        out.classList.remove('value-flash');
        void out.offsetWidth; // trigger reflow
        out.classList.add('value-flash');
      }
    };
    calc.addEventListener('input', run);
    calc.addEventListener('submit', function (e) {
      e.preventDefault();
      run();
    });
  }

  // ==========================================================================
  // 6. Interactive Valuation Slip (Signature Certificate & Service Toggle)
  // ==========================================================================
  var PURITY = { gold24: 0.999, gold22: 0.916, gold18: 0.75 };
  var rs = function (n) { return '₹' + Math.round(n).toLocaleString('en-IN'); };
  var num = function (v) {
    var n = parseFloat(String(v || '').replace(/[,₹\s]/g, ''));
    return isFinite(n) && n > 0 ? n : 0;
  };

  var HERO_CONTENT = {
    sell: {
      badge: "Madurai's Trusted Gold Valuation & Cash Desk",
      title: 'Gold Buyers in <span class="gold-highlight">Madurai</span>',
      lede: 'Get instant spot cash for old jewellery, gold coins, and pledged gold at live market rates. Transparent purity testing in front of you with zero deductions and same-day payment.',
      slipHead: 'Your valuation slip',
      features: [
        '100% Counter Purity Testing',
        'Instant Cash & Bank Transfer',
        'Pledged Gold Release & Silver'
      ]
    },
    pledged: {
      badge: "Madurai's Trusted Pledged Gold Release Desk",
      title: 'Release Pledged Gold in <span class="gold-highlight">Madurai</span>',
      lede: 'Paying interest month after month on a gold loan? We settle your loan with the bank or finance company, release your gold, and pay you the difference in cash at today\'s rate.',
      slipHead: 'Your release slip',
      features: [
        'Direct Bank & Lender Loan Settlement',
        'Release & Value at Live Market Rates',
        'Keep the Balance Cash Difference'
      ]
    },
    silver: {
      badge: "Madurai's Trusted Silver Valuation & Cash Desk",
      title: 'Sell Silver in <span class="gold-highlight">Madurai</span>',
      lede: 'Old kolusu, broken silver chains, silver coins, or items you no longer use: sell them at live market rates with transparent counter testing and instant spot cash payment.',
      slipHead: 'Your silver slip',
      features: [
        '100% Counter Purity Testing',
        'Instant Cash & Bank Transfer',
        'Sell Gold & Silver Together'
      ]
    }
  };

  function initSlipForms(container) {
    var root = container || document;
    root.querySelectorAll('form.slip-form').forEach(function (f) {
      if (f.classList.contains('slip-enquiry') || !f.elements['w']) return;
      if (f._hasSlipInit) return;
      f._hasSlipInit = true;

      var rates = {};
      try {
        rates = JSON.parse(f.getAttribute('data-rates')) || {};
      } catch (e) {}
      var el = f.elements;
      var out = function (k) { return f.querySelector('[data-out="' + k + '"]'); };
      var totalEl = out('total');
      var state = {};

      function intent() {
        var r = f.querySelector('input[name=intent]:checked');
        return r ? r.value : 'sell';
      }

      var currentIntent = intent();

      function updateHero(it, animate) {
        var cfg = HERO_CONTENT[it];
        if (!cfg) return;

        var hero = f.closest('.hero') || document.querySelector('.hero');
        if (hero) {
          var headBlock = hero.querySelector('.hero-head-block');
          var applyContent = function () {
            var h1 = hero.querySelector('.hero-head-block h1') || hero.querySelector('h1');
            var lede = hero.querySelector('.hero-head-block .lede') || hero.querySelector('.lede');
            var badge = hero.querySelector('.hero-badge');
            var badgeText = badge ? (badge.querySelector('.badge-text') || badge) : null;
            var featItems = hero.querySelectorAll('.hero-features .feat-item span:not(.feat-icon)');

            if (h1 && cfg.title) h1.innerHTML = cfg.title;
            if (lede && cfg.lede) lede.textContent = cfg.lede;
            if (badgeText && cfg.badge) {
              if (badge.querySelector('.badge-text')) {
                badgeText.textContent = cfg.badge;
              } else {
                var emblem = badge.querySelector('.badge-emblem');
                badge.innerHTML = (emblem ? emblem.outerHTML + ' ' : '') + cfg.badge;
              }
            }
            if (featItems && featItems.length >= 3 && cfg.features) {
              for (var i = 0; i < 3; i++) {
                if (featItems[i] && cfg.features[i]) featItems[i].textContent = cfg.features[i];
              }
            }
          };

          if (animate && headBlock && !isReducedMotion()) {
            headBlock.classList.add('hero-swap-out');
            clearTimeout(headBlock._swapTimer);
            headBlock._swapTimer = setTimeout(function () {
              applyContent();
              headBlock.classList.remove('hero-swap-out');
              headBlock.classList.add('hero-swap-in');
              setTimeout(function () {
                headBlock.classList.remove('hero-swap-in');
              }, 340);
            }, 130);
          } else {
            applyContent();
          }
        }

        var slipHead = f.querySelector('[data-slip-head]') || f.querySelector('.slip-head strong');
        if (slipHead && cfg.slipHead) {
          slipHead.textContent = cfg.slipHead;
        }
      }

      function calc() {
        if (!el['w'] || !el['unit'] || !el['k']) return;
        var it = intent();
        if (it !== currentIntent) {
          updateHero(it, true);
          currentIntent = it;
        }
        f.setAttribute('data-intent', it);

        // Smooth row collapsing / expanding
        f.querySelectorAll('[data-show]').forEach(function (li) {
          var show = li.getAttribute('data-show').split(' ').indexOf(it) >= 0;
          if (show) {
            li.removeAttribute('hidden');
            li.classList.remove('row-collapsed');
          } else {
            li.classList.add('row-collapsed');
            clearTimeout(li._collapseTimer);
            li._collapseTimer = setTimeout(function () {
              if (li.classList.contains('row-collapsed')) {
                li.setAttribute('hidden', '');
              }
            }, 360);
          }
        });

        var g = num(el['w'].value) * (el['unit'].value === 'pavan' ? 8 : 1);
        var k = el['k'].value;
        var loan = num(el['loan'].value);
        var unsure = k === 'unsure';
        var lo, hi, rateTxt, pureTxt = '—', label, total;

        if (it === 'silver') {
          rateTxt = rates.silver ? rs(rates.silver) + ' / g' : 'Ask us';
          label = 'Estimated value';
          if (!g) total = 'Enter a weight';
          else if (!rates.silver) total = 'Send the slip for today’s price';
          else total = 'About ' + rs(g * rates.silver);
          state = { it: it, g: g, total: total };
        } else {
          var keys = unsure ? ['gold18', 'gold22'] : [k];
          var have = keys.every(function (x) { return rates[x]; });
          rateTxt = unsure ? (have ? rs(rates.gold18) + '–' + rs(rates.gold22) + ' / g' : 'Ask us')
                           : (rates[k] ? rs(rates[k]) + ' / g' : 'Ask us');
          if (g) {
            pureTxt = unsure ? 'about ' + (g * 0.75).toFixed(1) + '–' + (g * 0.916).toFixed(1) + ' g'
                             : 'about ' + (g * PURITY[k]).toFixed(1) + ' g';
          }
          if (have && g) {
            lo = g * rates[keys[0]];
            hi = g * rates[keys[keys.length - 1]];
          }
          if (it === 'pledged') {
            label = 'You could receive';
            if (!g) total = 'Enter a weight';
            else if (!loan) total = 'Add your loan amount';
            else if (lo === undefined) total = 'Send the slip for your balance';
            else if (hi - loan <= 0) total = 'Loan is more than the gold’s value. Call us';
            else total = unsure ? 'About ' + rs(Math.max(0, lo - loan)) + '–' + rs(hi - loan) : 'About ' + rs(lo - loan);
          } else {
            label = 'Estimated value';
            if (!g) total = 'Enter a weight';
            else if (lo === undefined) total = 'Send the slip for today’s price';
            else total = unsure ? 'About ' + rs(lo) + '–' + rs(hi) : 'About ' + rs(lo);
          }
          state = {
            it: it,
            g: g,
            k: el['k'] && el['k'].selectedIndex >= 0 ? el['k'].options[el['k'].selectedIndex].text : '',
            loan: loan,
            pure: pureTxt,
            total: total
          };
        }

        var rateOut = out('rate');
        if (rateOut) rateOut.textContent = rateTxt;

        var pureOut = out('pure');
        if (pureOut) pureOut.textContent = pureTxt;

        var labelOut = out('label');
        if (labelOut) labelOut.textContent = label;

        if (totalEl) {
          var prevTotal = totalEl.textContent;
          totalEl.textContent = total;
          if (!total || total === 'Enter a weight' || total.indexOf('About') !== 0) {
            totalEl.classList.add('is-empty');
          } else {
            totalEl.classList.remove('is-empty');
          }
          if (prevTotal !== total && total !== 'Enter a weight' && !isReducedMotion()) {
            totalEl.classList.remove('value-flash');
            void totalEl.offsetWidth; // trigger reflow
            totalEl.classList.add('value-flash');
          }
        }
      }

      f.querySelectorAll('input[name="intent"]').forEach(function (radio) {
        radio.addEventListener('change', calc);
        radio.addEventListener('click', calc);
      });

      f.addEventListener('input', calc);
      f.addEventListener('change', calc);
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        calc();
        var names = { sell: 'Sell gold', pledged: 'Release pledged gold', silver: 'Sell silver' };
        var lines = ['Hello V Money Gold, here is my valuation slip:', 'I want to: ' + names[state.it]];
        if (state.g) lines.push('Weight: ' + state.g + ' g');
        if (state.k && state.it !== 'silver') lines.push('Purity: ' + state.k);
        if (state.it === 'pledged' && state.loan) lines.push('Loan to close: ' + rs(state.loan));
        if (state.g && /\d/.test(state.total)) lines.push('Website estimate: ' + state.total);
        lines.push('Please confirm today’s rate.');
        window.location.href = 'https://wa.me/' + f.getAttribute('data-wa') + '?text=' + encodeURIComponent(lines.join('\n'));
      });

      calc();
    });
  }

  // ==========================================================================
  // 7. Smooth Animated FAQ Accordions
  // ==========================================================================
  function initFaqAccordions(container) {
    var root = container || document;
    root.querySelectorAll('.faq details').forEach(function (detail) {
      if (detail._hasAccordion) return;
      detail._hasAccordion = true;
      var summary = detail.querySelector('summary');
      var content = detail.querySelector('.faq-a');
      if (!summary || !content) return;

      summary.addEventListener('click', function (e) {
        if (isReducedMotion()) return;
        e.preventDefault();
        if (detail.open) {
          // Animate closing
          var startHeight = detail.offsetHeight;
          var endHeight = summary.offsetHeight;
          detail.style.height = startHeight + 'px';
          detail.style.overflow = 'hidden';
          detail.style.transition = 'height 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)';
          void detail.offsetHeight; // force reflow
          detail.style.height = endHeight + 'px';
          content.style.opacity = '0';
          content.style.transform = 'translateY(-4px)';
          setTimeout(function () {
            detail.removeAttribute('open');
            detail.style.height = '';
            detail.style.overflow = '';
            detail.style.transition = '';
            content.style.opacity = '';
            content.style.transform = '';
          }, 310);
        } else {
          // Animate opening
          detail.setAttribute('open', '');
          var endHeight = detail.offsetHeight;
          var startHeight = summary.offsetHeight;
          detail.style.height = startHeight + 'px';
          detail.style.overflow = 'hidden';
          detail.style.transition = 'height 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)';
          content.style.opacity = '0';
          content.style.transform = 'translateY(4px)';
          void detail.offsetHeight; // force reflow
          detail.style.height = endHeight + 'px';
          content.style.opacity = '1';
          content.style.transform = 'translateY(0)';
          setTimeout(function () {
            detail.style.height = '';
            detail.style.overflow = '';
            detail.style.transition = '';
          }, 310);
        }
      });
    });
  }

  // ==========================================================================
  // 8. Header Offset Smooth Scrolling for Anchor Links
  // ==========================================================================
  function smoothScrollToElement(targetEl) {
    if (!targetEl) return;
    var headerOffset = 82;
    var elPosition = targetEl.getBoundingClientRect().top;
    var offsetPosition = elPosition + window.pageYOffset - headerOffset;
    window.scrollTo({
      top: Math.max(0, offsetPosition),
      behavior: isReducedMotion() ? 'auto' : 'smooth'
    });
  }

  // ==========================================================================
  // 8b. Hero Enquiry Slip (Custom Backend Submission & WhatsApp Fallback)
  // ==========================================================================
  // ==========================================================================
  // 8b. Hero Enquiry Slip (Submits to /mail.php with Instant Feedback & WhatsApp Fallback)
  // ==========================================================================
  function initEnquiryForms(container) {
    var root = container || document;
    root.querySelectorAll('form.slip-enquiry').forEach(function (f) {
      if (f._hasEnquiryInit) return;
      f._hasEnquiryInit = true;

      var statusEl = f.querySelector('.enquiry-status');
      var sendBtn = f.querySelector('.enquiry-btn-send');
      var labelSpan = sendBtn ? sendBtn.querySelector('.btn-send-label') : null;
      var spinnerSpan = sendBtn ? sendBtn.querySelector('.btn-send-spinner') : null;
      var statusTimer = null;
      var fadeTimer = null;

      function clearTimers() {
        if (statusTimer) {
          clearTimeout(statusTimer);
          statusTimer = null;
        }
        if (fadeTimer) {
          clearTimeout(fadeTimer);
          fadeTimer = null;
        }
      }

      function showStatus(msg, type, autoDismissMs) {
        if (!statusEl) return;
        clearTimers();
        statusEl.classList.remove('is-fading');
        statusEl.className = 'enquiry-status is-' + type;
        statusEl.innerHTML = msg;
        statusEl.removeAttribute('hidden');

        if (autoDismissMs) {
          statusTimer = setTimeout(function () {
            statusEl.classList.add('is-fading');
            fadeTimer = setTimeout(function () {
              clearStatus();
            }, 350);
          }, autoDismissMs);
        }
      }

      function clearStatus() {
        clearTimers();
        if (!statusEl) return;
        statusEl.classList.remove('is-fading');
        statusEl.setAttribute('hidden', '');
        statusEl.innerHTML = '';
      }

      function getSelectedService() {
        var checked = f.querySelector('input[name="Service Required"]:checked, input[name="service"]:checked');
        return checked ? checked.value : 'Sell Gold';
      }

      function updateIntent() {
        var s = getSelectedService();
        if (s === 'Sell Gold') f.setAttribute('data-intent', 'sell');
        else if (s === 'Pledged Gold') f.setAttribute('data-intent', 'pledged');
        else if (s === 'Sell Silver') f.setAttribute('data-intent', 'silver');
      }

      f.querySelectorAll('input[name="Service Required"], input[name="service"]').forEach(function (radio) {
        radio.addEventListener('change', updateIntent);
        radio.addEventListener('click', updateIntent);
      });
      updateIntent();

      f.addEventListener('submit', function (e) {
        e.preventDefault();
        clearStatus();

        var nameInput = f.querySelector('input[name="Full Name"], input[name="fullName"], input[name="name"]');
        var phoneInput = f.querySelector('input[name="Contact Number"], input[name="phone"], input[name="tel"]');
        var gramsInput = f.querySelector('input[name="Weight in Grams"], input[name="grams"]');
        var cityInput = f.querySelector('input[name="District"], input[name="city"]');
        var agreeInput = f.querySelector('input[name="Consent"], input[name="agree"]');

        var fullName = (nameInput ? nameInput.value : '').trim();
        var phone = (phoneInput ? phoneInput.value : '').trim();
        var service = getSelectedService();
        var grams = (gramsInput ? gramsInput.value : '').trim();
        var city = (cityInput ? cityInput.value : '').trim();
        var agree = agreeInput ? agreeInput.checked : false;

        if (!fullName) {
          showStatus('Please enter your full name.', 'error');
          if (nameInput) nameInput.focus();
          return;
        }

        var digitsOnly = phone.replace(/[^\d]/g, '');
        if (digitsOnly.length < 10) {
          showStatus('Please enter a valid 10-digit contact number.', 'error');
          if (phoneInput) phoneInput.focus();
          return;
        }

        if (!city) {
          showStatus('Please select your district.', 'error');
          var customBtn = f.querySelector('.custom-district-btn');
          if (customBtn) customBtn.focus();
          else if (cityInput) cityInput.focus();
          return;
        }

        if (!agree) {
          showStatus('Please check the agreement box to proceed.', 'error');
          return;
        }

        var waNum = f.getAttribute('data-wa') || '918440025004';
        var subjectInput = f.querySelector('input[name="_subject"]');
        if (subjectInput) {
          subjectInput.value = 'New Gold Valuation Lead: ' + fullName + ' (' + service + (grams ? ', ' + grams + 'g' : '') + ' - ' + city + ')';
        }

        if (sendBtn) sendBtn.disabled = true;
        if (labelSpan) labelSpan.textContent = 'Sending...';
        if (spinnerSpan) spinnerSpan.removeAttribute('hidden');

        var waLines = [
          'Hello V Money Gold,',
          'Name: ' + fullName,
          'Phone: ' + phone,
          'Service: ' + service
        ];
        if (grams) waLines.push('Weight: ' + grams + ' g');
        waLines.push('District: ' + city);
        waLines.push('Please call me back for valuation.');

        var waLink = 'https://wa.me/' + waNum + '?text=' + encodeURIComponent(waLines.join('\n'));

        function resetForm() {
          f.reset();
          if (cityInput) cityInput.value = '';
          var districtLabel = f.querySelector('.custom-district-label');
          if (districtLabel) {
            districtLabel.textContent = 'Select District';
            districtLabel.classList.add('is-placeholder');
          }
          f.querySelectorAll('.custom-district-opt').forEach(function (opt) {
            opt.classList.remove('is-selected');
          });
          updateIntent();
        }

        function restoreBtn() {
          if (sendBtn) sendBtn.disabled = false;
          if (labelSpan) labelSpan.textContent = 'Send';
          if (spinnerSpan) spinnerSpan.setAttribute('hidden', '');
        }

        var formData = new FormData(f);
        var actionUrl = f.getAttribute('action') || 'mail.php';

        fetch(actionUrl, {
          method: 'POST',
          body: formData,
          headers: {
            'Accept': 'application/json'
          }
        })
        .then(function (res) {
          return res.json().catch(function () { return { success: res.ok }; });
        })
        .then(function (data) {
          restoreBtn();
          if (data && data.success) {
            showStatus(
              '✓ Thank you, <strong>' + fullName + '</strong>! Your valuation request has been sent to our desk.<br>' +
              '<span style="display:inline-block;margin-top:6px;font-size:0.86em;color:var(--ink-2);">' +
              'Need an immediate callback? <a href="' + waLink + '" target="_blank" rel="noopener" style="font-weight:700;color:var(--gold-dark);text-decoration:underline;">Chat with us on WhatsApp &rarr;</a></span>',
              'success',
              6000
            );
            resetForm();
          } else {
            var errMsg = (data && data.message) ? data.message : 'Unable to submit enquiry. Please call us or WhatsApp directly.';
            showStatus(
              '✕ ' + errMsg + '<br>' +
              '<span style="display:inline-block;margin-top:6px;font-size:0.86em;">' +
              '<a href="' + waLink + '" target="_blank" rel="noopener" style="font-weight:700;color:var(--gold-dark);text-decoration:underline;">Click here to connect directly on WhatsApp &rarr;</a></span>',
              'error'
            );
          }
        })
        .catch(function (err) {
          restoreBtn();
          showStatus(
            '✕ Network error. <a href="' + waLink + '" target="_blank" rel="noopener" style="font-weight:700;color:var(--gold-dark);text-decoration:underline;">Click here to connect directly on WhatsApp &rarr;</a>',
            'error'
          );
        });
      });
    });
  }

  // 8c. Custom District Dropdown (Downward luxury menu with live search)
  // ==========================================================================
  function initCustomDistrictSelects(container) {
    var root = container || document;
    root.querySelectorAll('[data-custom-select]').forEach(function (wrap) {
      if (wrap._hasCustomSelectInit) return;
      wrap._hasCustomSelectInit = true;

      var btn = wrap.querySelector('.custom-district-btn');
      var menu = wrap.querySelector('.custom-district-menu');
      var hiddenInput = wrap.querySelector('input[type="hidden"]');
      var label = wrap.querySelector('.custom-district-label');
      var searchInput = wrap.querySelector('.custom-district-search');
      var opts = wrap.querySelectorAll('.custom-district-opt');
      var form = wrap.closest('form');

      if (!btn || !menu || !hiddenInput || !label) return;

      function openMenu() {
        wrap.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
        menu.removeAttribute('hidden');
        if (searchInput) {
          searchInput.value = '';
          opts.forEach(function (opt) { opt.classList.remove('is-hidden'); });
          setTimeout(function () { searchInput.focus(); }, 40);
        }
      }

      function closeMenu() {
        wrap.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
        menu.setAttribute('hidden', '');
      }

      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (wrap.classList.contains('is-open')) {
          closeMenu();
        } else {
          document.querySelectorAll('[data-custom-select].is-open').forEach(function (other) {
            if (other !== wrap) {
              other.classList.remove('is-open');
              var otherBtn = other.querySelector('.custom-district-btn');
              var otherMenu = other.querySelector('.custom-district-menu');
              if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
              if (otherMenu) otherMenu.setAttribute('hidden', '');
            }
          });
          openMenu();
        }
      });

      opts.forEach(function (opt) {
        opt.addEventListener('click', function (e) {
          e.stopPropagation();
          var val = opt.getAttribute('data-value') || opt.textContent.trim();
          hiddenInput.value = val;
          label.textContent = val;
          label.classList.remove('is-placeholder');
          opts.forEach(function (o) { o.classList.remove('is-selected'); });
          opt.classList.add('is-selected');
          closeMenu();
          btn.focus();
        });
      });

      if (searchInput) {
        searchInput.addEventListener('input', function () {
          var q = searchInput.value.toLowerCase().trim();
          opts.forEach(function (opt) {
            var txt = opt.textContent.toLowerCase();
            if (txt.indexOf(q) >= 0) {
              opt.classList.remove('is-hidden');
            } else {
              opt.classList.add('is-hidden');
            }
          });
        });

        searchInput.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') {
            closeMenu();
            btn.focus();
          } else if (e.key === 'Enter') {
            e.preventDefault();
            var visibleOpt = wrap.querySelector('.custom-district-opt:not(.is-hidden)');
            if (visibleOpt) {
              visibleOpt.click();
            }
          }
        });
      }

      document.addEventListener('click', function (e) {
        if (!wrap.contains(e.target)) {
          closeMenu();
        }
      });

      wrap.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          closeMenu();
          btn.focus();
        }
      });

      if (form) {
        form.addEventListener('reset', function () {
          setTimeout(function () {
            hiddenInput.value = '';
            label.textContent = 'Select District';
            label.classList.add('is-placeholder');
            opts.forEach(function (o) { o.classList.remove('is-selected'); });
          }, 10);
        });
      }
    });
  }

  // ==========================================================================
  // 8c. Live Rates Auto-Refresh from /rates.json
  // ==========================================================================
  function initLiveRates(container) {
    if (window.location.protocol === 'file:') return;
    var root = container || document;
    try {
      fetch('/rates.json', { cache: 'no-cache' })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          if (!data || !data.gold24 || !data.gold22) return;
          var inr = function (n) { return '₹' + Number(n).toLocaleString('en-IN'); };

          root.querySelectorAll('.cta-mockup-val').forEach(function (el) {
            el.innerHTML = inr(data.gold22) + '<span class="per-g"> / g</span>';
          });

          root.querySelectorAll('table.rates tbody tr').forEach(function (tr) {
            var th = tr.querySelector('th');
            var td = tr.querySelector('td');
            if (!th || !td) return;
            var txt = th.textContent || '';
            if (txt.indexOf('24K') >= 0 && data.gold24) td.textContent = inr(data.gold24) + ' / g';
            else if (txt.indexOf('22K') >= 0 && data.gold22) td.textContent = inr(data.gold22) + ' / g';
            else if (txt.indexOf('18K') >= 0 && data.gold18) td.textContent = inr(data.gold18) + ' / g';
            else if (txt.indexOf('Silver') >= 0 && data.silver) td.textContent = inr(data.silver) + ' / g';
          });

          root.querySelectorAll('#calc, form[data-rates]').forEach(function (c) {
            c.setAttribute('data-rates', JSON.stringify({
              gold24: data.gold24,
              gold22: data.gold22,
              gold18: data.gold18,
              silver: data.silver
            }));
          });
        })
        .catch(function () {});
    } catch (e) {}
  }

  // ==========================================================================
  // 9. Master Component Initializer for any DOM Scope
  // ==========================================================================
  function initPageComponents(container) {
    var root = container || document;
    initMobileNav();
    initScrollReveal(root);
    initWhatsAppForms(root);
    initCalc(root);
    initSlipForms(root);
    initEnquiryForms(root);
    initCustomDistrictSelects(root);
    initFaqAccordions(root);
    initLiveRates(root);

    // Auto-update copyright year in footer dynamically
    try {
      var copyYears = document.querySelectorAll('.copy-year, #copyYear');
      var currentYear = String(new Date().getFullYear());
      for (var i = 0; i < copyYears.length; i++) {
        copyYears[i].textContent = currentYear;
      }
    } catch (err) {}
  }

  // ==========================================================================
  // Initial Boot
  // ==========================================================================
  initPageComponents(document);

})();
