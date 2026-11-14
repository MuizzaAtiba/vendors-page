(() => {
  "use strict";

  /* =======================================================
     0. SETTINGS + HELPERS
     ======================================================= */
  const SETTINGS = {
    // Your WhatsApp number: country code + number, digits only (no + or spaces).
    whatsappNumber: "2348000000000",
    businessName: "Zeebites",
    // Symbol shown in the menu total and the order message.
    // If you change it, also change the prices written in index.html.
    currency: "$",
    seasonName: "Thanksgiving Special",
  };

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const money = (amount) => SETTINGS.currency + amount.toLocaleString("en-US");

  const whatsappLink = (text) =>
    `https://wa.me/${SETTINGS.whatsappNumber}?text=${encodeURIComponent(text)}`;

  // True when the person is typing, so arrow keys shouldn't move the slider
  const isTypingTarget = (el) =>
    el.closest("input, textarea, select, [contenteditable]") !== null;

  /* =======================================================
     1. NAV
     ======================================================= */
  const header = document.getElementById("siteHeader");

  function initNav() {
    const toggle = document.getElementById("navToggle");
    const menu = document.getElementById("navMenu");
    if (!header || !toggle || !menu) return;

    const links = menu.querySelectorAll(".nav__link");
    const MOBILE_BREAKPOINT = 960;

    // Solid background once the page scrolls
    const onScroll = () =>
      header.classList.toggle("is-scrolled", window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Mobile menu open / close
    const setMenu = (open) => {
      header.classList.toggle("is-open", open);
      document.body.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };

    toggle.addEventListener("click", () =>
      setMenu(!header.classList.contains("is-open")),
    );

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && header.classList.contains("is-open")) {
        setMenu(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > MOBILE_BREAKPOINT) setMenu(false);
    });

    // Active link + close the mobile menu after tapping a link
    links.forEach((link) => {
      link.addEventListener("click", () => {
        links.forEach((l) => {
          l.classList.remove("is-active");
          l.removeAttribute("aria-current");
        });
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
        setMenu(false);
      });
    });
  }

  /* =======================================================
     2. HERO SLIDER
     ======================================================= */
  function initHeroSlider() {
    const AUTOPLAY_MS = 6000; // time each slide stays on screen
    const SWIPE_PX = 50; // minimum horizontal swipe distance

    const hero = document.getElementById("home");
    const track = document.getElementById("heroSlides");
    const dotsWrap = document.getElementById("heroDots");
    if (!hero || !track || !dotsWrap) return;

    const slides = Array.from(track.querySelectorAll(".slide"));
    if (!slides.length) return;

    let current = 0;
    let timer = null;
    let hoverPaused = false;

    // Build one dot per slide
    const dots = slides.map((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "dot";
      dot.setAttribute("aria-label", `Go to slide ${i + 1}`);
      dot.addEventListener("click", () => {
        goTo(i);
        restart();
      });
      dotsWrap.appendChild(dot);
      return dot;
    });

    function render() {
      slides.forEach((slide, i) => {
        const active = i === current;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
        // inert stops hidden slides' links from being tabbed to
        if (active) slide.removeAttribute("inert");
        else slide.setAttribute("inert", "");
      });

      dots.forEach((dot, i) => {
        const active = i === current;
        dot.classList.toggle("is-active", active);
        if (active) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
    }

    function goTo(index) {
      current = (index + slides.length) % slides.length;
      render();
    }

    const next = () => goTo(current + 1);
    const prev = () => goTo(current - 1);

    /* ---------- Autoplay ---------- */
    function start() {
      if (prefersReducedMotion || slides.length < 2) return;
      stop();
      timer = setInterval(next, AUTOPLAY_MS);
      track.setAttribute("aria-live", "off");
    }

    function stop() {
      clearInterval(timer);
      timer = null;
      track.setAttribute("aria-live", "polite");
    }

    function restart() {
      if (!hoverPaused) start();
    }

    // Pause while the pointer is over the hero or focus is inside it
    hero.addEventListener("mouseenter", () => {
      hoverPaused = true;
      stop();
    });
    hero.addEventListener("mouseleave", () => {
      hoverPaused = false;
      start();
    });
    hero.addEventListener("focusin", () => {
      hoverPaused = true;
      stop();
    });
    hero.addEventListener("focusout", () => {
      hoverPaused = false;
      start();
    });

    // Don't burn through slides while the tab is in the background
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else if (!hoverPaused) start();
    });

    /* ---------- Touch swipe ---------- */
    let startX = 0;
    let startY = 0;

    hero.addEventListener(
      "touchstart",
      (e) => {
        startX = e.changedTouches[0].clientX;
        startY = e.changedTouches[0].clientY;
      },
      { passive: true },
    );

    hero.addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        // only mostly-horizontal swipes, so vertical scrolling still works
        if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (dx < 0) next();
          else prev();
          restart();
        }
      },
      { passive: true },
    );

    /* ---------- Keyboard arrows ---------- */
    document.addEventListener("keydown", (e) => {
      if (header && header.classList.contains("is-open")) return;
      if (isTypingTarget(e.target)) return; // don't hijack arrows inside the contact form

      if (e.key === "ArrowRight") {
        next();
        restart();
      }
      if (e.key === "ArrowLeft") {
        prev();
        restart();
      }
    });

    render();
    start();
  }

  /* =======================================================
     3. MENU ORDERING (order bar)
     ======================================================= */
  function initMenuOrdering() {
    const menu = document.getElementById("menu");
    const bar = document.getElementById("orderBar");
    const countEl = document.getElementById("orderCount");
    const totalEl = document.getElementById("orderTotal");
    const sendEl = document.getElementById("orderSend");
    const clearBtn = document.getElementById("orderClear");
    if (!menu || !bar || !countEl || !totalEl || !sendEl || !clearBtn) return;

    const items = Array.from(menu.querySelectorAll(".item"));
    if (!items.length) return;

    const cart = new Map(); // dish id -> quantity

    // Redraw everything from the cart
    function render() {
      let count = 0;
      let total = 0;
      const lines = [];

      items.forEach((item) => {
        const qty = cart.get(item.dataset.id) || 0;
        const price = Number(item.dataset.price);

        item.querySelector(".order-btn").hidden = qty > 0;
        item.querySelector(".stepper").hidden = qty === 0;
        item.querySelector(".stepper__qty").textContent = qty;

        if (qty > 0) {
          count += qty;
          total += qty * price;
          lines.push(`${qty} x ${item.dataset.name} (${money(qty * price)})`);
        }
      });

      countEl.textContent = `${count} ${count === 1 ? "item" : "items"}`;
      totalEl.textContent = money(total);

      // Show or hide the bar
      const hasItems = count > 0;
      bar.classList.toggle("is-visible", hasItems);
      bar.setAttribute("aria-hidden", String(!hasItems));
      if (hasItems) bar.removeAttribute("inert");
      else bar.setAttribute("inert", "");

      // WhatsApp message
      const message = [
        `Hi ${SETTINGS.businessName}, I'd like to order:`,
        "",
        ...lines,
        "",
        `Total: ${money(total)}`,
      ].join("\n");

      sendEl.href = whatsappLink(message);
    }

    // One click listener for every dish
    menu.addEventListener("click", (e) => {
      const item = e.target.closest(".item");
      if (!item) return;

      const id = item.dataset.id;
      const qty = cart.get(id) || 0;

      // "Order" button: add the first one and move focus to the stepper
      if (e.target.closest(".order-btn")) {
        cart.set(id, 1);
        render();
        item.querySelector('.stepper__btn[data-step="1"]').focus();
        return;
      }

      // + / - buttons
      const stepBtn = e.target.closest(".stepper__btn");
      if (stepBtn) {
        const nextQty = Math.max(0, qty + Number(stepBtn.dataset.step));

        if (nextQty === 0) {
          cart.delete(id);
          render();
          item.querySelector(".order-btn").focus(); // keep keyboard focus on a visible control
        } else {
          cart.set(id, nextQty);
          render();
        }
      }
    });

    clearBtn.addEventListener("click", () => {
      cart.clear();
      render();
    });

    render();
  }

  /* =======================================================
     4. TESTIMONIALS
     - shows initials if an avatar image is missing
     - fades cards in as they scroll into view
     - on phones, shows the first few with a "Show more" button
     ======================================================= */
  function initTestimonials() {
    const CARDS_SHOWN_ON_PHONE = 5; // change to show more or fewer at first

    const section = document.getElementById("testimonials");
    if (!section) return;

    // Every card in page order (photo cards and review cards)
    const cards = Array.from(section.querySelectorAll(".rcard, .rphoto"));

    // Lets the CSS know JavaScript is running (cards are never hidden without it)
    section.classList.add("reviews--js");

    /* ---------- Avatar fallback ---------- */
    section.querySelectorAll(".avatar").forEach((avatar) => {
      const img = avatar.querySelector("img");
      if (!img) return;

      const showInitials = () => {
        img.remove();
        avatar.textContent = avatar.dataset.initials || "";
        avatar.classList.add("avatar--initials");
      };

      // The image may already have failed before this script ran
      if (img.complete && img.naturalWidth === 0) showInitials();
      else img.addEventListener("error", showInitials, { once: true });
    });

    /* ---------- Scroll reveal ---------- */
    // Small stagger so cards in a row don't all appear at once
    cards.forEach((card, i) =>
      card.style.setProperty("--delay", `${(i % 3) * 90}ms`),
    );

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      cards.forEach((card) => card.classList.add("is-visible"));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target); // only animate once
            }
          });
        },
        { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
      );

      cards.forEach((card) => observer.observe(card));
    }

    /* ---------- "Show more" on phones ---------- */
    const moreWrap = section.querySelector(".reviews__more");
    const moreBtn = section.querySelector(".reviews__more-btn");
    if (!moreWrap || !moreBtn) return;

    const phone = window.matchMedia("(max-width: 639px)");
    let expanded = false;

    function updateCollapse() {
      const collapse = phone.matches && !expanded;

      cards.forEach((card, i) => {
        card.classList.toggle(
          "is-extra",
          collapse && i >= CARDS_SHOWN_ON_PHONE,
        );
      });

      moreWrap.hidden = !phone.matches;
      moreBtn.setAttribute("aria-expanded", String(expanded));
      moreBtn.textContent = expanded
        ? "Show fewer reviews"
        : "Show more reviews";
    }

    moreBtn.addEventListener("click", () => {
      expanded = !expanded;
      updateCollapse();

      // when collapsing, bring the heading back into view so the page doesn't jump
      if (!expanded) {
        section
          .querySelector(".reviews__head")
          .scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    phone.addEventListener("change", updateCollapse);
    updateCollapse();
  }

  /* =======================================================
     5. SEASONAL SPECIAL (order buttons)
     Turns every [data-order] button into a WhatsApp link with the
     box name and price already written in the message.
     ======================================================= */
  function initSeasonalOrders() {
    document.querySelectorAll("[data-order]").forEach((link) => {
      const { box, price } = link.dataset;

      // A button for a specific box mentions it; a general button just says hello
      const message = box
        ? `Hi ${SETTINGS.businessName}, I'd like to order the ${box} (${price}) from your ${SETTINGS.seasonName}.`
        : `Hi ${SETTINGS.businessName}, I'd like to place an order from your ${SETTINGS.seasonName}.`;

      link.href = whatsappLink(message);
      link.target = "_blank";
      link.rel = "noopener";
    });
  }

  /* =======================================================
     6. CONTACT FORM
     Sending opens WhatsApp with the message already written.
     The message box also grows as the customer types.
     ======================================================= */
  function initContactForm() {
    const form = document.getElementById("contactForm");
    const status = document.getElementById("contactStatus");
    if (!form || !status) return;

    /* ---------- Message box grows with the text ---------- */
    const messageBox = form.querySelector("textarea");

    function growMessageBox() {
      messageBox.style.height = "auto";
      messageBox.style.height = `${messageBox.scrollHeight}px`;
    }
    messageBox.addEventListener("input", growMessageBox);

    /* ---------- Send through WhatsApp ---------- */
    form.addEventListener("submit", (event) => {
      event.preventDefault();

      // Use the browser's built-in checks (required fields, valid email)
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const data = new FormData(form);
      const name = data.get("name").trim();
      const email = data.get("email").trim();
      const phone = data.get("phone").trim();
      const message = data.get("message").trim();

      const lines = [
        `Hi ${SETTINGS.businessName}, I'm ${name}.`,
        "",
        message,
        "",
        `Email: ${email}`,
      ];
      if (phone) lines.push(`Phone: ${phone}`);

      const url = whatsappLink(lines.join("\n"));
      window.open(url, "_blank", "noopener");

      // Friendly confirmation, plus a backup link in case a pop-up blocker stopped it
      status.textContent = `Thank you, ${name.split(" ")[0]}. WhatsApp should open now. `;
      const backup = document.createElement("a");
      backup.href = url;
      backup.target = "_blank";
      backup.rel = "noopener";
      backup.textContent = "Tap here if it didn't.";
      status.append(backup);

      form.reset();
      growMessageBox();
    });
  }

  /* =======================================================
     GO
     ======================================================= */
  initNav();
  initHeroSlider();
  initMenuOrdering();
  initTestimonials();
  initSeasonalOrders();
  initContactForm();
})();
