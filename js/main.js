/* ==========================================================================
   SAI Consultora — JavaScript principal (Vanilla ES6+)
   Módulos: navegación, slider, lightbox, formulario, modales y utilidades de scroll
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

  /* Escape cierra el panel móvil. */
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;

    if (isNavOpen()) {
      closeNav({ returnFocus: true });
    }
  });

  /* ------------------------------------------------------------------------
     Estado activo de la navegación
   ------------------------------------------------------------------------ */
  const navAnchors = nav ? $$('.nav__link[href]', nav) : [];

  function setActiveNav(activeElement) {
    const candidates = navAnchors;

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
      lightboxCaption.textContent = `${item.title}, ${item.place}`;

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
    const fields = $$('.form__input, .form__textarea, .form__checkbox', contactForm);
    const status = $('#form-status');

    /* Reglas del número nacional (sin código) según el país elegido. */
    const phoneRules = {
      56: { pattern: /^[2-9]\d{8}$/, example: '9 1234 5678', message: 'Ingresa un número chileno de 9 dígitos, por ejemplo 9 1234 5678.' },
      54: { pattern: /^\d{10,11}$/, example: '11 2345 6789' },
      591: { pattern: /^\d{8}$/, example: '7123 4567' },
      55: { pattern: /^\d{10,11}$/, example: '11 91234 5678' },
      57: { pattern: /^\d{10}$/, example: '301 234 5678' },
      593: { pattern: /^\d{8,9}$/, example: '99 123 4567' },
      34: { pattern: /^[6-9]\d{8}$/, example: '612 345 678' },
      1: { pattern: /^[2-9]\d{9}$/, example: '201 555 0123' },
      52: { pattern: /^\d{10}$/, example: '55 1234 5678' },
      51: { pattern: /^\d{8,9}$/, example: '912 345 678' }
    };

    const phoneInput = $('#telefono', contactForm);
    const phoneCountry = $('#telefono-pais', contactForm);
    const messageInput = $('#mensaje', contactForm);
    const messageCounter = $('#mensaje-contador', contactForm);

    const nationalNumber = (value) => {
      const code = phoneCountry.value;
      let digits = value.replace(/\D/g, '');
      /* Si escribió o autocompletó el número con su código, se quita. */
      if (code && value.trim().startsWith('+') && digits.startsWith(code)) digits = digits.slice(code.length);
      if (code === '56' && digits.length === 11 && digits.startsWith('56')) digits = digits.slice(2);
      return digits;
    };

    const isFakeNumber = (digits) =>
      /^(\d)\1+$/.test(digits.slice(1)) || ['123456789', '987654321'].includes(digits);

    const isValidPhone = (value) => {
      if (!/^\+?[\d\s().-]+$/.test(value.trim())) return false;
      if (!phoneCountry.value) {
        return value.trim().startsWith('+') && /^\d{8,15}$/.test(value.replace(/\D/g, ''));
      }
      const digits = nationalNumber(value);
      return phoneRules[phoneCountry.value].pattern.test(digits) && !isFakeNumber(digits);
    };

    const phoneMessage = () => {
      if (!phoneCountry.value) return 'Escribe el número con su código de país, por ejemplo +44 7911 123456.';
      const rule = phoneRules[phoneCountry.value];
      return rule.message || `Ingresa un número válido para +${phoneCountry.value}, por ejemplo ${rule.example}.`;
    };

    const updateCounter = () => {
      messageCounter.textContent = `${messageInput.value.length} / 1000`;
    };
    messageInput.addEventListener('input', updateCounter);

    const updatePhoneHint = () => {
      phoneInput.placeholder = phoneCountry.value ? phoneRules[phoneCountry.value].example : '+44 7911 123456';
    };
    phoneCountry.addEventListener('change', () => {
      updatePhoneHint();
      if (phoneInput.value) validateField(phoneInput);
    });

    /* Si escriben o pegan el código en la casilla, pasa al selector y se quita de la casilla. */
    phoneInput.addEventListener('input', () => {
      const match = phoneInput.value.match(/^\s*\+\s*(591|593|34|51|52|54|55|56|57|1)\s*/);
      if (!match || !phoneCountry.value) return;
      phoneCountry.value = match[1];
      phoneInput.value = phoneInput.value.slice(match[0].length);
      updatePhoneHint();
    });
    phoneInput.addEventListener('blur', () => {
      /* Un código que no está en la lista corresponde a "Otro". */
      if (/^\s*\+\s*\d{4,}/.test(phoneInput.value)) {
        phoneCountry.value = '';
        updatePhoneHint();
      }
    });

    const validationMessages = {
      nombre: 'Ingresa tu nombre y apellido, solo letras.',
      email: 'Ingresa un correo electrónico válido.',
      asunto: 'El asunto debe tener entre 5 y 100 caracteres.',
      mensaje: 'Cuéntanos en qué podemos ayudarte (entre 10 y 1000 caracteres).',
      privacidad: 'Debe aceptar las políticas de privacidad para continuar.'
    };

    const validators = {
      nombre: (value) => value.trim().length <= 80 && /^[\p{L}\p{M}'’.-]{2,}(\s+[\p{L}\p{M}'’.-]+)*\s+[\p{L}\p{M}'’.-]{2,}$/u.test(value.trim()),
      email: (value) => value.trim().length <= 120 && !value.includes('..') && /^[^\s@,;.][^\s@,;]*@([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/.test(value.trim()),
      telefono: isValidPhone,
      asunto: (value) => value.trim().length >= 5 && value.trim().length <= 100,
      mensaje: (value) => value.trim().length >= 10 && value.length <= 1000,
      privacidad: () => document.querySelector('#contact-form input[name="privacidad"]')?.checked ?? false
    };

    const getErrorElement = (field) => document.getElementById(`${field.id}-error`);

    const validateField = (field) => {
      const validator = validators[field.name];
      const isValid = validator ? validator(field.value) : true;
      const errorElement = getErrorElement(field);

      field.setAttribute('aria-invalid', String(!isValid));

      if (errorElement) {
        errorElement.textContent = isValid ? '' : (field.name === 'telefono' ? phoneMessage() : validationMessages[field.name]);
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

    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      const results = fields.map((field) => validateField(field));
      const firstInvalidIndex = results.indexOf(false);

      if (firstInvalidIndex !== -1) {
        const firstInvalidField = fields[firstInvalidIndex];
        firstInvalidField.focus();
        if (status) status.textContent = '';
        return;
      }

      /* reCAPTCHA de Netlify: solo existe en el sitio publicado. */
      const captchaField = contactForm.elements.namedItem('g-recaptcha-response');
      const captchaError = $('#captcha-error');
      const captchaOk = !captchaField || captchaField.value !== '';

      if (captchaError) captchaError.textContent = captchaOk ? '' : 'Marca la casilla "No soy un robot" para continuar.';
      if (!captchaOk) {
        if (status) status.textContent = '';
        return;
      }

      const nameField = contactForm.elements.namedItem('nombre');
      const name = nameField ? nameField.value.trim() : '';
      const submitButton = $('button[type="submit"]', contactForm);

      if (submitButton) submitButton.disabled = true;
      if (status) status.textContent = 'Enviando…';

      /* Envío a Netlify Forms (el formulario se detecta por data-netlify).
         El teléfono se envía con su código de país. */
      const formBody = () => {
        const params = new URLSearchParams(new FormData(contactForm));
        params.set('telefono', phoneCountry.value
          ? `+${phoneCountry.value} ${nationalNumber(phoneInput.value)}`
          : `+${phoneInput.value.replace(/\D/g, '')}`);
        return params.toString();
      };
      try {
        const response = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: formBody()
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
      } catch (error) {
        if (status) {
          status.textContent = 'No pudimos enviar tu mensaje. Inténtalo nuevamente en unos minutos.';
        }
        if (submitButton) submitButton.disabled = false;
        window.grecaptcha?.reset?.();
        return;
      }

      if (submitButton) submitButton.disabled = false;

      if (status) {
        status.textContent = `✓ ¡Gracias${name ? `, ${name}` : ''}! Tu mensaje fue enviado correctamente. Te contactaremos a la brevedad.`;
      }

      contactForm.reset();
      updatePhoneHint();
      updateCounter();
      window.grecaptcha?.reset?.();

      fields.forEach((field) => {
        field.removeAttribute('aria-invalid');

        const errorElement = getErrorElement(field);
        if (errorElement) errorElement.textContent = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     Enlaces sociales sin destino disponible
   ------------------------------------------------------------------------ */
  $$('[data-social-placeholder]').forEach((link) => {
    link.addEventListener('click', (event) => event.preventDefault());
  });

  /* ------------------------------------------------------------------------
     Modal de detalle de servicios
   ------------------------------------------------------------------------ */
  const serviceModal = $('#service-modal');
  const serviceModalTitle = $('#modal-service-title');
  const serviceModalList = $('#modal-service-list');
  const serviceModalClose = $('.service-modal__close');
  const serviceCards = $$('.service-card--clickable');

  const serviceDetails = {
    ambientales: {
      title: 'Servicios Ambientales',
      items: [
        'Consultas de pertinencia ambiental',
        'Declaración de Impacto Ambiental (DIA)',
        'Evaluación de Impacto Ambiental completa',
        'Gestión RETC (Registro de Emisiones y Transferencia de Contaminantes)',
        'Gestión REP (Responsabilidad Extendida del Productor)',
        'Medición y control de emisiones atmosféricas',
        'Auditorías ambientales de cumplimiento'
      ]
    },
    sanitarios: {
      title: 'Servicios Sanitarios',
      items: [
        'Calificación industrial sanitaria',
        'Informes sanitarios para instalaciones',
        'Gestión de bodegas de sustancias y residuos peligrosos',
        'REAS (Residuos de Establecimientos de Atención de Salud)',
        'Acondicionamiento de salas de rayos X',
        'Certificación de autoclaves y esterilización'
      ]
    },
    'seguridad-laboral': {
      title: 'Implementación de Seguridad Laboral',
      items: [
        'Matriz MIPER (Matriz de Identificación de Peligros, Evaluación y control de Riesgos)',
        'Capacitaciones en seguridad y salud ocupacional',
        'Auditorías de entornos de trabajo seguros',
        'Implementación de programas de prevención de riesgos'
      ]
    },
    'permisos-municipales': {
      title: 'Permisos Municipales y Patentes Comerciales',
      items: [
        'Gestión de patente comercial provisoria',
        'Gestión de patente comercial definitiva',
        'Recepción definitiva de obras',
        'Acompañamiento en trámites ante la Dirección de Obras Municipales (DOM)',
        'Certificados de conformidad municipal'
      ]
    },
    'economia-circular': {
      title: 'Economía Circular y Sostenibilidad',
      items: [
        'Cálculo de huella de carbono organizacional',
        'Gestión de punto verde y reciclaje',
        'Retiro de residuos peligrosos con gestores autorizados',
        'Retiro de residuos no peligrosos',
        'Planes de reducción de residuos y economía circular'
      ]
    },
    capacitaciones: {
      title: 'Capacitaciones y Otros Servicios',
      items: [
        'Estudios de carga de combustible',
        'Manejo de sustancias químicas controladas',
        'Medición de ruido y vibraciones',
        'Informes de factibilidad de construcción',
        'Capacitaciones ambientales a medida'
      ]
    }
  };

  function openServiceModal(key) {
    const detail = serviceDetails[key];
    if (!detail || !serviceModal || !serviceModalTitle || !serviceModalList) return;

    serviceModalTitle.textContent = detail.title;
    serviceModalList.innerHTML = detail.items.map(item => `<li>${item}</li>`).join('');

    if (typeof serviceModal.showModal === 'function') {
      serviceModal.showModal();
    } else {
      serviceModal.setAttribute('open', '');
    }

    document.body.style.overflow = 'hidden';
    if (serviceModalClose) serviceModalClose.focus({ preventScroll: true });
  }

  function closeServiceModal() {
    if (!serviceModal) return;

    if (typeof serviceModal.close === 'function') {
      serviceModal.close();
    } else {
      serviceModal.removeAttribute('open');
    }

    document.body.style.overflow = '';
  }

  serviceCards.forEach((card) => {
    card.addEventListener('click', (event) => {
      if (event.target.closest('.service-card__link')) return;
      event.preventDefault();
      openServiceModal(card.dataset.serviceDetail);
    });

    /* Acceso por teclado: Enter o Espacio sobre la tarjeta abren el detalle. */
    card.addEventListener('keydown', (event) => {
      if (event.target !== card) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      openServiceModal(card.dataset.serviceDetail);
    });
  });

  if (serviceModalClose) {
    serviceModalClose.addEventListener('click', closeServiceModal);
  }

  if (serviceModal) {
    serviceModal.addEventListener('click', (event) => {
      if (event.target === serviceModal || event.target.classList.contains('service-modal__overlay')) closeServiceModal();
    });

    serviceModal.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeServiceModal();
    });
  }

  /* ------------------------------------------------------------------------
     Modal de políticas de privacidad
   ------------------------------------------------------------------------ */
  const privacyModal = $('#privacy-modal');
  const privacyClose = $('.privacy-modal__close');
  const privacyLink = $('.privacy-link');

  function openPrivacyModal() {
    if (!privacyModal) return;
    if (typeof privacyModal.showModal === 'function') {
      privacyModal.showModal();
    } else {
      privacyModal.setAttribute('open', '');
    }
    document.body.style.overflow = 'hidden';
    if (privacyClose) privacyClose.focus({ preventScroll: true });
  }

  function closePrivacyModal() {
    if (!privacyModal) return;
    if (typeof privacyModal.close === 'function') {
      privacyModal.close();
    } else {
      privacyModal.removeAttribute('open');
    }
    document.body.style.overflow = '';
  }

  if (privacyLink) {
    privacyLink.addEventListener('click', (event) => {
      event.preventDefault();
      openPrivacyModal();
    });
  }

  if (privacyClose) {
    privacyClose.addEventListener('click', closePrivacyModal);
  }

  if (privacyModal) {
    privacyModal.addEventListener('click', (event) => {
      if (event.target === privacyModal) closePrivacyModal();
    });

    privacyModal.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closePrivacyModal();
    });
  }

  /* ------------------------------------------------------------------------
     Cerrar modales al navegar entre páginas (limpieza de estado)
   ------------------------------------------------------------------------ */
  window.addEventListener('beforeunload', () => {
    document.body.style.overflow = '';
    if (serviceModal) serviceModal.removeAttribute('open');
    if (privacyModal) privacyModal.removeAttribute('open');
  });

  /* ------------------------------------------------------------------------
     Scroll Reveal · Aparición de elementos al hacer scroll
   ------------------------------------------------------------------------ */
  const revealElements = $$('.reveal, .reveal-inner');

  if (revealElements.length && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
      }
    );

    revealElements.forEach((el) => {
      revealObserver.observe(el);
    });
  }
})();