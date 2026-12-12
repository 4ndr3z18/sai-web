/* ==========================================================================
   SAI SpA — JavaScript principal (Vanilla ES6+)
   Módulos: navegación, slider, lightbox, formulario y utilidades de scroll
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Utilidades
  ------------------------------------------------------------------------ */
  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopQuery = window.matchMedia('(min-width: 992px)');

  const header = $('#header');
  const main = $('main');
  const footer = $('.footer');
  const backToTop = $('#back-to-top');

  /* ------------------------------------------------------------------------
     Header con sombra al hacer scroll + botón "volver arriba"
  ------------------------------------------------------------------------ */
  let scrollFrame = null;

  const updateScrollUI = () => {
    const scrollY = window.scrollY;

    if (header) {
      header.classList.toggle('header--scrolled', scrollY > 8);
    }

    if (backToTop) {
      backToTop.classList.toggle('back-to-top--visible', scrollY > 700);
    }

    scrollFrame = null;
  };

  window.addEventListener('scroll', () => {
    if (scrollFrame === null) {
      scrollFrame = window.requestAnimationFrame(updateScrollUI);
    }
  }, { passive: true });

  updateScrollUI();

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: reducedMotion.matches ? 'auto' : 'smooth'
      });
    });
  }

  /* ------------------------------------------------------------------------
     Navegación: dropdown de servicios
  ------------------------------------------------------------------------ */
  const dropdownItem = $('.nav__item--dropdown');
  const dropdownToggle = $('#services-toggle');

  function closeDropdown() {
    if (!dropdownItem || !dropdownToggle) return;

    dropdownItem.classList.remove('nav__item--open');
    dropdownToggle.setAttribute('aria-expanded', 'false');
  }

  function toggleDropdown() {
    if (!dropdownItem || !dropdownToggle) return;

    const isOpen = dropdownItem.classList.toggle('nav__item--open');
    dropdownToggle.setAttribute('aria-expanded', String(isOpen));
  }

  if (dropdownToggle && dropdownItem) {
    dropdownToggle.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleDropdown();
    });

    /* Cierra el dropdown al tabular fuera de él (escritorio). */
    dropdownItem.addEventListener('focusout', (event) => {
      if (!dropdownItem.contains(event.relatedTarget)) {
        closeDropdown();
      }
    });

    $$('.nav__dropdown-link', dropdownItem).forEach((link) => {
      link.addEventListener('click', () => {
        closeDropdown();
        setActiveNav(dropdownToggle);
        if (!desktopQuery.matches) closeNav();
      });
    });

    document.addEventListener('click', (event) => {
      if (!dropdownItem.contains(event.target)) closeDropdown();
    });
  }

  /* ------------------------------------------------------------------------
     Navegación: panel móvil
  ------------------------------------------------------------------------ */
  const nav = $('#nav');
  const burger = $('#burger');
  const burgerIcon = burger ? $('.header__burger-icon', burger) : null;
  const navOverlay = $('#nav-overlay');

  function isNavOpen() {
    return Boolean(nav && nav.classList.contains('nav--open'));
  }

  function openNav() {
    if (!nav || !burger || desktopQuery.matches) return;

    nav.classList.add('nav--open');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Cerrar menú de navegación');

    if (burgerIcon) {
      burgerIcon.classList.remove('fa-bars');
      burgerIcon.classList.add('fa-xmark');
    }

    if (navOverlay) {
      navOverlay.classList.add('nav-overlay--visible');
      navOverlay.setAttribute('aria-hidden', 'false');
    }

    document.body.style.overflow = 'hidden';
    if (main) main.inert = true;
    if (footer) footer.inert = true;

    const firstLink = $('.nav__link[href]', nav);
    if (firstLink) firstLink.focus({ preventScroll: true });
  }

  function closeNav({ returnFocus = false } = {}) {
    if (!nav || !burger) return;

    const wasOpen = isNavOpen();

    nav.classList.remove('nav--open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Abrir menú de navegación');

    if (burgerIcon) {
      burgerIcon.classList.remove('fa-xmark');
      burgerIcon.classList.add('fa-bars');
    }

    if (navOverlay) {
      navOverlay.classList.remove('nav-overlay--visible');
      navOverlay.setAttribute('aria-hidden', 'true');
    }

    document.body.style.overflow = '';
    if (main) main.inert = false;
    if (footer) footer.inert = false;

    closeDropdown();

    if (wasOpen && returnFocus && !desktopQuery.matches) {
      burger.focus({ preventScroll: true });
    }
  }

  if (burger) {
    burger.addEventListener('click', () => {
      if (isNavOpen()) {
        closeNav({ returnFocus: true });
      } else {
        openNav();
      }
    });
  }

  if (navOverlay) {
    navOverlay.addEventListener('click', () => closeNav({ returnFocus: true }));
  }

  /* Enlaces principales: cierran el panel y actualizan el estado activo. */
  $$('.nav__link[href]', nav || document).forEach((link) => {
    link.addEventListener('click', () => {
      setActiveNav(link);

      if (!desktopQuery.matches) {
        closeNav();
        focusAnchorTarget(link.getAttribute('href'));
      }
    });
  });

  /* Al pasar a escritorio se restaura el estado del panel móvil. */
  desktopQuery.addEventListener('change', (event) => {
    if (event.matches) closeNav();
  });

  /* Escape cierra primero el dropdown y luego el panel móvil. */
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;

    if (isNavOpen()) {
      if (dropdownItem && dropdownItem.classList.contains('nav__item--open')) {
        closeDropdown();

        if (dropdownToggle) dropdownToggle.focus({ preventScroll: true });
        return;
      }

      closeNav({ returnFocus: true });
    } else {
      closeDropdown();
    }
  });

  /* ------------------------------------------------------------------------
     Estado activo de la navegación
  ------------------------------------------------------------------------ */
  const navAnchors = nav ? $$('.nav__link[href]', nav) : [];

  function setActiveNav(activeElement) {
    const candidates = dropdownToggle
      ? [...navAnchors, dropdownToggle]
      : navAnchors;

    candidates.forEach((element) => {
      const isActive = element === activeElement;
      element.classList.toggle('nav__link--active', isActive);

      if (isActive) {
        element.setAttribute('aria-current', 'page');
      } else {
        element.removeAttribute('aria-current');
      }
    });
  }

  /* Mueve el foco al destino del ancla tras cerrar el menú móvil. */
  function focusAnchorTarget(href) {
    if (!href || !href.startsWith('#')) return;

    let target = null;
    try {
      target = document.querySelector(href);
    } catch (error) {
      target = null;
    }

    if (!target) return;

    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------------
     Slider principal
  ------------------------------------------------------------------------ */
  const slider = $('[data-slider]');

  if (slider) {
    const slides = $$('[data-slide]', slider);
    const dots = $$('[data-slider-dot]', slider);
    const prevButton = $('[data-slider-prev]', slider);
    const nextButton = $('[data-slider-next]', slider);
    const viewport = $('[data-slider-viewport]', slider);

    const AUTOPLAY_DELAY = 5000;

    let currentIndex = 0;
    let autoplayTimer = null;
    let paused = false;
    let pointerStartX = null;
    let pointerStartY = null;

    const setSlide = (nextIndex) => {
      if (!slides.length) return;

      currentIndex = (nextIndex + slides.length) % slides.length;

      slides.forEach((slide, index) => {
        const isActive = index === currentIndex;

        slide.classList.toggle('hero__slide--active', isActive);
        slide.setAttribute('aria-hidden', String(!isActive));

        if (isActive) {
          slide.removeAttribute('inert');
        } else {
          slide.setAttribute('inert', '');
        }
      });

      dots.forEach((dot, index) => {
        const isActive = index === currentIndex;

        dot.classList.toggle('hero__dot--active', isActive);

        if (isActive) {
          dot.setAttribute('aria-current', 'true');
        } else {
          dot.removeAttribute('aria-current');
        }
      });
    };

    const stopAutoplay = () => {
      if (autoplayTimer !== null) {
        window.clearInterval(autoplayTimer);
        autoplayTimer = null;
      }
    };

    const startAutoplay = () => {
      stopAutoplay();

      if (paused || reducedMotion.matches || slides.length < 2) return;

      autoplayTimer = window.setInterval(() => {
        setSlide(currentIndex + 1);
      }, AUTOPLAY_DELAY);
    };

    const goToSlide = (index) => {
      setSlide(index);
      if (!paused) startAutoplay();
    };

    if (prevButton) {
      prevButton.addEventListener('click', () => goToSlide(currentIndex - 1));
    }

    if (nextButton) {
      nextButton.addEventListener('click', () => goToSlide(currentIndex + 1));
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        goToSlide(Number(dot.dataset.sliderDot));
      });
    });

    /* Pausa al pasar el cursor o al enfocar un control. */
    slider.addEventListener('mouseenter', () => {
      paused = true;
      stopAutoplay();
    });

    slider.addEventListener('mouseleave', () => {
      paused = false;
      startAutoplay();
    });

    slider.addEventListener('focusin', () => {
      paused = true;
      stopAutoplay();
    });

    slider.addEventListener('focusout', (event) => {
      if (!slider.contains(event.relatedTarget)) {
        paused = false;
        startAutoplay();
      }
    });

    /* Navegación con teclado. */
    slider.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goToSlide(currentIndex - 1);
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        goToSlide(currentIndex + 1);
      }
    });

    /* Gestos de deslizamiento en pantallas táctiles. */
    if (viewport) {
      viewport.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;

        pointerStartX = event.clientX;
        pointerStartY = event.clientY;
      });

      viewport.addEventListener('pointerup', (event) => {
        if (pointerStartX === null || pointerStartY === null) return;

        const deltaX = event.clientX - pointerStartX;
        const deltaY = event.clientY - pointerStartY;

        pointerStartX = null;
        pointerStartY = null;

        if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
          goToSlide(currentIndex + (deltaX < 0 ? 1 : -1));
        }
      });

      viewport.addEventListener('pointercancel', () => {
        pointerStartX = null;
        pointerStartY = null;
      });
    }

    /* Detiene el autoplay cuando la pestaña no está visible. */
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopAutoplay();
      } else if (!paused) {
        startAutoplay();
      }
    });

    /* Respeta los cambios de preferencia de movimiento. */
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) {
        stopAutoplay();
      } else if (!paused) {
        startAutoplay();
      }
    });

    setSlide(0);
    startAutoplay();
  }

  /* ------------------------------------------------------------------------
     Lightbox de la galería de fauna
  ------------------------------------------------------------------------ */
  const lightbox = $('#lightbox');
  const lightboxImage = $('#lightbox-image');
  const lightboxCaption = $('#lightbox-caption');
  const lightboxClose = $('[data-lightbox-close]');
  const lightboxPrev = $('[data-lightbox-prev]');
  const lightboxNext = $('[data-lightbox-next]');
  const lightboxTriggers = $$('[data-lightbox]');

  if (lightbox && lightboxImage && lightboxCaption && lightboxTriggers.length) {
    const items = lightboxTriggers.map((trigger, index) => {
      trigger.dataset.lightboxIndex = String(index);

      const image = $('img', trigger);

      return {
        trigger,
        full: trigger.dataset.full || (image ? image.src : ''),
        title: trigger.dataset.title || 'Fauna chilena',
        place: trigger.dataset.place || '',
        alt: image ? image.alt : (trigger.dataset.title || '')
      };
    });

    let currentItem = 0;
    let lastTrigger = null;

    const preloadNeighbours = () => {
      [currentItem + 1, currentItem - 1].forEach((index) => {
        const item = items[(index + items.length) % items.length];
        if (!item) return;

        const preload = new Image();
        preload.src = item.full;
      });
    };

    const renderLightbox = (index) => {
      currentItem = (index + items.length) % items.length;
      const item = items[currentItem];

      lightboxImage.src = item.full;
      lightboxImage.alt = item.alt;
      lightboxCaption.textContent = `${item.title} — ${item.place}`;

      preloadNeighbours();
    };

    const openLightbox = (index, trigger) => {
      lastTrigger = trigger;
      renderLightbox(index);

      if (typeof lightbox.showModal === 'function') {
        if (!lightbox.open) lightbox.showModal();
      } else {
        lightbox.setAttribute('open', '');
      }

      document.body.style.overflow = 'hidden';

      if (lightboxClose) lightboxClose.focus({ preventScroll: true });
    };

    const restorePage = () => {
      document.body.style.overflow = '';

      if (lastTrigger) {
        lastTrigger.focus({ preventScroll: true });
        lastTrigger = null;
      }
    };

    const closeLightbox = () => {
      if (typeof lightbox.close === 'function') {
        if (lightbox.open) lightbox.close();
      } else {
        lightbox.removeAttribute('open');
        restorePage();
      }
    };

    lightbox.addEventListener('close', restorePage);

    if (lightboxClose) {
      lightboxClose.addEventListener('click', closeLightbox);
    }

    if (lightboxPrev) {
      lightboxPrev.addEventListener('click', () => renderLightbox(currentItem - 1));
    }

    if (lightboxNext) {
      lightboxNext.addEventListener('click', () => renderLightbox(currentItem + 1));
    }

    /* Clic sobre el fondo (fuera de la fotografía) para cerrar. */
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) closeLightbox();
    });

    /* Navegación con flechas del teclado. */
    lightbox.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        renderLightbox(currentItem - 1);
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        renderLightbox(currentItem + 1);
      }
    });

    items.forEach((item, index) => {
      item.trigger.addEventListener('click', () => openLightbox(index, item.trigger));
    });
  }

  /* ------------------------------------------------------------------------
     Formulario de contacto
     Validación propia, mensajes accesibles y confirmación visual.
  ------------------------------------------------------------------------ */
  const contactForm = $('#contact-form');

  if (contactForm) {
    const fields = $$('.form__input, .form__textarea', contactForm);
    const status = $('#form-status');
    const submitButton = contactForm.querySelector('.contact__submit');
    const submitButtonHTML = submitButton ? submitButton.innerHTML : '';

    const validationMessages = {
      nombre: 'Ingresa tu nombre completo.',
      email: 'Ingresa un correo electrónico válido.',
      telefono: 'Ingresa un teléfono válido (entre 8 y 13 dígitos).',
      asunto: 'Ingresa el asunto de tu mensaje.',
      mensaje: 'Cuéntanos brevemente en qué podemos ayudarte (mínimo 10 caracteres).'
    };

    const validators = {
      nombre: (value) => value.trim().length >= 3,
      email: (value) => /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(value.trim()),
      telefono: (value) => /^\+?\d{8,13}$/.test(value.replace(/[\s().-]/g, '')),
      asunto: (value) => value.trim().length >= 3,
      mensaje: (value) => value.trim().length >= 10
    };

    const getErrorElement = (field) => document.getElementById(`${field.id}-error`);

    const validateField = (field) => {
      const validator = validators[field.name];
      const isValid = validator ? validator(field.value) : true;
      const errorElement = getErrorElement(field);

      field.setAttribute('aria-invalid', String(!isValid));

      if (errorElement) {
        errorElement.textContent = isValid ? '' : validationMessages[field.name];
      }

      return isValid;
    };

    fields.forEach((field) => {
      field.addEventListener('blur', () => validateField(field));

      field.addEventListener('input', () => {
        if (status && status.textContent) status.textContent = '';

        if (field.getAttribute('aria-invalid') === 'true') {
          const validator = validators[field.name];
          if (validator && validator(field.value)) validateField(field);
        }
      });
    });

    /* Precarga el asunto al pulsar "Ver más" en una tarjeta de servicio. */
    $$('[data-service]').forEach((link) => {
      link.addEventListener('click', () => {
        const subjectField = contactForm.elements.namedItem('asunto');

        if (!subjectField) return;

        subjectField.value = link.dataset.service;
        subjectField.removeAttribute('aria-invalid');

        const errorElement = getErrorElement(subjectField);
        if (errorElement) errorElement.textContent = '';
        if (status) status.textContent = '';
      });
    });

    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();

      const results = fields.map((field) => validateField(field));
      const firstInvalidIndex = results.indexOf(false);

      if (firstInvalidIndex !== -1) {
        const firstInvalidField = fields[firstInvalidIndex];
        firstInvalidField.focus();
        if (status) status.textContent = '';
        return;
      }

      const nameField = contactForm.elements.namedItem('nombre');
      const name = nameField ? nameField.value.trim() : '';

      /* Estado de envío */
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.innerHTML = 'Enviando… <i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i>';
      }
      if (status) status.textContent = '';

      const formData = new FormData(contactForm);

      fetch('/', {
        method: 'POST',
        body: formData,
        headers: { 'Accept': 'application/json' }
      })
        .then((response) => {
          if (response.ok) {
            if (status) {
              status.textContent = `✓ ¡Gracias${name ? `, ${name}` : ''}! Tu mensaje fue enviado correctamente. Te contactaremos a la brevedad.`;
            }
            contactForm.reset();
            fields.forEach((field) => {
              field.removeAttribute('aria-invalid');
              const errorElement = getErrorElement(field);
              if (errorElement) errorElement.textContent = '';
            });
          } else {
            throw new Error('Error al enviar el mensaje');
          }
        })
        .catch(() => {
          if (status) {
            status.textContent = '✗ Hubo un error al enviar tu mensaje. Inténtalo de nuevo o escríbenos por WhatsApp.';
          }
        })
        .finally(() => {
          if (submitButton) {
            submitButton.disabled = false;
            submitButton.innerHTML = submitButtonHTML;
          }
        });
    });
  }

  /* ------------------------------------------------------------------------
     Enlaces sociales sin destino disponible
  ------------------------------------------------------------------------ */
  $$('[data-social-placeholder]').forEach((link) => {
    link.addEventListener('click', (event) => event.preventDefault());
  });
})();
