const appRoot = document.getElementById("app-root");

let activeKuralIndex = 0;
let activeSlideIndex = 0;
let slideInterval = null;

function renderApp() {
  const hash = window.location.hash.slice(1) || "/";
  const data = window.getData();
  const lang = window.getLang();
  
  if (slideInterval) {
    clearInterval(slideInterval);
    slideInterval = null;
  }
  
  appRoot.innerHTML = "";
  
  // Update active nav tab
  const navLinks = document.querySelectorAll("#top-nav a");
  navLinks.forEach(link => {
    link.classList.remove("active");
    const navType = link.getAttribute("data-nav");
    if ((hash === "book" || hash.startsWith("service/")) && navType === "book") {
      link.classList.add("active");
    } else if (!(hash === "book" || hash.startsWith("service/")) && navType === "home") {
      link.classList.add("active");
    }
  });
  
  if (hash === "/" || hash === "home") {
    renderHome(data, lang);
  } else if (hash === "book") {
    renderBookMySlot(data, lang);
  } else if (hash.startsWith("service/")) {
    const serviceId = hash.split("/")[1];
    const service = (data.bookingServices || []).find(s => s.id === serviceId);
    if (service) {
      renderServiceDetail(service, lang);
    } else {
      window.location.hash = "book";
    }
  } else if (hash.startsWith("category/")) {
    const catId = hash.split("/")[1];
    const category = data.categories.find(c => c.id === catId);
    const topics = data.topics.filter(t => t.categoryId === catId);
    if (category) {
      renderCategory(category, topics, lang);
    } else {
      window.location.hash = "/";
    }
  }
}

function renderHome(data, lang) {
  const kurals = data.thirukkurals || [];
  const slides = data.gallerySlides || [];
  const categories = data.categories || [];
  
  // 1. Full-Screen Edge-to-Edge Hero Slider (Under NammaVivasayee Header)
  if (slides.length > 0) {
    const sliderContainer = document.createElement("div");
    sliderContainer.className = "fullscreen-hero-slider";
    
    sliderContainer.innerHTML = `
      <div class="slider-badge-floating">
        <span class="live-pulse"></span>
        <span>🌾 ${lang === 'ta' ? 'விவசாயக் களக்காட்சிகள்' : 'Agriculture Spotlight'}</span>
      </div>
      
      <div class="slider-track-container" id="slider-track">
        ${slides.map((slide, idx) => {
          const sData = slide[lang] || slide.en;
          return `
            <div class="hero-slide-item ${idx === 0 ? 'active' : ''}" data-index="${idx}">
              <img src="${slide.image}" alt="${sData.title}" class="hero-slide-img" onerror="this.src='images/farming.webp'" />
              <div class="hero-slide-overlay">
                <div class="hero-slide-content">
                  <span class="hero-slide-tag">${slide.tag}</span>
                  <h3 class="hero-slide-title">${sData.title}</h3>
                  <p class="hero-slide-sub">${sData.sub}</p>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      
      <button class="hero-nav-btn prev" id="slider-prev" aria-label="Previous slide">&#10094;</button>
      <button class="hero-nav-btn next" id="slider-next" aria-label="Next slide">&#10095;</button>
      
      <div class="hero-slider-indicators" id="slider-dots">
        ${slides.map((_, idx) => `<span class="hero-dot ${idx === 0 ? 'active' : ''}" data-index="${idx}"></span>`).join('')}
      </div>
    `;

    appRoot.appendChild(sliderContainer);

    function showSlide(index) {
      activeSlideIndex = (index + slides.length) % slides.length;
      const slideElements = sliderContainer.querySelectorAll(".hero-slide-item");
      const dotElements = sliderContainer.querySelectorAll(".hero-dot");
      
      slideElements.forEach((el, i) => {
        el.classList.toggle("active", i === activeSlideIndex);
      });
      dotElements.forEach((dot, i) => {
        dot.classList.toggle("active", i === activeSlideIndex);
      });
    }

    sliderContainer.querySelector("#slider-prev").addEventListener("click", () => {
      showSlide(activeSlideIndex - 1);
      resetSliderTimer();
    });

    sliderContainer.querySelector("#slider-next").addEventListener("click", () => {
      showSlide(activeSlideIndex + 1);
      resetSliderTimer();
    });

    sliderContainer.querySelectorAll(".hero-dot").forEach(dot => {
      dot.addEventListener("click", (e) => {
        const idx = parseInt(e.target.dataset.index);
        showSlide(idx);
        resetSliderTimer();
      });
    });

    // Touch Swipe Support for Hero Slider
    let startX = 0;
    sliderContainer.addEventListener("touchstart", (e) => {
      startX = e.changedTouches[0].screenX;
    }, { passive: true });

    sliderContainer.addEventListener("touchend", (e) => {
      const endX = e.changedTouches[0].screenX;
      if (startX - endX > 45) {
        showSlide(activeSlideIndex + 1);
        resetSliderTimer();
      } else if (endX - startX > 45) {
        showSlide(activeSlideIndex - 1);
        resetSliderTimer();
      }
    }, { passive: true });

    function startSliderTimer() {
      slideInterval = setInterval(() => {
        showSlide(activeSlideIndex + 1);
      }, 4000);
    }

    function resetSliderTimer() {
      if (slideInterval) clearInterval(slideInterval);
      startSliderTimer();
    }

    startSliderTimer();

    sliderContainer.addEventListener("mouseenter", () => {
      if (slideInterval) clearInterval(slideInterval);
    });
    sliderContainer.addEventListener("mouseleave", () => {
      startSliderTimer();
    });
  }

  // 1.5 Infinite Smooth Scrolling Agri Marquee Ribbon
  const marqueeContainer = document.createElement("div");
  marqueeContainer.className = "agri-marquee-ribbon";
  
  const marqueeItems = categories.slice(0, 12);
  const marqueeCardsHtml = marqueeItems.map(cat => {
    const cData = cat[lang] || cat.en;
    return `
      <a href="#category/${cat.id}" class="marquee-chip-card">
        <div class="marquee-chip-thumb-wrapper">
          <img src="${cat.image}" alt="${cData.title}" class="marquee-chip-img" onerror="this.src='images/farming.webp'" />
        </div>
        <span class="marquee-chip-title">${cData.title}</span>
      </a>
    `;
  }).join('');

  marqueeContainer.innerHTML = `
    <div class="marquee-badge-label">
      <span class="marquee-pulse-dot"></span>
      <span>${lang === 'ta' ? 'விரைவு வழி' : 'Quick Explore'}</span>
    </div>
    <div class="marquee-viewport">
      <div class="marquee-track">
        ${marqueeCardsHtml}
        ${marqueeCardsHtml}
      </div>
    </div>
  `;
  appRoot.appendChild(marqueeContainer);

  // Inner container for rest of page content
  const pageContent = document.createElement("div");
  pageContent.className = "main-content-container";

  // Horizontal divider after Image Slider & Marquee
  const topDivider = document.createElement("div");
  topDivider.className = "custom-horizontal-divider";
  topDivider.innerHTML = `
    <span class="divider-line"></span>
    <span class="divider-icon">🌾</span>
    <span class="divider-line"></span>
  `;
  pageContent.appendChild(topDivider);

  // 2. Thirukkural Section (உழவு அதிகாரம்)
  if (kurals.length > 0) {
    const k = kurals[0];
    const kuralCard = document.createElement("div");
    kuralCard.className = "kural-card";
    
    const kuralTitle = lang === 'ta' ? '📜 திருக்குறள் (உழவு அதிகாரம்)' : '📜 Thirukkural on Agriculture';
    const porulLabel = lang === 'ta' ? 'பொருள் விளக்கம்' : 'Meaning';
    const readMoreText = lang === 'ta' ? 'பொருள் அறிய (Read More) ▾' : 'Read Meaning ▾';
    const readLessText = lang === 'ta' ? 'விளக்கத்தை மறை (Show Less) ▴' : 'Hide Meaning ▴';
    const meaningText = lang === 'ta' ? k.ta.porul : k.en.meaning;
    
    const verseHtml = lang === 'ta' 
      ? `<div class="kural-verse">
           <div class="kural-line">${k.ta.line1}</div>
           <div class="kural-line">${k.ta.line2}</div>
         </div>`
      : `<div class="kural-verse">
           <div class="kural-line">"${k.en.verse}"</div>
         </div>`;

    kuralCard.innerHTML = `
      <div class="kural-header">
        <span class="kural-badge">${kuralTitle}</span>
        <span class="kural-number">குறள் ${k.kuralNo}</span>
      </div>
      ${verseHtml}
      <button class="kural-readmore-btn" id="kural-readmore-btn">
        <span class="readmore-label">${readMoreText}</span>
      </button>
      <div class="kural-porul-box" id="kural-porul-box" style="display: none;">
        <div class="kural-porul"><b>${porulLabel}:</b> ${meaningText}</div>
      </div>
    `;

    const readMoreBtn = kuralCard.querySelector("#kural-readmore-btn");
    const porulBox = kuralCard.querySelector("#kural-porul-box");
    const labelSpan = kuralCard.querySelector(".readmore-label");
    
    if (readMoreBtn && porulBox) {
      readMoreBtn.addEventListener("click", () => {
        const isHidden = porulBox.style.display === "none";
        porulBox.style.display = isHidden ? "block" : "none";
        labelSpan.textContent = isHidden ? readLessText : readMoreText;
        readMoreBtn.classList.toggle("active", isHidden);
      });
    }

    pageContent.appendChild(kuralCard);

    // Horizontal divider after Thirukkural
    const middleDivider = document.createElement("div");
    middleDivider.className = "custom-horizontal-divider";
    middleDivider.innerHTML = `
      <span class="divider-line"></span>
      <span class="divider-icon">🌱</span>
      <span class="divider-line"></span>
    `;
    pageContent.appendChild(middleDivider);
  }

  // 3. Category Rows Section (One category per row - cleanly stacked)
  const sectionHeading = document.createElement("div");
  sectionHeading.className = "section-header-title";
  sectionHeading.innerHTML = `
    <div class="section-title-wrapper">
      <span class="section-icon-badge">🚜</span>
      <h3>${lang === 'ta' ? 'விவசாயப் பிரிவுகள் & வழிகாட்டிகள்' : 'Agriculture Categories & Guides'}</h3>
    </div>
    <span class="section-badge-count">${categories.length} ${lang === 'ta' ? 'பிரிவுகள்' : 'Categories'}</span>
  `;
  pageContent.appendChild(sectionHeading);

  const rowList = document.createElement("div");
  rowList.className = "category-horizontal-list";
  
  categories.forEach((cat, index) => {
    const cData = cat[lang] || cat.en;
    const catTopics = data.topics.filter(t => t.categoryId === cat.id);
    const topicsCountText = lang === 'ta' ? `${catTopics.length} தலைப்புகள்` : `${catTopics.length} Topics`;
    const moreBtnText = lang === 'ta' ? 'மேலும் பார்க்க ➔' : 'View Details ➔';
    
    const card = document.createElement("div");
    card.className = "category-row-card";
    card.style.animationDelay = `${index * 0.05}s`;
    
    card.innerHTML = `
      <div class="row-card-img-wrapper">
        <img src="${cat.image}" alt="${cData.title}" class="row-card-img" onerror="this.src='images/farming.webp'" />
      </div>
      <div class="row-card-content">
        <h4 class="row-card-title">${cData.title}</h4>
        <span class="topic-count-pill">${topicsCountText}</span>
        <p class="row-card-desc">${cData.description || ''}</p>
        <div class="row-card-action">
          <a href="#category/${cat.id}" class="row-more-btn">
            <span>${moreBtnText}</span>
          </a>
        </div>
      </div>
    `;

    card.addEventListener("click", (e) => {
      if (!e.target.closest(".row-more-btn")) {
        window.location.hash = `category/${cat.id}`;
      }
    });

    rowList.appendChild(card);
  });
  
  pageContent.appendChild(rowList);
  appRoot.appendChild(pageContent);
}

function renderCategory(category, topics, lang) {
  const cData = category[lang] || category.en;
  
  const container = document.createElement("div");
  container.className = "main-content-container";

  const header = document.createElement("div");
  header.className = "page-header";
  header.innerHTML = `
    <button class="back-btn" onclick="window.location.hash='/'">&#8592;</button>
    <div class="category-img-wrapper header-icon">
      <img src="${category.image}" alt="${cData.title}" class="category-img" onerror="this.src='images/farming.webp'" />
    </div>
    <div>
      <h2>${cData.title}</h2>
      <p style="font-size:0.85rem; color:#555; margin-top:2px;">${cData.description || ''}</p>
    </div>
  `;
  container.appendChild(header);
  
  const topicList = document.createElement("div");
  topicList.className = "topic-list";
  
  topics.forEach((topic, idx) => {
    const tData = topic[lang] || topic.en;
    const card = document.createElement("div");
    card.className = "topic-card";
    
    const isFirst = idx === 0;

    card.innerHTML = `
      <div class="topic-header">
        <div class="topic-title-flex">
          <span class="topic-num-badge">${idx + 1}</span>
          <h3>${tData.title}</h3>
        </div>
        <span class="expand-icon ${isFirst ? 'active' : ''}">${isFirst ? '−' : '+'}</span>
      </div>
      <div class="topic-content ${isFirst ? 'active' : ''}">${tData.content}</div>
    `;
    
    card.addEventListener("click", () => {
      const content = card.querySelector(".topic-content");
      const icon = card.querySelector(".expand-icon");
      const isActive = content.classList.toggle("active");
      if (icon) {
        icon.textContent = isActive ? "−" : "+";
        icon.classList.toggle("active", isActive);
      }
    });
    
    topicList.appendChild(card);
  });
  
  if (topics.length === 0) {
    topicList.innerHTML = `<p style="text-align:center; padding: 2rem; color: #777;">${lang === 'ta' ? 'தகவல் விரைவில் சேர்க்கப்படும்...' : 'Content coming soon...'}</p>`;
  }
  
  container.appendChild(topicList);
  appRoot.appendChild(container);
}

function renderBookMySlot(data, lang) {
  const services = data.bookingServices || [];
  
  const container = document.createElement("div");
  container.className = "main-content-container bms-content-container";

  // Page header
  const header = document.createElement("div");
  header.className = "page-header";
  header.innerHTML = `
    <button class="back-btn" onclick="window.location.hash='/'">&#8592;</button>
    <div class="book-header-icon-wrapper">
      <span class="book-header-emoji">🚜</span>
    </div>
    <div>
      <h2>${lang === 'ta' ? 'BOOK MY SLOT - உழவர் சேவை & உபகரண முன்பதிவு' : 'BOOK MY SLOT - Farmer Service & Equipment Hub'}</h2>
      <p style="font-size:0.84rem; color:#476550; margin-top:2px;">${lang === 'ta' ? 'வேளாண் உபகரண வாடகை, பாசனம், ட்ரோன் தெளிப்பு, பயிர் போக்குவரத்து, வல்லுநர் ஆலோசனை, பரிசோதனை & அறுவடை பின்செய் சேவைகள்' : 'Equipment rentals, irrigation, drone spraying, transport logistics, expert advisories, labs & post-harvest processing'}</p>
    </div>
  `;
  container.appendChild(header);

  // Quick stats banner
  const totalProducts = services.reduce((sum, s) => {
    const pList = s.products || BMS_FALLBACK_PRODUCTS[s.id] || [];
    return sum + pList.length;
  }, 0);

  const infoBanner = document.createElement("div");
  infoBanner.className = "book-info-banner";
  infoBanner.innerHTML = `
    <div class="book-info-item">
      <span class="book-info-number">${services.length}</span>
      <span class="book-info-label">${lang === 'ta' ? 'முக்கிய பிரிவுகள்' : 'Categories'}</span>
    </div>
    <div class="book-info-divider"></div>
    <div class="book-info-item">
      <span class="book-info-number">${totalProducts}</span>
      <span class="book-info-label">${lang === 'ta' ? 'உபகரணங்கள் / சேவைகள்' : 'Services & Equipment'}</span>
    </div>
    <div class="book-info-divider"></div>
    <div class="book-info-item">
      <span class="book-info-number">🛡️</span>
      <span class="book-info-label">${lang === 'ta' ? 'உறுதி செய்யப்பட்டவை' : 'Verified Hubs'}</span>
    </div>
  `;
  container.appendChild(infoBanner);

  // Search & Filter bar for categories
  const searchBar = document.createElement("div");
  searchBar.className = "bms-category-search-bar";
  searchBar.innerHTML = `
    <div class="bms-search-input-wrap">
      <span class="bms-search-icon">🔍</span>
      <input type="search" id="bms-cat-search" class="bms-search-box" placeholder="${lang === 'ta' ? 'பிரிவுகள், பாசனம், ட்ரோன், போக்குவரத்து, ஆலோசனை தேடுங்கள்...' : 'Search categories, irrigation, drones, transport, testing...'}" />
    </div>
  `;
  container.appendChild(searchBar);

  // Divider
  const divider = document.createElement("div");
  divider.className = "custom-horizontal-divider";
  divider.innerHTML = `
    <span class="divider-line"></span>
    <span class="divider-icon">🌾</span>
    <span class="divider-line"></span>
  `;
  container.appendChild(divider);

  // Service cards grid
  const grid = document.createElement("div");
  grid.className = "book-service-grid";
  grid.id = "book-service-grid";

  function populateCategories(filterText = "") {
    grid.innerHTML = "";
    const term = filterText.toLowerCase().trim();
    let count = 0;

    services.forEach((service, index) => {
      const sData = service[lang] || service.en;
      const prodList = service.products || BMS_FALLBACK_PRODUCTS[service.id] || [];
      const prodCount = prodList.length;

      const matches = !term ||
        sData.title.toLowerCase().includes(term) ||
        sData.description.toLowerCase().includes(term) ||
        (service.id || "").toLowerCase().includes(term);

      if (!matches) return;
      count++;

      const card = document.createElement("div");
      card.className = "book-service-card";
      card.style.animationDelay = `${index * 0.04}s`;

      card.innerHTML = `
        <div class="book-card-icon-wrapper">
          <img src="${service.image}" alt="${sData.title}" class="book-card-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
          <span class="book-card-emoji-fallback" style="display:none;">${service.icon}</span>
          <span class="book-card-icon-overlay">${service.icon}</span>
        </div>
        <div class="book-card-body">
          <h4 class="book-card-title">${sData.title}</h4>
          <p class="book-card-desc">${sData.description}</p>
          <div class="book-card-footer">
            <span class="book-card-count">
              <strong style="color:var(--spring-green-dark, #009E4F); font-size:0.95rem;">${prodCount}</strong> ${lang === 'ta' ? 'கிடைக்கும் சேவைகள்' : 'Verified Services'}
            </span>
            <span class="book-card-arrow">➔</span>
          </div>
        </div>
      `;

      card.addEventListener("click", () => {
        window.location.hash = `service/${service.id}`;
      });

      grid.appendChild(card);
    });

    if (count === 0) {
      grid.innerHTML = `
        <div class="bms-empty-box" style="grid-column: 1 / -1; text-align: center; padding: 2.5rem; background: #fff; border-radius: 12px; border: 1px dashed #bce3c8;">
          <p style="font-size: 1.1rem; color: #4b6354; font-weight: 600;">${lang === 'ta' ? 'பொருத்தமான பிரிவு எதுவும் கிடைக்கவில்லை.' : 'No matching categories found.'}</p>
          <button type="button" class="bms-slot-btn" style="margin-top: 10px;" onclick="document.getElementById('bms-cat-search').value=''; document.getElementById('bms-cat-search').dispatchEvent(new Event('input'));">
            ${lang === 'ta' ? 'அனைத்து பிரிவுகளையும் காட்டு' : 'Show All Categories'}
          </button>
        </div>
      `;
    }
  }

  populateCategories("");
  container.appendChild(grid);

  // Search input listener
  setTimeout(() => {
    const input = document.getElementById("bms-cat-search");
    if (input) {
      input.addEventListener("input", (e) => {
        populateCategories(e.target.value);
      });
    }
  }, 10);

  // Helpful note at bottom
  const note = document.createElement("div");
  note.className = "book-footer-note";
  note.innerHTML = `
    <span class="note-icon">💡</span>
    <span>${lang === 'ta' 
      ? 'குறிப்பு: மேலே உள்ள ஒவ்வொரு பிரிவையும் தட்டி சரிபார்க்கப்பட்ட வழங்குநர்கள், உபகரணங்கள் மற்றும் கட்டணங்களை பார்த்து அதிகாரப்பூர்வ முன்பதிவு செய்யுங்கள்.' 
      : 'Tip: Tap any category above to view verified providers, pricing, coverage areas, and submit an official Request for Slot.'}</span>
  `;
  container.appendChild(note);

  appRoot.appendChild(container);
}

const BMS_FALLBACK_PRODUCTS = {
  "expert-services": [
    {
      "id": "agronomist-consultation",
      "title": "Senior Agronomist Field Visit & Crop Plan Advisory",
      "titleTa": "மூத்த வேளாண் விஞ்ஞானி நேரடி பண்ணை ஆலோசனை",
      "image": "vivasayam/images/products/agronomist-consultation.jpg",
      "description": "Comprehensive on-farm diagnostic inspection by qualified agronomists, complete with personalized crop health and yield enhancement plan.",
      "descriptionTa": "முதுநிலை வேளாண் விஞ்ஞானி உங்கள் வயலுக்கு நேரடியாக வந்து ஆய்வு செய்து அதிக மகசூலுக்கான முழுமையான வழிகாட்டுதல் வழங்கும் சேவை.",
      "specifications": "Complete soil-water-crop audit, customized crop calendar, pest & disease forecasting, input cost optimization plan.",
      "specificationsTa": "மண்-நீர்-பயிர் முழு தணிக்கை, பருவ கால அட்டவணை, பூச்சி நோய் முன்கணிப்பு, சாகுபடி செலவு குறைப்பு திட்டம்.",
      "optionType": "Service",
      "price": "₹1,500",
      "priceUnit": "per field visit (Online Meet: ₹350)",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Single Field Visit or Online Meet",
      "availability": "Available",
      "bookingRequirements": "Online consultations available via Google Meet. Physical visits scheduled within 48 hours.",
      "bookingRequirementsTa": "கூகுள் மீட் மூலம் ஆன்லைன் ஆலோசனையும் உண்டு. நேரடி வயல்வெளி வருகை 48 மணி நேரத்தில் ஒருங்கிணைக்கப்படும்.",
      "providerName": "Namma Vivasayee Senior Agronomy Panel",
      "providerInfo": "Retired TNAU Professors & Certified Crop Advisors",
      "serviceLocations": [
        "Thanjavur",
        "Madurai",
        "Coimbatore",
        "Salem",
        "Tiruchirappalli",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "crop-disease-diagnosis",
      "title": "Plant Pathology & Viral/Fungal Disease Diagnostic Service",
      "titleTa": "பயிர் நோய் கண்டறிதல் & உடனடி தீர்வு வழிகாட்டுதல்",
      "image": "vivasayam/images/products/crop-disease-diagnosis.jpg",
      "description": "Rapid scientific diagnosis of yellowing, wilting, blight, spots, and viral stunted growth with specific, low-toxicity curative sprays.",
      "descriptionTa": "பயிர்களில் தோன்றும் இலைக்கருகல், வாடல் நோய், மஞ்சள் தேமல் மற்றும் பூஞ்சான நோய்களை துல்லியமாக கண்டறிந்து தீர்வு காணுதல்.",
      "specifications": "Microscopic pathogen inspection, root and leaf symptom pathology check, emergency curative prescription.",
      "specificationsTa": "நுண்ணோக்கி வழி நோய்க்கிருமி ஆய்வு, வேர் மற்றும் இலை அறிகுறி சோதனை, உடனடி நிவாரண மருந்து பரிந்துரை.",
      "optionType": "Service",
      "price": "₹500",
      "priceUnit": "per diagnostic session",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Diagnosis Session",
      "availability": "Available",
      "bookingRequirements": "Farmers can bring plant samples or send high-resolution photos for immediate advice.",
      "bookingRequirementsTa": "பயிர் மாதிரிகளை கொண்டு வரலாம் அல்லது புகைப்படங்களை அனுப்பி உடனடி ஆலோசனை பெறலாம்.",
      "providerName": "CropDoc Pathology Cell",
      "providerInfo": "Certified Plant Pathologists & Protection Specialists",
      "serviceLocations": [
        "Villupuram",
        "Krishnagiri",
        "Theni",
        "Erode",
        "Dharmapuri",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "pest-mgmt-consultation",
      "title": "Integrated Pest Management (IPM) & Biological Control Advisory",
      "titleTa": "ஒருங்கிணைந்த பூச்சி மேலாண்மை (IPM) ஆலோசனை",
      "image": "vivasayam/images/products/pest-mgmt-consultation.jpg",
      "description": "Eco-friendly management of stem borers, fall armyworm, thrips, and aphids using biological controls, traps, and bio-pesticides.",
      "descriptionTa": "தண்டு துளைப்பான், படைப்புழு, அசுவினி மற்றும் இலைப்பேன் போன்ற பூச்சிகளை இயற்கை மற்றும் உயிரியல் முறையில் கட்டுப்படுத்தும் வழிகாட்டுதல்.",
      "specifications": "Pheromone trap placement blueprint, predator/parasitoid release timetable, minimum residue pesticide selection.",
      "specificationsTa": "இனக்கவர்ச்சி பொறி அமைத்தல், நன்மை செய்யும் பூச்சிகளை பெருக்குதல், நச்சுத்தன்மை குறைந்த மருந்துகள் தேர்வு.",
      "optionType": "Service",
      "price": "₹600",
      "priceUnit": "per acre consultation",
      "pricePerDay": "",
      "pricePerAcre": "₹600 / acre",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Consultation Session",
      "availability": "Available",
      "bookingRequirements": "Helps reduce chemical pesticide expenses by up to 45%.",
      "bookingRequirementsTa": "ரசாயன பூச்சிக்கொல்லி செலவை 45% வரை குறைக்க உதவுகிறது.",
      "providerName": "EcoAgri Pest Management Centre",
      "providerInfo": "Registered Entomologists & IPM Specialists",
      "serviceLocations": [
        "Thanjavur",
        "Tiruvarur",
        "Coimbatore",
        "Salem",
        "Dindigul",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "soil-fertility-consultation",
      "title": "Soil Fertility & Nutrient Balance Prescription",
      "titleTa": "மண் வள மேலாண்மை & சமச்சீர் ஊட்டச்சத்து பரிந்துரை",
      "image": "vivasayam/images/products/soil-fertility-consultation.jpg",
      "description": "Scientific interpretation of soil test reports to formulate targeted base, top-dressing, and micronutrient schedules for your soil type.",
      "descriptionTa": "மண் பரிசோதனை அறிக்கையின் அடிப்படையில் உங்கள் நிலத்தின் சத்து பற்றாக்குறையை போக்க சமச்சீர் உர அட்டவணை தயாரிக்கும் சேவை.",
      "specifications": "Soil pH correction roadmap, primary and secondary nutrient ratio balancing, organic carbon rejuvenation strategy.",
      "specificationsTa": "மண் கார-அமிலத்தன்மை சீரமைப்பு, முதன்மை மற்றும் நுண்ணூட்ட சத்து சமநிலை, கரிம கரிமச்சத்து மேம்பாடு.",
      "optionType": "Service",
      "price": "₹750",
      "priceUnit": "per soil report consultation",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Complete Soil Balance Prescription",
      "availability": "Available",
      "bookingRequirements": "Please keep your recent soil test report ready. Online or clinic consultation.",
      "bookingRequirementsTa": "சமீபத்திய மண் பரிசோதனை அறிக்கையுடன் கலந்து கொள்ளவும். ஆன்லைன் வழியாகவும் பெறலாம்.",
      "providerName": "Tamil Nadu Soil Health Council",
      "providerInfo": "Senior Soil Chemists & Agronomists",
      "serviceLocations": [
        "Madurai",
        "Tirunelveli",
        "Theni",
        "Virudhunagar",
        "Karur",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "organic-farming-guidance",
      "title": "Organic Certification (NPOP/PGS) & Bio-Input Formulation",
      "titleTa": "இயற்கை விவசாய சான்றிதழ் & இடுபொருள் தயாரிப்பு வழிகாட்டுதல்",
      "image": "vivasayam/images/products/organic-farming-guidance.jpg",
      "description": "Step-by-step guidance on transition to zero-budget natural farming, on-farm preparation of bio-inputs, and government organic certification.",
      "descriptionTa": "ரசாயனமில்லா இயற்கை விவசாயத்திற்கு மாறுதல், பண்ணையிலேயே பஞ்சகவ்யா, ஜீவாமிர்தம் தயாரித்தல் மற்றும் அரசு சான்றிதழ் பெறுதல்.",
      "specifications": "NPOP/PGS documentation support, formulation protocols for Jeevamrutham, Panchagavya, Agniastra, and crop rotation design.",
      "specificationsTa": "அரசு சான்றிதழ் ஆவண உதவி, ஜீவாமிர்தம், பஞ்சகவ்யா, அக்னி அஸ்திரம் தயாரிக்கும் முறைகள், பயிர் சுழற்சி முறை.",
      "optionType": "Service",
      "price": "₹1,800",
      "priceUnit": "per package (3 sessions)",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "3-Session Guidance Package",
      "availability": "Available",
      "bookingRequirements": "Includes detailed formulation booklet and organic compliance checklist.",
      "bookingRequirementsTa": "இடுபொருள் தயாரிப்பு கையேடு மற்றும் சான்றிதழ் சரிபார்ப்பு பட்டியல் வழங்கப்படும்.",
      "providerName": "Nammazhvar Organic Farming Mission",
      "providerInfo": "Certified PGS-India Organic Farming Facilitators",
      "serviceLocations": [
        "Coimbatore",
        "Erode",
        "Dindigul",
        "Madurai",
        "Tirunelveli",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "horticulture-consultation",
      "title": "Commercial Fruit, Flower & Polyhouse Horticulture Guidance",
      "titleTa": "பழங்கள், பூக்கள் & பசுமைக்குடில் தோட்டக்கலை ஆலோசனை",
      "image": "vivasayam/images/products/horticulture-consultation.jpg",
      "description": "Specialized guidance for high-value mango, guava, banana orchards, jasmine and rose floriculture, and polyhouse vegetables.",
      "descriptionTa": "மா, கொய்யா, வாழை பழத்தோட்டங்கள், மல்லிகை, ரோஜா பூ சாகுபடி மற்றும் பசுமைக்குடில் காய்கறி சாகுபடிக்கான பிரத்யேக ஆலோசனை.",
      "specifications": "High density planting (HDP), canopy management, drip fertigation schedules, export quality standards.",
      "specificationsTa": "அடர்வு நடுகை முறை, கவாத்து மேலாண்மை, ஏற்றுமதி தரம் உயர்த்தும் உத்திகள்.",
      "optionType": "Service",
      "price": "₹1,200",
      "priceUnit": "per consultation",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Orchard Consultation",
      "availability": "Available",
      "bookingRequirements": "Includes pest forecasting calendar for fruit and flower orchards.",
      "bookingRequirementsTa": "பழ மற்றும் பூந்தோட்டங்களுக்கான பூச்சி தாக்குதல் முன்கணிப்பு காலண்டர் வழங்கப்படும்.",
      "providerName": "TANHODA Certified Horticulture Specialists",
      "providerInfo": "Precision Horticulture & Polyhouse Experts",
      "serviceLocations": [
        "Krishnagiri",
        "Dharmapuri",
        "Dindigul",
        "Theni",
        "Salem",
        "All Districts"
      ],
      "isActive": true
    }
  ],
  "agri-consultants": [
    {
      "id": "agronomist-video-meet",
      "title": "1-on-1 Agronomist Video Consultation (Google Meet)",
      "titleTa": "தனிநபர் வேளாண் நிபுணர் வீடியோ ஆலோசனை (Google Meet)",
      "image": "vivasayam/images/products/agronomist-video-meet.jpg",
      "description": "30-minute private online consultation via Google Meet with a certified TNAU agronomist for pest diagnostics and crop care.",
      "descriptionTa": "TNAU வேளாண் விஞ்ஞானியுடன் Google Meet வழியே 30 நிமிட நேரடி வீடியோ ஆலோசனை - பயிர் நோய், பூச்சி மற்றும் உர மேலாண்மை.",
      "specifications": "Live 1-on-1 video call, screen sharing, photo review of affected plants, digital prescription report emailed.",
      "specificationsTa": "நேரடி வீடியோ அழைப்பு, பயிர் படங்களை ஆய்வு செய்தல், அதிகாரப்பூர்வ சிகிச்சை பரிந்துரை மின்னஞ்சல் செய்யப்படும்.",
      "optionType": "Service",
      "price": "₹250",
      "priceUnit": "per 30-min session",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Select \"Online Consultation (Google Meet)\" in booking form. Have crop photos ready before joining.",
      "bookingRequirementsTa": "முன்பதிவு படிவத்தில் \"ஆன்லைன் ஆலோசனை (Google Meet)\" என்பதைத் தேர்ந்தெடுக்கவும். பயிர் படங்களை தயாராக வைத்திருக்கவும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "crop-fertigation-plan",
      "title": "Personalized Crop Nutrition & Drip Fertigation Schedule",
      "titleTa": "தனிப்பயன் பயிர் ஊட்டச்சத்து & சொட்டு நீர் உர மேலாண்மை திட்டம்",
      "image": "vivasayam/images/products/crop-fertigation-plan.jpg",
      "description": "Tailored week-by-week fertigation plan calculated specifically for your soil test values, crop variety, and acreage.",
      "descriptionTa": "உங்கள் மண் பரிசோதனை அறிக்கை, பயிர் ரகம் மற்றும் பரப்பளவிற்கேற்ப வாராந்திர சொட்டு நீர் உர அட்டவணை தயாரிப்பு.",
      "specifications": "Written PDF agronomy schedule covering basal, vegetative, flowering, and fruit-maturity stages with precise gram-per-plant doses.",
      "specificationsTa": "நாற்று முதல் அறுவடை வரை துல்லியமான கிராம் கணக்கிலான உர அட்டவணை PDF வடிவில் மின்னஞ்சலில் வழங்கப்படும்.",
      "optionType": "Service",
      "price": "₹500",
      "priceUnit": "per crop plan",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Soil test report must be provided or booked prior to generating the nutrition schedule.",
      "bookingRequirementsTa": "மண் பரிசோதனை அறிக்கை விவரங்கள் முன்கூட்டியே இணைக்கப்பட வேண்டும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-certification-advisory",
      "title": "Organic Farming Certification & NPOP Compliance Advisory",
      "titleTa": "இயற்கை விவசாய சான்றிதழ் & வழிகாட்டுதல் ஆலோசனை",
      "image": "vivasayam/images/products/organic-certification-advisory.jpg",
      "description": "Professional step-by-step guidance on PGS-India / NPOP organic certification, 3-year conversion audits, and farm inspection.",
      "descriptionTa": "அரசு அங்கீகாரம் பெற்ற இயற்கை விவசாய சான்றிதழ் பெறுவதற்கான ஆவண தயாரிப்பு மற்றும் நடைமுறை வழிகாட்டுதல்.",
      "specifications": "Audit checklist, organic input record book templates, inspection readiness check, residue test coordination.",
      "specificationsTa": "ஆவண சரிபார்ப்பு, இயற்கை இடுபொருள் பதிவு ஏடு, ஆய்வுக்கான முன் தயாரிப்பு வழிகாட்டி.",
      "optionType": "Service",
      "price": "₹750",
      "priceUnit": "per consultation",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Appointment can be conducted in-person or online via Google Meet.",
      "bookingRequirementsTa": "நேரிலோ அல்லது Google Meet மூலமாகவோ ஆலோசனை பெறலாம்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "drip-polyhouse-planning",
      "title": "Smart Drip Irrigation & Polyhouse Project Engineering Advisory",
      "titleTa": "சொட்டு நீர் பாசனம் & பசுமைக்குடில் திட்ட பொறியியல் ஆலோசனை",
      "image": "vivasayam/images/products/drip-polyhouse-planning.jpg",
      "description": "Engineering layout plan, pump head estimation, government subsidy application paperwork for micro-irrigation.",
      "descriptionTa": "சொட்டு நீர் பாசன அமைப்பு வடிவமைப்பு, பம்ப் திறன் மதிப்பீடு மற்றும் அரசு மானிய விண்ணப்ப வழிகாட்டுதல்.",
      "specifications": "CAD layout schematic review, discharge emitter spacing calculation, government subsidy checklist.",
      "specificationsTa": "பாசன வரைபடம் ஆய்வு, துளிப்பான் இடைவெளி கணக்கீடு, அரசு மானிய வழிகாட்டுதல்.",
      "optionType": "Service",
      "price": "₹1,000",
      "priceUnit": "per farm project",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Land sketch / survey map with water source location required.",
      "bookingRequirementsTa": "நீர் ஆதாரம் மற்றும் நிலத்தின் தோராய வரைபடம் அவசியம்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "agri-consultant-video-meet",
      "title": "Agronomist 1-on-1 Online Consultation (Google Meet – 45 Mins)",
      "titleTa": "வேளாண் விஞ்ஞானி நேரடி ஆன்லைன் ஆலோசனை (Google Meet – 45 நிமிடம்)",
      "image": "vivasayam/images/products/agri-consultant-video-meet.jpg",
      "description": "Personal video consultation with certified TNAU agronomists for crop planning, fertilizer scheduling, and problem solving.",
      "descriptionTa": "பயிர் திட்டம், உர நிர்வாகம், பூச்சி கட்டுப்பாடு மற்றும் லாபகரமான சாகுபடிக்கு வேளாண் விஞ்ஞானிகளுடன் நேரடி ஆன்லைன் ஆலோசனை.",
      "specifications": "45 Minutes Live Google Meet session, Screen sharing, Digital prescription and summary notes provided.",
      "specificationsTa": "45 நிமிட கூகுள் மீட் நேரடி கலந்துரையாடல், பயிர் ஆலோசனை குறிப்புகள் மின்னஞ்சலில் வழங்கப்படும்.",
      "optionType": "Service",
      "price": "₹350",
      "priceUnit": "per consultation",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹350",
      "wholesalePrice": "₹900 for 3 Sessions Package",
      "packSize": "1 Video Session (45 min)",
      "availability": "Available",
      "bookingRequirements": "Book slot online. Admin assigns verified Google Meet link and SMS reminder.",
      "bookingRequirementsTa": "ஆன்லைனில் முன்பதிவு செய்யலாம். நிர்வாகி கூகுள் மீட் இணைப்பை உறுதி செய்து அனுப்புவார்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "consultant-drip-irrigation",
      "title": "Precision Drip Irrigation & Fertigation Design Advisory",
      "titleTa": "துல்லிய சொட்டுநீர் பாசனம் & வென்சுரி திட்டமிடல் ஆலோசனை",
      "image": "vivasayam/images/products/consultant-drip-irrigation.jpg",
      "description": "Comprehensive site survey, pump discharge matching, lateral layout blueprint, and automated fertigation scheduling.",
      "descriptionTa": "நிலத்தின் சரிவு, நீர் ஆதாரம், பயிர் இடைவெளிக்கு ஏற்ப மிகச் சரியான சொட்டுநீர் பாசன வரைபடம் மற்றும் உரமிடும் திட்டம்.",
      "specifications": "CAD Lateral Layout Blueprint, Pipe sizing calculations, Filter & Venturi injector specifications.",
      "specificationsTa": "CAD வரைபடம், சரியான பைப் அளவுகள், வடிகட்டி மற்றும் வென்சுரி தேர்வுகள் குறித்த வழிகாட்டுதல்.",
      "optionType": "Service",
      "price": "₹750",
      "priceUnit": "per farm design",
      "pricePerDay": "N/A",
      "pricePerAcre": "₹500 / acre design",
      "purchasePrice": "₹750",
      "wholesalePrice": "₹1,500 up to 10 acres",
      "packSize": "Complete Farm Blueprint",
      "availability": "Available",
      "bookingRequirements": "Requires water source GPS location, borewell discharge yield, and land dimension survey.",
      "bookingRequirementsTa": "போர்வெல் தண்ணீர் அளவு மற்றும் நிலத்தின் அளவு விவரங்கள் தேவைப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "consultant-organic-certification",
      "title": "Organic Farming Conversion & NPOP / PGS Certification Guidance",
      "titleTa": "இயற்கை விவசாய சான்றிதழ் (NPOP / PGS) வழிகாட்டுதல்",
      "image": "vivasayam/images/products/consultant-organic-certification.jpg",
      "description": "Step-by-step advisory for transitioning from chemical to certified organic farming, documentation, and audit preparation.",
      "descriptionTa": "ரசாயன விவசாயத்தில் இருந்து இயற்கை முறைக்கு மாறுவது, அரசு ஆர்கானிக் சான்றிதழ் பெறுவது மற்றும் ஆவணங்கள் தயாரிக்கும் உதவி.",
      "specifications": "Assistance with Scope Certificate, TNOCD / PGS-India portal filing, Farm diary compliance checklist.",
      "specificationsTa": "அரசு சான்றிதழ் பெற தேவையான பண்ணை பதிவேடுகள் தயாரித்தல் மற்றும் நேரடி ஆய்வு வழிகாட்டுதல்.",
      "optionType": "Service",
      "price": "₹1,200",
      "priceUnit": "per farm plan",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹1,200",
      "wholesalePrice": "₹2,500 Full Certification Assistance",
      "packSize": "1 Farm Advisory Package",
      "availability": "Available",
      "bookingRequirements": "3 year organic conversion roadmap, soil fertility transition protocol included.",
      "bookingRequirementsTa": "3 ஆண்டு இயற்கை விவசாய மாற்றத்திற்கான விரிவான செயல்திட்டம் வழங்கப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "consultant-soil-prescription",
      "title": "Soil Health Prescription & Custom Fertilizer Scheduling",
      "titleTa": "மண் ஆய்வு முடிவுகள் அடிப்படையிலான துல்லிய உர பரிந்துரை",
      "image": "vivasayam/images/products/consultant-soil-prescription.jpg",
      "description": "Expert agronomist interpretation of your soil test report into an actionable, stage-by-stage fertilizer schedule.",
      "descriptionTa": "உங்கள் மண் பரிசோதனை அறிக்கையை ஆய்வு செய்து, பயிரின் ஒவ்வொரு பருவத்திற்கும் தேவையான துல்லிய உர அட்டவணை தயாரித்தல்.",
      "specifications": "Detailed N-P-K-S and micronutrient timetable by crop growth stage (Basal, Vegetative, Flowering, Fruiting).",
      "specificationsTa": "அடியுரம், வளர்ச்சிப் பருவம், பூக்கும் பருவம், காய் பிடிக்கும் பருவத்திற்கான துல்லிய உர அளவு.",
      "optionType": "Service",
      "price": "₹300",
      "priceUnit": "per report review",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹300",
      "wholesalePrice": "Free with Soil Test Booking",
      "packSize": "1 Prescription Report",
      "availability": "Available",
      "bookingRequirements": "Upload or email your existing soil test report. Prescription delivered in 24 hours.",
      "bookingRequirementsTa": "உங்கள் மண் பரிசோதனை அறிக்கையை பதிவேற்றம் செய்தால் 24 மணிநேரத்தில் துல்லிய பரிந்துரை வழங்கப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "consultant-polyhouse-dpr",
      "title": "Polyhouse, Net-House & High-Tech Hydroponics Project DPR",
      "titleTa": "பாலிஹவுஸ் & நிழல்வலை குடில் விரிவான திட்ட அறிக்கை (DPR)",
      "image": "vivasayam/images/products/consultant-polyhouse-dpr.jpg",
      "description": "Bankable Detailed Project Report (DPR) preparation for NHM / MIDH Government subsidies and bank loans.",
      "descriptionTa": "அரசு மானியம் மற்றும் வங்கி கடன் பெற தேவையான பாலிஹவுஸ், நிழல்வலை குடில் தொழில்முறை விரிவான திட்ட அறிக்கை.",
      "specifications": "Includes Capital Cost Estimates, Technical Specifications, Cash Flow Projections, and 5-Year ROI Analysis.",
      "specificationsTa": "தொழில்நுட்ப விவரங்கள், முதலீட்டு மதிப்பீடு, பணப்புழக்கம் மற்றும் 5 ஆண்டு லாப நஷ்ட அறிக்கை அடங்கியது.",
      "optionType": "Service",
      "price": "₹2,500",
      "priceUnit": "per DPR document",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹2,500",
      "wholesalePrice": "₹4,000 for Commercial Project",
      "packSize": "Bankable DPR Document",
      "availability": "Available",
      "bookingRequirements": "Prepared by chartered agricultural engineers. Complies with National Horticulture Mission norms.",
      "bookingRequirementsTa": "தேசிய தோட்டக்கலை இயக்க விதிகளுக்கு உட்பட்டு வங்கி கடன் ஒப்புதல் பெறும் வகையில் தயாரிக்கப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "helpline-pest-emergency",
      "title": "Crop Pest & Disease Emergency Diagnosis Helpline",
      "titleTa": "பயிர் பூச்சி & நோய் அவசர உதவி மையம் (புகைப்பட ஆய்வு)",
      "image": "vivasayam/images/products/helpline-pest-emergency.jpg",
      "description": "Immediate photo/video inspection of diseased leaves, stem borer damage, or wilting crops with instant remedial spray advice.",
      "descriptionTa": "பயிரில் பூச்சி தாக்குதல் அல்லது நோய் தாக்கிய இலைகளை புகைப்படம் எடுத்து அனுப்பினால் உடனடியாக தீர்வு கூறும் அவசர உதவி.",
      "specifications": "Diagnosis within 2 hours by entomologist/pathologist, exact chemical/organic control dosage recommended.",
      "specificationsTa": "2 மணிநேரத்திற்குள் நோய் கண்டறியப்பட்டு சரியான மருந்து மற்றும் தெளிக்கும் அளவு வாட்ஸ்அப்பில் தெரிவிக்கப்படும்.",
      "optionType": "Service",
      "price": "₹150",
      "priceUnit": "per emergency diagnosis",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹150",
      "wholesalePrice": "Monthly Unlimited Plan ₹500",
      "packSize": "1 Photo Diagnosis",
      "availability": "Available",
      "bookingRequirements": "Send 2 clear close-up photos of affected leaves/roots via WhatsApp. Service available 8 AM – 8 PM.",
      "bookingRequirementsTa": "பாதிக்கப்பட்ட இலை அல்லது வேரின் தெளிவான 2 புகைப்படங்களை வாட்ஸ்அப்பில் அனுப்பி உடனடியாக தீர்வு பெறலாம்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    }
  ],
  "agri-tech": [
    {
      "id": "drone-spraying",
      "title": "Agricultural Drone Spraying (Pesticides, Micronutrients & Nano Urea)",
      "titleTa": "ட்ரோன் வழி பூச்சிக்கொல்லி & நானோ யூரியா தெளிப்பு சேவை",
      "image": "vivasayam/images/products/drone-spraying.jpg",
      "description": "High-precision GPS-guided autonomous drone spraying ensuring uniform foliar crop coverage while saving 90% water and 30% chemicals.",
      "descriptionTa": "ஜி.பி.எஸ் வழிகாட்டுதலுடன் கூடிய ட்ரோன் தெளிப்பு. 90% நீர் சேமிப்பு மற்றும் 30% மருந்து விரயம் தடுக்கும் நவீன முறை.",
      "specifications": "16-Litre smart payload, radar terrain-following sensor, RTK GPS centimeter precision, uniform droplet size (100-250 microns).",
      "specificationsTa": "16 லிட்டர் கொள்ளளவு, தரை மட்ட உணரி, சென்டிமீட்டர் துல்லியம், 7 நிமிடங்களில் 1 ஏக்கர் தெளிக்கும் திறன்.",
      "optionType": "Service",
      "price": "₹450",
      "priceUnit": "per acre",
      "pricePerDay": "",
      "pricePerAcre": "₹450 / acre",
      "purchasePrice": "₹4,80,000 (Drone Unit)",
      "wholesalePrice": "Contact for subsidy drone booking",
      "packSize": "1 Acre Coverage",
      "availability": "Available",
      "bookingRequirements": "Chemicals / nano fertilizers provided by farmer or available on request. Covers 1 acre in 7-10 minutes.",
      "bookingRequirementsTa": "மருந்துகள் விவசாயி வழங்க வேண்டும். அல்லது முன்கூட்டியே ஆர்டர் செய்யலாம். 7-10 நிமிடங்களில் 1 ஏக்கர் தெளிக்கப்படும்.",
      "providerName": "Garuda Agri Dronetech Services",
      "providerInfo": "DGCA Licensed Drone Pilots & TNAU Trained Sprayers",
      "serviceLocations": [
        "Thanjavur",
        "Tiruvarur",
        "Nagapattinam",
        "Madurai",
        "Coimbatore",
        "Salem",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "soil-testing-tech",
      "title": "On-Field Instant Digital Soil Scanner (NPK & pH in 10 Mins)",
      "titleTa": "கையடக்க டிஜிட்டல் மண் பரிசோதனை கருவி சேவை",
      "image": "vivasayam/images/products/soil-testing-tech.jpg",
      "description": "Portable IoT-enabled spectrophotometric soil analyzer that provides complete soil fertility report on-site in under 10 minutes.",
      "descriptionTa": "வயலிலேயே 10 நிமிடங்களில் NPK சத்துக்கள் மற்றும் pH கார-அமிலத்தன்மையை அளவிடும் கையடக்க டிஜிட்டல் கருவி.",
      "specifications": "Near-Infrared (NIR) sensor, testing: Nitrogen, Phosphorus, Potassium, pH, Electrical Conductivity, and Organic Carbon.",
      "specificationsTa": "அகச்சிவப்பு சென்சார் தொழில்நுட்பம், தழை-மணி-சாம்பல் சத்துக்கள், pH, உவர்தன்மை மற்றும் கரிம கரிமச்சத்து அறிக்கை.",
      "optionType": "Service",
      "price": "₹300",
      "priceUnit": "per sample / plot",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "₹65,000 (Device Purchase)",
      "wholesalePrice": "",
      "packSize": "1 Soil Sample Scan",
      "availability": "Available",
      "bookingRequirements": "Instant SMS / WhatsApp digital soil card delivered with crop-wise fertilizer dosage.",
      "bookingRequirementsTa": "உடனடி டிஜிட்டல் மண்வள அட்டை வாட்ஸ்அப் / எஸ்.எம்.எஸ் மூலம் வழங்கப்படும்.",
      "providerName": "AgriBioTech Digital Labs",
      "providerInfo": "ICAR Certified Digital Soil Health Partner",
      "serviceLocations": [
        "Coimbatore",
        "Erode",
        "Tiruppur",
        "Dindigul",
        "Madurai",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "gps-land-surveying",
      "title": "RTK GPS Land Boundary & Elevation Survey",
      "titleTa": "ஜி.பி.எஸ் நில எல்லை & உயர அளவீட்டு சேவை",
      "image": "vivasayam/images/products/gps-land-surveying.jpg",
      "description": "High-precision dual-frequency RTK GPS field boundary demarcation, acreage calculation, and digital 3D elevation contour mapping.",
      "descriptionTa": "துல்லியமான நில எல்லை அளவீடு, ஏக்கர் கணக்கீடு, வரப்பு மற்றும் வடிகால் அமைப்புக்கான 3D உயர வரைபட தயாரிப்பு.",
      "specifications": "Centimeter-accuracy GNSS RTK receiver, CAD/GIS compatible map output, acreage calculation report, slope contour mapping.",
      "specificationsTa": "சென்டிமீட்டர் துல்லிய ஜி.பி.எஸ் கருவி, நில எல்லை வரைபடம், சாய்வு மற்றும் உயர கணக்கீட்டு அறிக்கை.",
      "optionType": "Service",
      "price": "₹1,500",
      "priceUnit": "per plot / acre",
      "pricePerDay": "",
      "pricePerAcre": "₹1,500 / acre",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Field Survey",
      "availability": "Available",
      "bookingRequirements": "Patta copy / survey number helpful. Digital PDF map and coordinates provided.",
      "bookingRequirementsTa": "பட்டா நகல் அல்லது சர்வே எண் தேவை. டிஜிட்டல் வரைபடம் மற்றும் அட்சரேகை விவரங்கள் வழங்கப்படும்.",
      "providerName": "GeoAgri Land Surveyors",
      "providerInfo": "Certified Surveyors & Drone Mapping Engineers",
      "serviceLocations": [
        "Chennai",
        "Kanchipuram",
        "Chengalpattu",
        "Tiruvallur",
        "Vellore",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "precision-farming-consult",
      "title": "Precision Farming & Variable Rate Nutrient Management",
      "titleTa": "துல்லிய பண்ணை மேலாண்மை & விஞ்ஞான ஆலோசனை",
      "image": "vivasayam/images/products/precision-farming-consult.jpg",
      "description": "Scientific advisory combining multispectral satellite vegetation index (NDVI), soil variability maps, and customized yield targeting.",
      "descriptionTa": "செயற்கைக்கோள் வரைபடம் மற்றும் மண் ஆய்வை இணைத்து அதிக மகசூல் பெற வழிகாட்டும் நவீன துல்லிய பண்ணை ஆலோசனை.",
      "specifications": "NDVI crop vigor mapping, variable-rate fertilizer recommendation, sensor-based pest forecast, yield gap analysis.",
      "specificationsTa": "பயிர் பசுமை குறியீடு (NDVI), உர அளவு பரிந்துரை, பூச்சி தாக்குதல் முன்கணிப்பு, மகசூல் உயர்வு திட்டம்.",
      "optionType": "Service",
      "price": "₹1,200",
      "priceUnit": "per consultation / acre",
      "pricePerDay": "",
      "pricePerAcre": "₹1,200 / acre",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Full Crop Season Advisory",
      "availability": "Available",
      "bookingRequirements": "Available both on-farm and online via Google Meet. Suitable for high-value horticultural and field crops.",
      "bookingRequirementsTa": "நேரடி பண்ணை வருகை மற்றும் கூகுள் மீட் மூலம் ஆலோசனை. தோட்டக்கலை மற்றும் பணப்பயிர்களுக்கு மிகச் சிறந்தது.",
      "providerName": "SmartAgri Precision Advisory",
      "providerInfo": "TNAU Precision Farming Scientists & Agronomists",
      "serviceLocations": [
        "Madurai",
        "Theni",
        "Dindigul",
        "Virudhunagar",
        "Tirunelveli",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "crop-monitoring",
      "title": "Satellite & IoT Weekly Crop Health Monitoring",
      "titleTa": "செயற்கைக்கோள் வழி வாராந்திர பயிர் வளர்ச்சி கண்காணிப்பு",
      "image": "vivasayam/images/products/crop-monitoring.jpg",
      "description": "Every 5-day satellite surveillance of your farmland to detect moisture stress, crop yellowing, disease outbreaks, and growth stages.",
      "descriptionTa": "ஒவ்வொரு 5 நாட்களுக்கும் செயற்கைக்கோள் மூலம் உங்கள் வயலை படம் பிடித்து நீர் பற்றாக்குறை மற்றும் பூச்சி தாக்குதலை எச்சரிக்கும் சேவை.",
      "specifications": "10m spatial resolution optical pass, weekly WhatsApp progress reports, heat stress and drought early warning alerts.",
      "specificationsTa": "10 மீட்டர் துல்லிய செயற்கைக்கோள் பார்வை, வாராந்திர வாட்ஸ்அப் அறிக்கை, வறட்சி மற்றும் நோய் முன்கூட்டிய எச்சரிக்கை.",
      "optionType": "Service",
      "price": "₹800",
      "priceUnit": "per month / season",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Monthly Monitoring Subscription",
      "availability": "Available",
      "bookingRequirements": "Requires geo-tagging your field boundaries during booking.",
      "bookingRequirementsTa": "முன்பதிவின் போது உங்கள் வயலின் 4 பக்க எல்லை விவரங்கள் தேவைப்படும்.",
      "providerName": "Sentinel Farm Analytics",
      "providerInfo": "Space & Agri Remote Sensing Specialists",
      "serviceLocations": [
        "Thanjavur",
        "Salem",
        "Coimbatore",
        "Tiruchirappalli",
        "Erode",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "smart-irrigation-setup",
      "title": "IoT Automated Smart Irrigation & Mobile Motor Controller",
      "titleTa": "ஸ்மார்ட் மொபைல் வழி தானியங்கி பாசன கட்டுப்பாடு அமைப்பு",
      "image": "vivasayam/images/products/smart-irrigation-setup.jpg",
      "description": "Turn on and monitor agricultural pumpsets from anywhere in the world using your mobile phone, with dry-run and phase fault protections.",
      "descriptionTa": "மொபைல் போன் மூலம் எங்கிருந்தும் மோட்டாரை இயக்கலாம். மின்சாரம், உலர்-ஓட்டம் மற்றும் மின்னழுத்த குறைபாடு பாதுகாப்புடன் கூடியது.",
      "specifications": "4G IoT SIM-enabled motor controller, wireless soil moisture sensors, auto-scheduled timer, three-phase power sensor.",
      "specificationsTa": "4G சிம் மோட்டார் கட்டுப்படுத்தி, மண்ணின் ஈரப்பத உணரி, ஆட்டோ டைமர், 3-பேஸ் மின் பாதுகாப்பு அமைப்பு.",
      "optionType": "Service",
      "price": "₹6,500",
      "priceUnit": "per unit installed",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "₹6,500 (Controller & Sensor)",
      "wholesalePrice": "₹5,800 (FPO Bulk)",
      "packSize": "Complete Controller Kit with Installation",
      "availability": "Available",
      "bookingRequirements": "Includes 1 year hardware replacement warranty and technician installation.",
      "bookingRequirementsTa": "1 வருட உதிரிபாக உத்தரவாதம் மற்றும் தொழில்முறை டெக்னீஷியன் மூலம் பொருத்தப்படும்.",
      "providerName": "AgroSense IoT Solutions",
      "providerInfo": "Hardware & Wireless Farm Automation Specialists",
      "serviceLocations": [
        "Coimbatore",
        "Erode",
        "Tiruppur",
        "Salem",
        "Krishnagiri",
        "All Districts"
      ],
      "isActive": true
    }
  ],
  "post-harvest": [
    {
      "id": "grain-cleaning",
      "title": "Mechanical Grain & Paddy Pre-Cleaner & De-stoner",
      "titleTa": "தானியம் & நெல் கல் நீக்குதல் மற்றும் தூய்மையாக்கல்",
      "image": "vivasayam/images/products/grain-cleaning.jpg",
      "description": "High-speed vibratory cleaning and gravity de-stoning to remove dust, chaff, immature grains, mud balls, and small stones from harvest.",
      "descriptionTa": "நெல், கம்பு, சோளம் மற்றும் தானியங்களில் உள்ள தூசி, பதர், மண் கட்டிகள் மற்றும் கற்களை 99.8% நீக்கும் இயந்திர சேவை.",
      "specifications": "Double-deck vibratory screens, high-volume air aspirator, gravity table de-stoner, output capacity 2 to 4 tonnes per hour.",
      "specificationsTa": "இரட்டை அதிர்வு சல்லடை, காற்று உறிஞ்சி, ஈர்ப்பு விசை கல் நீக்கி, மணிக்கு 2 முதல் 4 டன் வரை சுத்தம் செய்யும் திறன்.",
      "optionType": "Service",
      "price": "₹40",
      "priceUnit": "per bag (75kg)",
      "pricePerDay": "₹3,200 / day",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Bag (75kg)",
      "availability": "Available",
      "bookingRequirements": "Minimum 20 bags. Delivers export-ready, stone-free grain that commands top price at mandis.",
      "bookingRequirementsTa": "குறைந்தபட்சம் 20 மூட்டைகள். சந்தையில் அதிக விலை கிடைக்க கல் இல்லா தூய தானியம் உத்தரவாதம்.",
      "providerName": "Modern Agro Processing Hub",
      "providerInfo": "Certified Post-Harvest Food Processing Facility",
      "serviceLocations": [
        "Thanjavur",
        "Tiruvarur",
        "Nagapattinam",
        "Mayiladuthurai",
        "Cuddalore",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "grain-grading",
      "title": "Optical Sorter & Size-Based Grain Grading Service",
      "titleTa": "தானியம் அளவு & நிற அடிப்படையில் தரம் பிரித்தல்",
      "image": "vivasayam/images/products/grain-grading.jpg",
      "description": "High-precision color CCD optical sorting and size separation for pulses, rice, millets, and groundnut to maximize commercial grade value.",
      "descriptionTa": "பருப்பு, அரிசி, சிறுதானியங்கள் மற்றும் நிலக்கடலையை நிறம் மற்றும் அளவின் அடிப்படையில் பிரித்து முதல் தரமாக மாற்றும் சேவை.",
      "specifications": "Full-color RGB CCD camera sorter, thickness grader, length separator, removes discolored and defective grains with 99.9% precision.",
      "specificationsTa": "RGB வண்ண கேமரா வரிசைப்படுத்தி, தடிமன் மற்றும் நீள பிரிப்பான், கறுப்பு மற்றும் பழுதான தானியங்களை நீக்கும் துல்லியம்.",
      "optionType": "Service",
      "price": "₹60",
      "priceUnit": "per bag (75kg)",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Bag (75kg)",
      "availability": "Available",
      "bookingRequirements": "Graded produce fetches 15-25% higher market rates.",
      "bookingRequirementsTa": "தரம் பிரிக்கப்பட்ட விளைபொருட்களுக்கு சந்தையில் 15-25% வரை கூடுதல் விலை கிடைக்கும்.",
      "providerName": "AgriGrade Optical Sorting Centre",
      "providerInfo": "Export Grade Food Processing Certified Facility",
      "serviceLocations": [
        "Madurai",
        "Theni",
        "Virudhunagar",
        "Salem",
        "Erode",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "rice-milling",
      "title": "Modern Rubber-Roll Paddy Hulling & Silky Polishing",
      "titleTa": "நவீன ரப்பர் ரோலர் நெல் அரவை & பாலிஷ் சேவை",
      "image": "vivasayam/images/products/rice-milling.jpg",
      "description": "Commercial quality paddy processing with minimal broken rice, complete husk separation, and optional single/double silky polish.",
      "descriptionTa": "குறைந்த குருணை, முழுமையான உமி நீக்கம் மற்றும் பளபளப்பான அரிசி தரும் அதிநவீன ரப்பர் ரோலர் நெல் அரவை சேவை.",
      "specifications": "Paddy cleaner, rubber roll de-husker, paddy separator, abrasive whitener, mist polisher, broken rice percentage under 5%.",
      "specificationsTa": "ரப்பர் ரோலர் உமி நீக்கி, நவீன பாலிஷர், குருணை அளவு 5% க்கும் குறைவு, தூய தவிடு தனித்தனியாக பிரித்து தரப்படும்.",
      "optionType": "Service",
      "price": "₹120",
      "priceUnit": "per quintal (100kg paddy)",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Quintal (100kg)",
      "availability": "Available",
      "bookingRequirements": "Both raw rice and parboiled paddy accepted. 100% of bran and broken rice returned to farmer.",
      "bookingRequirementsTa": "பச்சரிசி மற்றும் புழுங்கல் நெல் இரண்டும் அரைக்கப்படும். தவிடு மற்றும் குருணை விவசாயிக்கே முழுமையாக வழங்கப்படும்.",
      "providerName": "Cauvery Modern Rice Mill",
      "providerInfo": "Licensed Modern Food Processing Unit",
      "serviceLocations": [
        "Thanjavur",
        "Tiruchirappalli",
        "Tiruvarur",
        "Madurai",
        "Kanchipuram",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "crop-drying",
      "title": "Mechanical Flat-Bed & Solar Polyhouse Crop Drying",
      "titleTa": "இயந்திர & சோலார் பயிர் உலர்த்துதல் சேவை",
      "image": "vivasayam/images/products/crop-drying.jpg",
      "description": "Fast, controlled moisture reduction from wet 22-25% to safe storage 12-14% moisture, protecting grain from rain and fungal mold.",
      "descriptionTa": "மழைக்காலத்தில் ஈரமான பயிர்களை பூஞ்சானம் பிடிக்காமல் பாதுகாப்பான 12-14% ஈரப்பதத்திற்கு உலர்த்தி தரும் நவீன சேவை.",
      "specifications": "Biomass hot-air flatbed dryer, automated temperature regulator (max 42°C to preserve grain vitality), uniform batch drying.",
      "specificationsTa": "சூடான காற்று உலர்த்தி, தானியங்கி வெப்பநிலை கட்டுப்பாடு (முளைப்புத்திறன் பாதிக்காத 42°C), சீரான உலர்த்தல்.",
      "optionType": "Service",
      "price": "₹75",
      "priceUnit": "per quintal",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Quintal Batch",
      "availability": "Available",
      "bookingRequirements": "Emergency booking available during unexpected monsoon rain showers at harvest.",
      "bookingRequirementsTa": "அறுவடை நேரத்தில் திடீர் மழை பெய்தால் அவசர உலர்த்தல் முன்பதிவு வசதி உண்டு.",
      "providerName": "SunAgri Solar & Mechanical Dryers",
      "providerInfo": "NABARD Assisted Post-Harvest Centre",
      "serviceLocations": [
        "Thanjavur",
        "Nagapattinam",
        "Villupuram",
        "Cuddalore",
        "Madurai",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "oil-extraction-services",
      "title": "Traditional Wood Cold-Pressed (Marachekku) Oil Extraction",
      "titleTa": "பாரம்பரிய மரச்செக்கு எண்ணெய் பிழிதல் சேவை",
      "image": "vivasayam/images/products/oil-extraction-services.jpg",
      "description": "Gentle cold extraction of virgin cooking oils from groundnut, sesame (gingelly), and coconut using traditional Vaagai wood cold-press.",
      "descriptionTa": "வாகை மரச்செக்கில் நிலக்கடலை, எள் மற்றும் தேங்காயில் இருந்து சுத்தமான பாரம்பரிய முறைப்படி எண்ணெய் பிழிந்து தரும் சேவை.",
      "specifications": "Traditional wooden rotatory pestle, slow cold press below 45°C, no chemical solvents, preserves vitamins and natural aroma.",
      "specificationsTa": "பாரம்பரிய வாகை மரச்செக்கு, 45°C க்கும் குறைவான இயற்கை குளிர் பிழிதல், வைட்டமின் மற்றும் நறுமணம் மாறாத தரம்.",
      "optionType": "Service",
      "price": "₹25",
      "priceUnit": "per kg of oilseeds",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Kg of Raw Seeds",
      "availability": "Available",
      "bookingRequirements": "100% of oil and high-protein oilcake returned. Minimum 10 kg batch.",
      "bookingRequirementsTa": "பிழிந்த எண்ணெய் மற்றும் புண்ணாக்கு இரண்டும் முழுமையாக உங்களுக்கே ஒப்படைக்கப்படும். குறைந்தபட்சம் 10 கி.கி.",
      "providerName": "Pasumai Marachekku Processing Centre",
      "providerInfo": "FSSAI Registered Traditional Oil Extraction Facility",
      "serviceLocations": [
        "Coimbatore",
        "Erode",
        "Tiruppur",
        "Salem",
        "Dindigul",
        "Madurai",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "cold-storage-booking",
      "title": "Multi-Chamber Temperature Controlled Cold Storage (0°C to 15°C)",
      "titleTa": "குளிர்பதன கிடங்கு இட முன்பதிவு (பழங்கள் & காய்கறிகள்)",
      "image": "vivasayam/images/products/cold-storage-booking.jpg",
      "description": "Scientific temperature and humidity controlled cold storage for storing tomatoes, chillies, potatoes, apples, mangoes, and flowers.",
      "descriptionTa": "தக்காளி, மிளகாய், உருளைக்கிழங்கு, பழங்கள் மற்றும் பூக்களை நீண்ட நாட்கள் அழுகாமல் பாதுகாக்க குளிர்பதன கிடங்கு வசதி.",
      "specifications": "Multi-chamber facility, 0°C to 15°C temperature control, 85-95% relative humidity, ethylene absorption, WDRA negotiable warehouse receipt.",
      "specificationsTa": "பல அறைகள் கொண்ட கிடங்கு, 0°C முதல் 15°C வெப்பநிலை கட்டுப்பாடு, ஈரப்பத சீரமைப்பு, வங்கி கடன் பெற ரசீது வசதி.",
      "optionType": "Rental",
      "price": "₹1.20",
      "priceUnit": "per kg / month",
      "pricePerDay": "₹40 / metric tonne / day",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Metric Tonne / Per Bag",
      "availability": "Available",
      "bookingRequirements": "Storage receipts eligible for zero-interest pledge loan schemes.",
      "bookingRequirementsTa": "கிடங்கு ரசீதை வைத்து வங்கிகளில் கடன் பெறும் வசதி உண்டு.",
      "providerName": "TANHODA Controlled Atmosphere Warehouse",
      "providerInfo": "WDRA Registered & Bank Collateral Approved Warehouse",
      "serviceLocations": [
        "Krishnagiri",
        "Dharmapuri",
        "Dindigul",
        "Madurai",
        "Coimbatore",
        "Chennai",
        "All Districts"
      ],
      "isActive": true
    }
  ],
  "fertilizer-shops": [
    {
      "id": "neem-coated-urea",
      "title": "Neem Coated Urea (45 kg Subsidized Bag)",
      "titleTa": "வேப்பம்பூச்சு யூரியா (45 கிலோ அரசு மானிய மூட்டை)",
      "image": "vivasayam/images/products/neem-coated-urea.jpg",
      "description": "Government subsidized 100% neem oil coated nitrogenous fertilizer for slow release and higher nitrogen efficiency.",
      "descriptionTa": "பயிர்கள் மெதுவாகவும் முழுமையாகவும் கிரகிக்கும் வகையில் 100% வேப்பெண்ணெய் பூசப்பட்ட அரசு மானிய யூரியா.",
      "specifications": "46% Nitrogen (N), Neem oil coating, 45 kg moisture-proof HDPE woven bag, BIS certified.",
      "specificationsTa": "46% தழைச்சத்து (N), வேப்பெண்ணெய் பூச்சு, 45 கிலோ ஈரப்பதம் காக்கும் பை, BIS சான்றிதழ் பெற்றது.",
      "optionType": "Retail Purchase",
      "price": "₹266.50",
      "priceUnit": "per 45 kg bag",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Government subsidized rate. Farmer Aadhaar verification required via POS at pickup/delivery.",
      "bookingRequirementsTa": "அரசு மானிய விலை. விநியோகத்தின் போது POS கருவியில் விவசாயியின் ஆதார் சரிபார்ப்பு தேவை.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "dap-fertilizer",
      "title": "DAP - Di-Ammonium Phosphate (50 kg Bag)",
      "titleTa": "டி.ஏ.பி - டை-அம்மோனியம் பாஸ்பேட் (50 கிலோ மூட்டை)",
      "image": "vivasayam/images/products/dap-fertilizer.jpg",
      "description": "Primary phosphatic fertilizer for vigorous root development, early tillering, and healthy plant establishment.",
      "descriptionTa": "வலுவான வேர் வளர்ச்சி, தூர்கள் பெருக்கம் மற்றும் ஆரம்ப பயிர் வளர்ச்சிக்கு தேவையான முக்கிய மணிச்சத்து உரம்.",
      "specifications": "18% Nitrogen, 46% Phosphorus (P2O5), free-flowing dark granular form, water soluble phosphate > 41%.",
      "specificationsTa": "18% தழைச்சத்து, 46% மணிச்சத்து (P2O5), எளிதில் கரையும் துகள்கள், 50 கிலோ மூட்டை.",
      "optionType": "Retail Purchase",
      "price": "₹1,350",
      "priceUnit": "per 50 kg bag",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Ideal for basal application during final plowing or at planting.",
      "bookingRequirementsTa": "கடைசி உழவின் போதோ அல்லது நடவின் போதோ அடி உரமாக இட சிறந்தது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "mop-potash",
      "title": "MOP - Muriate of Potash (50 kg Bag)",
      "titleTa": "எம்.ஓ.பி - பொட்டாஷ் உரம் (50 கிலோ மூட்டை)",
      "image": "vivasayam/images/products/mop-potash.jpg",
      "description": "Essential potassium fertilizer for crop drought resistance, pest resistance, grain shine, and weight.",
      "descriptionTa": "பயிரின் வறட்சி மற்றும் நோய் எதிர்ப்புத்திறன், மணிகள் திரட்சி மற்றும் எடை கூட்டுவதற்கான சாம்பல் சத்து உரம்.",
      "specifications": "60% Potassium (K2O), crystalline pinkish-red granules, 100% water soluble.",
      "specificationsTa": "60% சாம்பல் சத்து (K2O), நீரில் எளிதில் கரையும் படிக துகள்கள், 50 கிலோ மூட்டை.",
      "optionType": "Retail Purchase",
      "price": "₹800",
      "priceUnit": "per 50 kg bag",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Split application recommended: half at basal and half at flower/panicle initiation.",
      "bookingRequirementsTa": "அடி உரமாக பாதியும், பூக்கும்/கதிர் வரும் பருவத்தில் மீதி பாதியும் இடப் பரிந்துரைக்கப்படுகிறது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "biofertilizer-combo",
      "title": "Bio-Fertilizer Triple Combo (Azospirillum + Phosphobacteria + Potash Mobilizer)",
      "titleTa": "உயிர் உர மும்மை தொகுப்பு (அசோஸ்பைரில்லம் + பாஸ்போபாக்டீரியா + பொட்டாஷ் மொபிலைசர்)",
      "image": "vivasayam/images/products/biofertilizer-combo.jpg",
      "description": "Eco-friendly microbial inoculants that fix atmospheric nitrogen and solubilize soil-fixed phosphorus and potassium.",
      "descriptionTa": "காற்றிலுள்ள தழைச்சத்தை கிரகித்து, மண்ணில் உறைந்துள்ள மணி மற்றும் சாம்பல் சத்தை விடுவிக்கும் நுண்ணுயிர் தொகுப்பு.",
      "specifications": "High CFU count (>1x10^8 cells/ml), 1 Litre bottles each or 1kg carrier powder packs, shelf life 12 months.",
      "specificationsTa": "அதிக உயிருள்ள பாக்டீரியா செறிவு, தலா 1 லிட்டர் பாட்டில்கள், 12 மாத கால ஆயுள்.",
      "optionType": "Retail Purchase",
      "price": "₹180",
      "priceUnit": "per combo kit",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Can be used for seed treatment, seedling root dipping, or mixed with vermicompost for soil application.",
      "bookingRequirementsTa": "விதை நேர்த்தி, நாற்று நனைப்பு அல்லது மண்புழு உரத்துடன் கலந்து நிலத்தில் இடலாம்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "biopesticide-pack",
      "title": "Bio-Pesticide Antagonist Pack (Trichoderma viride + Pseudomonas fluorescens)",
      "titleTa": "இயற்கை பூஞ்சாணக்கொல்லி (டிரைக்கோடெர்மா விரிடி + சூடோமோனாஸ் புளோரசன்ஸ்)",
      "image": "vivasayam/images/products/biopesticide-pack.jpg",
      "description": "Living fungal & bacterial antagonistic cultures protecting crops from damping-off, root rot, wilt, and blight.",
      "descriptionTa": "நாற்றழுகல், வேரழுகல், வாடல் மற்றும் இலைக்கருகல் நோய்களைக் கட்டுப்படுத்தும் நன்மை செய்யும் நுண்ணுயிரிகள்.",
      "specifications": "TNAU certified strain, viable spore count > 2x10^6 cfu/g, talc carrier powder / liquid formulation.",
      "specificationsTa": "TNAU சான்றளிக்கப்பட்ட வீரிய ரகம், டால்க் தூள் / திரவ வடிவம், 1 கிலோ பாக்கெட்.",
      "optionType": "Retail Purchase",
      "price": "₹120",
      "priceUnit": "per kg pack",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Never mix with chemical fungicides or weedicides; maintain 10 days gap.",
      "bookingRequirementsTa": "ரசாயன பூஞ்சாணக்கொல்லிகளுடன் கலக்கக் கூடாது; 10 நாட்கள் இடைவெளி அவசியம்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "fertilizer-neem-urea",
      "title": "Neem Coated Urea (45 kg Bag – IFFCO / SPIC)",
      "titleTa": "வேப்பம்பூசப்பட்ட யூரியா (45 கிகி பை – IFFCO / SPIC)",
      "image": "vivasayam/images/products/fertilizer-neem-urea.jpg",
      "description": "Government subsidized neem-oil coated nitrogen fertilizer providing slow-release nitrogen with minimal leaching losses.",
      "descriptionTa": "நைட்ரஜன் சத்து வீணாகாமல் பயிர்களுக்கு மெதுவாகவும் சீராகவும் கிடைக்க உதவும் வேப்ப எண்ணெய் பூசப்பட்ட யூரியா உரம்.",
      "specifications": "46% Total Nitrogen (N), Neem oil content 350-400 ppm, Particle size 1-2.8mm, Government subsidized.",
      "specificationsTa": "46% தழைச்சத்து (நைட்ரஜன்), வேப்ப எண்ணெய் பூச்சு, மண் வளம் காக்கும் தரமான உரம்.",
      "optionType": "Buy",
      "price": "₹266.50",
      "priceUnit": "per 45kg bag",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹266.50",
      "wholesalePrice": "Govt Subsidized Rate",
      "packSize": "45 kg Bag",
      "availability": "Available",
      "bookingRequirements": "Sold at strictly controlled Government MRP. Aadhaar / POS biometric required at store.",
      "bookingRequirementsTa": "அரசு நிர்ணயித்த விலையில் மட்டுமே விற்பனை. ஆதார் எண் பதிவுடன் வழங்கப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "fertilizer-dap-50kg",
      "title": "Di-Ammonium Phosphate – DAP 18:46:0 (50 kg Bag)",
      "titleTa": "டி.ஏ.பி உரம் – DAP 18:46:0 (50 கிகி பை)",
      "image": "vivasayam/images/products/fertilizer-dap-50kg.jpg",
      "description": "Essential basal phosphorus fertilizer for vigorous root establishment, profuse tillering, and early crop vigor.",
      "descriptionTa": "பயிர்களின் வேர் வளர்ச்சி, அதிக கிளைகள் மற்றும் ஆரம்ப கால ஊட்டத்திற்கு மிகவும் அவசியமான DAP மணிச்சத்து உரம்.",
      "specifications": "18% Ammoniacal Nitrogen, 46% Phosphorus Pentoxide (P2O5), 39.5% Water Soluble Phosphorus.",
      "specificationsTa": "18% தழைச்சத்து, 46% மணிச்சத்து, நீரில் எளிதாக கரையக்கூடிய உயர் தர அடி உரம்.",
      "optionType": "Buy",
      "price": "₹1,350",
      "priceUnit": "per 50kg bag",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹1,350",
      "wholesalePrice": "Govt Subsidized Rate",
      "packSize": "50 kg Bag",
      "availability": "Available",
      "bookingRequirements": "Genuine company sealed bag (SPIC / IFFCO / IPL). Government subsidized MRP.",
      "bookingRequirementsTa": "அங்கீகரிக்கப்பட்ட நிறுவனங்களின் அசல் சீல் வைக்கப்பட்ட பை. அரசு மானிய விலை.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "fertilizer-mop-50kg",
      "title": "Muriate of Potash – MOP 0:0:60 (50 kg Bag)",
      "titleTa": "பொட்டாஷ் உரம் – MOP 0:0:60 (50 கிகி பை)",
      "image": "vivasayam/images/products/fertilizer-mop-50kg.jpg",
      "description": "Crucial potassium fertilizer for disease resistance, drought tolerance, grain filling, fruit weight, and shine.",
      "descriptionTa": "பயிர் நோய் எதிர்ப்பு சக்தி, தானியங்கள் திரட்சி, காய்கள் பளபளப்பு மற்றும் எடை கூட உதவும் பொட்டாஷ் சாம்பல் சத்து உரம்.",
      "specifications": "60% Potassium (K2O), Crystalline red granules, 95% water soluble.",
      "specificationsTa": "60% சாம்பல் சத்து (பொட்டாசியம்), தானியங்கள் மற்றும் பழங்களின் தரம் உயர்த்தும் உரம்.",
      "optionType": "Buy",
      "price": "₹1,650",
      "priceUnit": "per 50kg bag",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹1,650",
      "wholesalePrice": "Govt Subsidized Rate",
      "packSize": "50 kg Bag",
      "availability": "Available",
      "bookingRequirements": "Essential for paddy panicle initiation, banana, sugarcane, and vegetables.",
      "bookingRequirementsTa": "நெல் கதிர் வரும் பருவம், வாழை மற்றும் கரும்புக்கு மிக முக்கியமான உரம்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "fertilizer-complex-20-20-0-13",
      "title": "Complex Fertilizer NPK 20:20:0:13 Ammonium Phosphate Sulphate",
      "titleTa": "காம்ப்ளக்ஸ் உரம் NPK 20:20:0:13 (கந்தகத்துடன்)",
      "image": "vivasayam/images/products/fertilizer-complex-20-20-0-13.jpg",
      "description": "Balanced high-performance complex with added 13% Sulphur, ideal for oilseeds (groundnut, sesame) and pulses.",
      "descriptionTa": "எண்ணெய் வித்துக்கள் (நிலக்கடலை, எள்) மற்றும் பயறு வகைகளுக்கு தேவையான தழை, மணி மற்றும் 13% கந்தக சத்து கொண்ட உரம்.",
      "specifications": "20% Nitrogen, 20% Phosphate, 13% Sulphur (S). Granular form, rapid nutrient uptake.",
      "specificationsTa": "20% தழைச்சத்து, 20% மணிச்சத்து, 13% கந்தகம், எண்ணெய் வித்துக்களில் எண்ணெய் அளவை அதிகரிக்கும்.",
      "optionType": "Buy",
      "price": "₹1,250",
      "priceUnit": "per 50kg bag",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹1,250",
      "wholesalePrice": "Bulk rates on order",
      "packSize": "50 kg Bag",
      "availability": "Available",
      "bookingRequirements": "Popularly used for groundnut, onion, garlic, and paddy top-dressing.",
      "bookingRequirementsTa": "நிலக்கடலை, வெங்காயம், பூண்டு மற்றும் நெல் பயிர்களுக்கு பரவலாக பயன்படுத்தப்படுகிறது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "fertilizer-watersoluble-19-19-19",
      "title": "Water Soluble NPK 19:19:19 (100% Drip & Foliar Grade 1 kg)",
      "titleTa": "100% நீரில் கரையும் உரம் NPK 19:19:19 (1 கிகி சொட்டுநீர்/இலைவழி)",
      "image": "vivasayam/images/products/fertilizer-watersoluble-19-19-19.jpg",
      "description": "Imported 100% water-soluble crystalline fertilizer for precision fertigation and quick-response foliar spraying.",
      "descriptionTa": "சொட்டுநீர் மற்றும் இலைவழி தெளிப்புக்கு ஏற்ற 100% நீரில் கரையும் அதிவிரைவு ஊட்டச்சத்து உரம்.",
      "specifications": "19% N, 19% P2O5, 19% K2O, Zero Sodium, Zero Chlorine, 100% water soluble.",
      "specificationsTa": "19% தழை, 19% மணி, 19% சாம்பல் சத்துக்கள் சம அளவில் அடங்கிய அதிதூய உரம்.",
      "optionType": "Buy",
      "price": "₹180",
      "priceUnit": "per 1kg pack",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹180",
      "wholesalePrice": "₹150 per kg (Bag of 25 kg = ₹3,750)",
      "packSize": "1 kg Pouch",
      "availability": "Available",
      "bookingRequirements": "Completely dissolves in water without residue. Does not choke drip emitters.",
      "bookingRequirementsTa": "சொட்டுநீர் துளைகளில் அடைப்பு ஏற்படுத்தாது. இலைவழியாக தெளித்தால் உடனடி பலன் கிடைக்கும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "micronutrient-tn-grade4",
      "title": "Tamil Nadu Government Grade-IV Micronutrient Mixture (10 kg)",
      "titleTa": "தமிழ்நாடு அரசு கிரேடு-IV நுண்ணூட்டக் கலவை (10 கிகி)",
      "image": "vivasayam/images/products/micronutrient-tn-grade4.jpg",
      "description": "State Department approved balanced multi-micronutrient mixture tailored specifically for Tamil Nadu soil conditions.",
      "descriptionTa": "தமிழ்நாட்டு மண் வளத்திற்கு ஏற்ப தயாரிக்கப்பட்டு அரசால் அங்கீகரிக்கப்பட்ட சரிவிகித நுண்ணூட்ட உரக் கலவை.",
      "specifications": "Contains Zinc, Iron, Manganese, Copper, Boron, and Molybdenum in chelated/mineral form.",
      "specificationsTa": "துத்தநாகம், இரும்பு, மாங்கனீசு, தாமிரம் மற்றும் போரான் சத்துக்கள் சரியான விகிதத்தில் அடங்கியுள்ளது.",
      "optionType": "Buy",
      "price": "₹480",
      "priceUnit": "per 10kg bucket",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹480",
      "wholesalePrice": "₹420 per 10kg (5+ buckets)",
      "packSize": "10 kg Bucket",
      "availability": "Available",
      "bookingRequirements": "Apply 10 kg per acre as basal soil application. Prevents multiple deficiency symptoms.",
      "bookingRequirementsTa": "ஏக்கருக்கு 10 கிகி அடியுரமாக இட வேண்டும். பயிர் ஆரோக்கியத்தை மேம்படுத்தும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "biofertilizer-trio-combo",
      "title": "Bio-Fertilizer Liquid Combo (Azospirillum + Phosphobacteria + Potash Mobilizer 3L)",
      "titleTa": "திரவ உயிர் உரங்கள் தொகுப்பு (அசோஸ்பைரில்லம் + பாஸ்போபாக்டீரியா + பொட்டாஷ் 3L)",
      "image": "vivasayam/images/products/biofertilizer-trio-combo.jpg",
      "description": "Live beneficial bacterial inoculants that fix atmospheric nitrogen, solubilize insoluble phosphate, and mobilize potash.",
      "descriptionTa": "காற்றில் உள்ள தழைச்சத்தை கிரகித்து, மண்ணில் உள்ள மணி மற்றும் சாம்பல் சத்துக்களை பயிருக்கு வழங்கும் உயிர் உரங்கள்.",
      "specifications": "1 x 1L Azospirillum, 1 x 1L Phosphobacteria, 1 x 1L KMB (Potash Mobilizing Bacteria), Min 1x10^8 CFU/ml.",
      "specificationsTa": "1 லி அசோஸ்பைரில்லம் + 1 லி பாஸ்போபாக்டீரியா + 1 லி பொட்டாஷ் பாக்டீரியா, அடர்த்தியான உயிரணுக்கள்.",
      "optionType": "Buy",
      "price": "₹450",
      "priceUnit": "per 3L combo",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹450",
      "wholesalePrice": "₹380 per combo (Box of 4 sets)",
      "packSize": "3 Litre Pack",
      "availability": "Available",
      "bookingRequirements": "Reduces chemical fertilizer requirement by 25%. Suitable for seed treatment, soil, and drip.",
      "bookingRequirementsTa": "ரசாயன உர செலவை 25% வரை குறைக்கும். விதை நேர்த்தி, மண் மற்றும் சொட்டுநீர் பாசனத்திற்கு ஏற்றது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "biopesticide-trichoderma",
      "title": "Bio-Fungicide – Trichoderma Viride (1 kg Powder)",
      "titleTa": "உயிர் பூஞ்சாணக்கொல்லி – ட்ரைக்கோடெர்மா விரிடி (1 கிகி)",
      "image": "vivasayam/images/products/biopesticide-trichoderma.jpg",
      "description": "Potent antagonistic fungal biocontrol agent that eradicates damping off, root rot, collar rot, and Fusarium wilt.",
      "descriptionTa": "வேர் அழுகல், கிழங்கு அழுகல் மற்றும் வாடல் நோய்களை உண்டாக்கும் தீமை செய்யும் பூஞ்சைகளை வேரறுக்கும் இயற்கை பூஞ்சாணம்.",
      "specifications": "TNAU isolate, 2x10^6 CFU/g, Talc formulation, 100% bio-safe, zero chemical residue.",
      "specificationsTa": "TNAU வீரிய ரகம், டால்க் பவுடர் வடிவம், மனிதர்களுக்கும் கால்நடைகளுக்கும் முற்றிலும் பாதுகாப்பானது.",
      "optionType": "Buy",
      "price": "₹120",
      "priceUnit": "per 1kg pack",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹120",
      "wholesalePrice": "₹95 per kg (25 kg bag = ₹2,375)",
      "packSize": "1 kg Pack",
      "availability": "Available",
      "bookingRequirements": "Mix 2.5 kg with 50 kg farmyard manure per acre before planting.",
      "bookingRequirementsTa": "ஏக்கருக்கு 2.5 கிகி ட்ரைக்கோடெர்மாவை 50 கிகி தொழுவுரத்துடன் கலந்து நிலத்தில் இட வேண்டும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "biopesticide-pseudomonas",
      "title": "Bio-Protectant – Pseudomonas Fluorescens (1 Litre Liquid)",
      "titleTa": "உயிர் எதிர் பாக்டீரியா – சூடோமோனாஸ் புளோரசன்ஸ் (1 லிட்டர்)",
      "image": "vivasayam/images/products/biopesticide-pseudomonas.jpg",
      "description": "Beneficial rhizobacteria that controls bacterial leaf blight, sheath rot, panicle blast, and downy mildew.",
      "descriptionTa": "நெல் இலை கருகல், குலை நோய், பாக்டீரியா அழுகல் நோய்களை தடுத்து பயிர் வளர்ச்சியை தூண்டும் நன்மை செய்யும் பாக்டீரியா.",
      "specifications": "Liquid formulation, 1x10^9 CFU/ml, Produces systemic resistance compounds and siderophores.",
      "specificationsTa": "திரவ வடிவம், அதிக ஆயுட்காலம், பயிர்களில் இயற்கையான நோய் எதிர்ப்பு சக்தியை உருவாக்கும்.",
      "optionType": "Buy",
      "price": "₹160",
      "priceUnit": "per 1L bottle",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹160",
      "wholesalePrice": "₹130 per litre (Box of 12L)",
      "packSize": "1 Litre Bottle",
      "availability": "Available",
      "bookingRequirements": "Dose: 500ml per acre for foliar spray, or 1L for drip irrigation.",
      "bookingRequirementsTa": "இலைவழியாக தெளிக்க ஏக்கருக்கு 500 மி.லி; சொட்டுநீர் மூலம் செலுத்த 1 லிட்டர் போதுமானது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "neem-oil-10000ppm",
      "title": "Pure Cold-Pressed Neem Oil EC 10,000 PPM (1 Litre)",
      "titleTa": "தூய வேப்பெண்ணெய் பூச்சிவிரட்டி EC 10,000 PPM (1 லிட்டர்)",
      "image": "vivasayam/images/products/neem-oil-10000ppm.jpg",
      "description": "Concentrated emulsifiable Azadirachtin organic bio-repellent for whiteflies, aphids, thrips, caterpillars, and mites.",
      "descriptionTa": "அசுவினி, தத்துப்பூச்சி, இலைப்பேன், வெள்ளை ஈக்கள் மற்றும் புழுக்களை இயற்கையாக விரட்டியடிக்கும் உயர் வீரிய வேப்பெண்ணெய்.",
      "specifications": "10,000 PPM Azadirachtin, Self-emulsifying formula (mixes directly in water without soap), 100% Organic.",
      "specificationsTa": "10,000 PPM அசாடிராக்டின், சோப் சேர்க்காமல் நேரடியாக நீரில் கரையும் எமல்சிபையர் கலவை.",
      "optionType": "Buy",
      "price": "₹450",
      "priceUnit": "per 1L bottle",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹450",
      "wholesalePrice": "₹380 per litre (Box of 10L)",
      "packSize": "1 Litre Bottle",
      "availability": "Available",
      "bookingRequirements": "Dilution: 2-3ml per litre of water. Safe for bees and beneficial ladybird beetles.",
      "bookingRequirementsTa": "ஒரு லிட்டர் தண்ணீருக்கு 2-3 மி.லி கலந்து தெளிக்கவும். நன்மை செய்யும் பூச்சிகளை பாதிக்காது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "copper-oxychloride-50wp",
      "title": "Broad Spectrum Fungicide – Copper Oxychloride 50% WP (500g)",
      "titleTa": "தாமிர பூஞ்சாணக்கொல்லி – காப்பர் ஆக்ஸிகுளோரைடு 50% WP (500 கிராம்)",
      "image": "vivasayam/images/products/copper-oxychloride-50wp.jpg",
      "description": "Standard contact protective fungicide & bactericide for leaf spots, fruit rot, canker, late blight, and die-back.",
      "descriptionTa": "இலைப்புள்ளி, காய் அழுகல், பாக்டீரியா கருகல் மற்றும் நுனி கருகல் நோய்களை கட்டுப்படுத்தும் சிறந்த காப்பர் மருந்து.",
      "specifications": "50% Metallic Copper content, Fine Wettable Powder (WP), High rain-fastness adhesion.",
      "specificationsTa": "50% உலோக தாமிர சத்து, நீரில் கரையும் தூள், இலைகளில் ஒட்டி நின்று நீண்ட நாட்கள் பாதுகாப்பு தரும்.",
      "optionType": "Buy",
      "price": "₹260",
      "priceUnit": "per 500g pack",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹260",
      "wholesalePrice": "₹480 per 1kg pack",
      "packSize": "500g Pack",
      "availability": "Available",
      "bookingRequirements": "Dosage: 2.5g per litre of water. Widely used for citrus, banana, mango and vegetables.",
      "bookingRequirementsTa": "1 லிட்டர் தண்ணீருக்கு 2.5 கிராம் கலந்து தெளிக்க வேண்டும். எலுமிச்சை, மாம்பழம், வாழைக்கு சிறந்தது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "soluble-calcium-nitrate-boron",
      "title": "Water Soluble Calcium Nitrate with Boron (100% Soluble 1 kg)",
      "titleTa": "கால்சியம் நைட்ரேட் போரான் உரம் (100% கரையும் 1 கிகி)",
      "image": "vivasayam/images/products/soluble-calcium-nitrate-boron.jpg",
      "description": "Prevents blossom end rot in tomato/chilli, strengthens plant cell walls, and eliminates fruit cracking in pomegranate/watermelon.",
      "descriptionTa": "தக்காளி, மிளகாயில் பூ அழுகல் மற்றும் காய் வெடிப்பை தடுத்து பழங்களின் தரம், எடை மற்றும் சேமிப்பு காலத்தை அதிகரிக்கும்.",
      "specifications": "15.5% Nitrogen (N), 18.8% Water Soluble Calcium (Ca), 0.3% Boron (B). 100% Soluble.",
      "specificationsTa": "15.5% தழைச்சத்து, 18.8% கால்சியம், 0.3% போரான் சத்துக்கள் இணைந்த அதிநவீன உரம்.",
      "optionType": "Buy",
      "price": "₹130",
      "priceUnit": "per 1kg pack",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹130",
      "wholesalePrice": "₹2,600 per 25kg bag",
      "packSize": "1 kg Pack",
      "availability": "Available",
      "bookingRequirements": "Essential during flowering and fruit setting stages. Soluble in water.",
      "bookingRequirementsTa": "பூக்கும் மற்றும் காய் பிடிக்கும் பருவத்தில் தெளிக்க அல்லது சொட்டுநீரில் செலுத்த சிறந்தது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    }
  ],
  "seed-shops": [
    {
      "id": "paddy-seeds-tnau",
      "title": "TNAU Certified Paddy Seeds (ADT 43, CO 51, CR 1009)",
      "titleTa": "TNAU சான்றளிக்கப்பட்ட நெல் விதைகள் (ADT 43, CO 51, CR 1009)",
      "image": "vivasayam/images/products/paddy-seeds-tnau.jpg",
      "description": "High-yielding, disease-resistant certified foundation paddy seeds with 90%+ germination viability.",
      "descriptionTa": "90%க்கும் அதிகமான முளைப்புத்திறன் கொண்ட, நோய் எதிர்ப்புத்திறன் மிக்க சான்றளிக்கப்பட்ட நெல் விதைகள்.",
      "specifications": "Certified Blue Tag, moisture < 12%, physical purity 98%, germination 90%+, 115–135 days duration.",
      "specificationsTa": "நீல நிற சான்றிதழ் அட்டை, ஈரப்பதம் 12%க்குள், தூய்மை 98%, முளைப்புத்திறன் 90%+, 115–135 நாட்கள் பயிர்.",
      "optionType": "Retail Purchase",
      "price": "₹38",
      "priceUnit": "per kg (30 kg bag: ₹1,140)",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Specify required variety and bag quantity in request notes. Bulk discounts for 10+ bags.",
      "bookingRequirementsTa": "தேவையான ரகம் மற்றும் மூட்டை எண்ணிக்கையை குறிப்பிடவும். 10 மூட்டைகளுக்கு மேல் சிறப்பு தள்ளுபடி.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "heritage-rice-seeds",
      "title": "Traditional Heritage Rice Seeds (Mappillai Samba, Karuppu Kavuni)",
      "titleTa": "பாரம்பரிய நெல் விதைகள் (மாப்பிள்ளை சம்பா, கருப்பு கவுனி, சீரக சம்பா)",
      "image": "vivasayam/images/products/heritage-rice-seeds.jpg",
      "description": "Nutrient-rich traditional heritage paddy seeds, drought-hardy and ideal for chemical-free natural farming.",
      "descriptionTa": "அதிக ஊட்டச்சத்து மற்றும் மருத்துவ குணம் கொண்ட, பூச்சி தாக்குதலை எதிர்க்கும் பாரம்பரிய நெல் விதைகள்.",
      "specifications": "Indigenous non-GMO seeds, unpolished native stock, high iron & zinc content, 150–160 days duration.",
      "specificationsTa": "நாட்டு பாரம்பரிய ரகம், மரபணு மாற்றமில்லாதது, அதிக இரும்பு & துத்தநாக சத்து, 150–160 நாட்கள்.",
      "optionType": "Retail Purchase",
      "price": "₹75",
      "priceUnit": "per kg",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Excellent for organic farmers. Pack sizes: 5 kg, 10 kg, 25 kg bags.",
      "bookingRequirementsTa": "இயற்கை விவசாயிகளுக்கு மிகவும் ஏற்றது. 5 கிலோ, 10 கிலோ, 25 கிலோ பைகளில் கிடைக்கும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "hybrid-vegetable-seeds",
      "title": "F1 Hybrid Vegetable Seed Kit (Tomato, Brinjal, Chilli, Bhendi)",
      "titleTa": "F1 வீரிய ஒட்டு காய்கறி விதை தொகுப்பு (தக்காளி, கத்தரி, மிளகாய், வெண்டை)",
      "image": "vivasayam/images/products/hybrid-vegetable-seeds.jpg",
      "description": "High-yield commercial hybrid vegetable seeds with vigorous germination and uniform fruit setting.",
      "descriptionTa": "அதிக காய்ப்பு மற்றும் சீரான காய்கள் தரும் வீரிய ஒட்டு காய்கறி விதைகள் தொகுப்பு.",
      "specifications": "Hermetically sealed foil packs (50g–100g), germination > 85%, treated with bio-protectant.",
      "specificationsTa": "காற்றுப்புகாத அலுமினிய உறைகள் (50–100 கிராம்), 85%க்கும் அதிக முளைப்புத்திறன், பாதுகாப்பு நேர்த்தி செய்யப்பட்டது.",
      "optionType": "Retail Purchase",
      "price": "₹250",
      "priceUnit": "per pack kit",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Store in cool, dry place away from direct sunlight.",
      "bookingRequirementsTa": "நேரடி வெயில் படாமல் குளிர்ந்த, உலர்ந்த இடத்தில் சேமிக்கவும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "certified-pulse-seeds",
      "title": "Certified Pulse Seeds (Black Gram VBN 8, Green Gram CO 8)",
      "titleTa": "சான்றளிக்கப்பட்ட உளுந்து & பாசிப்பயறு விதைகள் (VBN 8, CO 8)",
      "image": "vivasayam/images/products/certified-pulse-seeds.jpg",
      "description": "Drought-tolerant high-protein pulse seeds ideal for rice fallow and rainfed farming in Tamil Nadu.",
      "descriptionTa": "நெல் தரிசு மற்றும் மானாவாரிக்கு ஏற்ற, வறட்சியைத் தாங்கி வளரும் உயர் விளைச்சல் பயறு விதைகள்.",
      "specifications": "Certified foundation grade, Rhizobium inoculant compatible, 65–75 days maturity, resistant to Yellow Mosaic.",
      "specificationsTa": "சான்றளிக்கப்பட்ட தரம், மஞ்சள் நரம்பு தேமல் நோய் எதிர்ப்பு, 65–75 நாட்கள் முதிர்வு.",
      "optionType": "Retail Purchase",
      "price": "₹95",
      "priceUnit": "per kg",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Seed treatment with Trichoderma viride & Rhizobium recommended before sowing.",
      "bookingRequirementsTa": "விதைப்பதற்கு முன் டிரைக்கோடெர்மா விரிடி மற்றும் ரைசோபியம் கொண்டு விதை நேர்த்தி செய்யவும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "super-napier-slips",
      "title": "Super Napier CO-5 Fodder Stems & Slips",
      "titleTa": "சூப்பர் நேப்பியர் கோ-5 தீவனக் கரணைகள்",
      "image": "vivasayam/images/products/super-napier-slips.jpg",
      "description": "High crude protein multi-cut dairy cattle green fodder root slips and stem cuttings.",
      "descriptionTa": "கறவை மாடுகளின் பால் உற்பத்தியைப் பெருக்கும் அதிக புரதம் கொண்ட கோ-5 தீவன புல் கரணைகள்.",
      "specifications": "100 slips per bundle, crude protein 10–12%, up to 7–8 cuts per year, fast tillering.",
      "specificationsTa": "100 கரணைகள் கொண்ட கட்டு, 10–12% புரதச்சத்து, ஆண்டுக்கு 7–8 அறுவடைகள்.",
      "optionType": "Retail Purchase",
      "price": "₹150",
      "priceUnit": "per bundle (100 slips)",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Requires moist soil and assured irrigation during initial 30-day establishment.",
      "bookingRequirementsTa": "நடும் போது முதல் 30 நாட்களுக்கு போதுமான ஈரப்பதம் மற்றும் பாசன வசதி தேவை.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "paddy-seeds-bpt5204",
      "title": "Certified Paddy Seeds – BPT-5204 (Samba Masuri)",
      "titleTa": "சான்றளிக்கப்பட்ட நெல் விதைகள் – BPT-5204 (சம்பா மசூரி)",
      "image": "vivasayam/images/products/paddy-seeds-bpt5204.jpg",
      "description": "Premium certified foundation seeds for fine cooking rice, renowned for high market demand and excellent grain quality.",
      "descriptionTa": "சன்ன ரக அரிசிக்கு பெயர் பெற்ற சம்பா மசூரி சான்றளிக்கப்பட்ட முதல் தர விதை நெல், அதிக சந்தை விலை கொண்டது.",
      "specifications": "Duration: 140–145 days, Grain: Fine slender, Average Yield: 22–25 bags/acre, Certified by TNAU/SSCA.",
      "specificationsTa": "பயிர் காலம்: 140-145 நாட்கள், சன்ன ரகம், ஏக்கருக்கு சராசரி மகசூல்: 22-25 மூட்டைகள்.",
      "optionType": "Buy",
      "price": "₹85",
      "priceUnit": "per kg",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹2,125",
      "wholesalePrice": "₹1,950 per 25kg (5+ bags)",
      "packSize": "25 kg Bag",
      "availability": "Available",
      "bookingRequirements": "Certified germination test rate 92%+. Treated with bio-fungicide before packing.",
      "bookingRequirementsTa": "முளைப்புத்திறன் 92%க்கும் மேல். விதை நேர்த்தி செய்யப்பட்டது. உடனடி டெலிவரி.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "paddy-seeds-cr1009",
      "title": "Certified Paddy Seeds – CR-1009 Sub-1 (Savithri)",
      "titleTa": "சான்றளிக்கப்பட்ட நெல் விதைகள் – CR-1009 சப்-1 (சாவித்ரி)",
      "image": "vivasayam/images/products/paddy-seeds-cr1009.jpg",
      "description": "Submergence-tolerant flood-resistant long-duration paddy variety, capable of surviving 14 days under water.",
      "descriptionTa": "வெள்ளம் மற்றும் அதிக மழை காலங்களில் 14 நாட்கள் வரை நீரில் மூழ்கினாலும் அழுகாமல் தாங்கி வளரும் சப்-1 விதை நெல்.",
      "specifications": "Duration: 155 days, Grain: Medium White, Yield: 24–28 bags/acre, Resistant to lodging and salinity.",
      "specificationsTa": "பயிர் காலம்: 155 நாட்கள், நடுத்தர வெள்ளை தானியம், சாயாத தண்டு அமைப்பு, அதிக மகசூல் தரும்.",
      "optionType": "Buy",
      "price": "₹75",
      "priceUnit": "per kg",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹1,875",
      "wholesalePrice": "₹1,750 per 25kg (5+ bags)",
      "packSize": "25 kg Bag",
      "availability": "Available",
      "bookingRequirements": "Ideal for low-lying coastal and Cauvery delta Samba season.",
      "bookingRequirementsTa": "டெல்டா மற்றும் தாழ்வான நிலங்களில் சம்பா பருவ சாகுபடிக்கு மிகவும் உகந்தது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "heritage-rice-mappillai",
      "title": "Traditional Heritage Rice – Mappillai Samba Seeds",
      "titleTa": "பாரம்பரிய நெல் விதைகள் – மாப்பிள்ளைச் சம்பா",
      "image": "vivasayam/images/products/heritage-rice-mappillai.jpg",
      "description": "Ancient high-stamina organic red rice variety loaded with zinc, iron, and dietary fiber, naturally pest resistant.",
      "descriptionTa": "உடல் பலம், நரம்பு உறுதி மற்றும் நோய் எதிர்ப்பு சக்தி தரும் பாரம்பர்ய சிவப்பு அரிசி மாப்பிள்ளை சம்பா விதை நெல்.",
      "specifications": "Duration: 155–160 days, Tall crop (up to 5 ft), Zero synthetic fertilizer required, Drought tolerant.",
      "specificationsTa": "பயிர் காலம்: 155-160 நாட்கள், 5 அடி வரை உயரமாக வளரக்கூடியது, பூச்சி தாக்குதல் இல்லாத இயற்கை ரகம்.",
      "optionType": "Buy",
      "price": "₹95",
      "priceUnit": "per kg",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹950",
      "wholesalePrice": "₹850 per 10kg (10+ bags)",
      "packSize": "10 kg Pack",
      "availability": "Available",
      "bookingRequirements": "Organic certified seed. High straw yield for dairy farmers.",
      "bookingRequirementsTa": "இயற்கை விவசாய சான்றிதழ் பெற்றது. மாடுகளுக்கு சத்தான வைக்கோல் அதிகமாக கிடைக்கும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "heritage-rice-kavuni",
      "title": "Traditional Heritage Rice – Karuppu Kavuni (Black Rice)",
      "titleTa": "பாரம்பரிய நெல் விதைகள் – கருப்பு கவுனி",
      "image": "vivasayam/images/products/heritage-rice-kavuni.jpg",
      "description": "Rare medicinal black rice packed with anthocyanin antioxidants, low glycemic index, and premium market price.",
      "descriptionTa": "அதிக ஆன்டி-ஆக்ஸிடன்ட் மற்றும் மருத்துவ குணம் கொண்ட அரிய கருப்பு கவுனி விதை நெல், சந்தையில் அதிக மதிப்புடையது.",
      "specifications": "Duration: 145–150 days, Anthocyanin rich purple-black husk, High market price (₹160–200/kg paddy).",
      "specificationsTa": "பயிர் காலம்: 145-150 நாட்கள், மருத்துவ குணம் நிறைந்தது, குறைந்த சர்க்கரை அளவு உடைய அரிசி.",
      "optionType": "Buy",
      "price": "₹140",
      "priceUnit": "per kg",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹700",
      "wholesalePrice": "₹600 per 5kg",
      "packSize": "5 kg Pack",
      "availability": "Available",
      "bookingRequirements": "High germination tested. Traditional hand-harvested seed stock.",
      "bookingRequirementsTa": "உயர் முளைப்புத்திறன் பரிசோதிக்கப்பட்டது. கைமுறை அறுவடை மூலம் சுத்திகரிக்கப்பட்டது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "heritage-rice-poongar",
      "title": "Traditional Heritage Rice – Poongar (Women’s Health Rice)",
      "titleTa": "பாரம்பரிய நெல் விதைகள் – பூங்கார் (பெண்கள் நல அரிசி)",
      "image": "vivasayam/images/products/heritage-rice-poongar.jpg",
      "description": "Short-duration medicinal red rice, highly resilient to drought, salinity and flooding; renowned for women’s wellness.",
      "descriptionTa": "குறுகிய கால பாரம்பர்ய சிவப்பு ரகம், வறட்சி மற்றும் உவர் நிலத்தை தாங்கும் திறன் கொண்டது; தாய்மார்களுக்கு உகந்தது.",
      "specifications": "Duration: 70–80 days, Short duration, Saline & sodic soil tolerant, Red bold grain.",
      "specificationsTa": "பயிர் காலம்: 70-80 நாட்கள் மிக குறுகிய காலம், உவர் நிலத்திலும் செழித்து வளரும் ஆற்றல் கொண்டது.",
      "optionType": "Buy",
      "price": "₹90",
      "priceUnit": "per kg",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹900",
      "wholesalePrice": "₹800 per 10kg",
      "packSize": "10 kg Pack",
      "availability": "Available",
      "bookingRequirements": "Purity 99%, germination rate 94%. Fast growing traditional seed.",
      "bookingRequirementsTa": "99% தூய்மையானது, 94% முளைப்புத்திறன். குறுகிய கால இயற்கை விதை நெல்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "hybrid-maize-seeds",
      "title": "High-Yielding Hybrid Maize Seeds (NK-6240 Plus)",
      "titleTa": "அதிக மகசூல் தரும் வீரிய மக்காச்சோளம் விதைகள்",
      "image": "vivasayam/images/products/hybrid-maize-seeds.jpg",
      "description": "Heavy cob single-cross hybrid maize with excellent stay-green character, orange flint grains, and drought tolerance.",
      "descriptionTa": "பருமனான கதிர்கள் மற்றும் அடர்ந்த ஆரஞ்சு தானியங்கள் கொண்ட வீரிய ஒட்டு மக்காச்சோள விதை, வறட்சியை தாங்கும்.",
      "specifications": "Duration: 105–110 days, Plant Height: 200–220cm, Cob Length: 20–22cm, Yield: 35–40 quintals/acre.",
      "specificationsTa": "பயிர் காலம்: 105-110 நாட்கள், கதிர் நீளம்: 20-22 செ.மீ, ஏக்கருக்கு மகசூல்: 35-40 குவிண்டால் வரை.",
      "optionType": "Buy",
      "price": "₹260",
      "priceUnit": "per kg",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹1,040",
      "wholesalePrice": "₹980 per 4kg bag (10+ bags)",
      "packSize": "4 kg Pack (1 Acre)",
      "availability": "Available",
      "bookingRequirements": "Treated with Thiram & Imidacloprid for fall armyworm and soil pest protection.",
      "bookingRequirementsTa": "படைப்புழு மற்றும் மண் புழுக்களுக்கு எதிராக விதை நேர்த்தி செய்யப்பட்டது. ஏக்கருக்கு ஒரு பை போதும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "millet-samai-seeds",
      "title": "Certified Little Millet Seeds – Samai (CO-4)",
      "titleTa": "சான்றளிக்கப்பட்ட சாமை சிறுதானிய விதைகள் (CO-4)",
      "image": "vivasayam/images/products/millet-samai-seeds.jpg",
      "description": "Drought-hardy nutrient-rich minor millet suitable for dryland and rainfed cultivation with minimal irrigation.",
      "descriptionTa": "மானாவாரி மற்றும் குறைந்த நீர் வசதி கொண்ட நிலங்களுக்கு ஏற்ற வறட்சியைத் தாங்கும் சாமை சிறுதானிய விதைகள்.",
      "specifications": "Duration: 80–85 days, Rainfed/Irrigated, Rich in minerals & fiber, Certified seed quality.",
      "specificationsTa": "பயிர் காலம்: 80-85 நாட்கள், மானாவாரிக்கு ஏற்றது, தாது உப்புகள் மற்றும் நார்ச்சத்து நிறைந்தது.",
      "optionType": "Buy",
      "price": "₹110",
      "priceUnit": "per kg",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹550",
      "wholesalePrice": "₹480 per 5kg bag",
      "packSize": "5 kg Bag",
      "availability": "Available",
      "bookingRequirements": "Seed requirement: 4–5 kg per acre. Ready for immediate dispatch.",
      "bookingRequirementsTa": "ஏக்கருக்கு 4-5 கிகி விதை தேவைப்படும். நேரடி விதைப்புக்கு தயார் நிலையில் உள்ளது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "millet-varagu-seeds",
      "title": "Certified Kodo Millet Seeds – Varagu (CO-3)",
      "titleTa": "சான்றளிக்கப்பட்ட வரகு சிறுதானிய விதைகள் (CO-3)",
      "image": "vivasayam/images/products/millet-varagu-seeds.jpg",
      "description": "Hardy drought-tolerant indigenous millet with high calcium and iron content, immune to major pests.",
      "descriptionTa": "கால்சியம் மற்றும் இரும்புச்சத்து நிறைந்த வரகு விதைகள், பூச்சி நோய் தாக்குதல் இன்றி எளிதாக விளையும்.",
      "specifications": "Duration: 100–105 days, Drought resistant, Yield: 8–10 quintals/acre rainfed.",
      "specificationsTa": "பயிர் காலம்: 100-105 நாட்கள், வறட்சியை தாங்கும், ஏக்கருக்கு 8-10 குவிண்டால் மகசூல் தரும்.",
      "optionType": "Buy",
      "price": "₹105",
      "priceUnit": "per kg",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹525",
      "wholesalePrice": "₹460 per 5kg bag",
      "packSize": "5 kg Bag",
      "availability": "Available",
      "bookingRequirements": "Tested germination 90%+. Graded and moisture controlled.",
      "bookingRequirementsTa": "90%க்கும் அதிகமான முளைப்புத்திறன் கொண்டது. தரம் பிரிக்கப்பட்டு பாதுகாக்கப்பட்டது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "millet-thinai-seeds",
      "title": "Certified Foxtail Millet Seeds – Thinai (CO-7)",
      "titleTa": "சான்றளிக்கப்பட்ட தினை சிறுதானிய விதைகள் (CO-7)",
      "image": "vivasayam/images/products/millet-thinai-seeds.jpg",
      "description": "Golden foxtail millet loaded with beta-carotene, high protein, and excellent fodder quality for livestock.",
      "descriptionTa": "தங்க நிற தினை தானியங்கள், வைட்டமின் ஏ மற்றும் புரதம் நிறைந்தது; கால்நடைகளுக்கு சத்தான தீவனமும் தரும்.",
      "specifications": "Duration: 85–90 days, Golden yellow grain, Low glycemic index, Low water requirement.",
      "specificationsTa": "பயிர் காலம்: 85-90 நாட்கள், பொன்னிற தானியம், மிகக் குறைந்த தண்ணீரில் அதிக பலன் தரும்.",
      "optionType": "Buy",
      "price": "₹115",
      "priceUnit": "per kg",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹575",
      "wholesalePrice": "₹500 per 5kg bag",
      "packSize": "5 kg Bag",
      "availability": "Available",
      "bookingRequirements": "Cleaned, de-stoned, and packed in moisture-resistant bags.",
      "bookingRequirementsTa": "கல் மற்றும் தூசிகள் நீக்கப்பட்டு ஈரப்பதம் புகாத பைகளில் அடைக்கப்பட்டுள்ளது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "pulse-blackgram-vbn8",
      "title": "Certified Black Gram (Urad) Seeds – Vamban-8 (VBN-8)",
      "titleTa": "சான்றளிக்கப்பட்ட உளுந்து விதைகள் – வம்பன்-8 (VBN-8)",
      "image": "vivasayam/images/products/pulse-blackgram-vbn8.jpg",
      "description": "High-yielding bold black gram resistant to Yellow Mosaic Virus (YMV), suited for rice-fallow and rainfed conditions.",
      "descriptionTa": "மஞ்சள் தேமல் நோய்க்கு (YMV) எதிர்ப்பு திறன் கொண்ட வம்பன்-8 சான்றளிக்கப்பட்ட உளுந்து விதை, நெல் தரிசுக்கு ஏற்றது.",
      "specifications": "Duration: 65–70 days, Bold grain, Resistant to Mungbean Yellow Mosaic Virus, Yield: 4–5 q/acre.",
      "specificationsTa": "பயிர் காலம்: 65-70 நாட்கள், பெரிய தானியம், மஞ்சள் தேமல் நோய் தாக்காது, அதிக விளைச்சல்.",
      "optionType": "Buy",
      "price": "₹140",
      "priceUnit": "per kg",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹1,120",
      "wholesalePrice": "₹1,020 per 8kg pack",
      "packSize": "8 kg Pack (1 Acre)",
      "availability": "Available",
      "bookingRequirements": "Treated with Rhizobium and Trichoderma. Ready for sowing.",
      "bookingRequirementsTa": "ரைசோபியம் மற்றும் ட்ரைக்கோடெர்மா மூலம் விதை நேர்த்தி செய்யப்பட்டது. ஏக்கருக்கு ஒரு பை.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "pulse-greengram-co8",
      "title": "Certified Green Gram (Moong) Seeds – CO-8",
      "titleTa": "சான்றளிக்கப்பட்ட பாசிப்பயறு விதைகள் – CO-8",
      "image": "vivasayam/images/products/pulse-greengram-co8.jpg",
      "description": "Synchronous maturity green gram variety with shiny olive-green seeds, excellent for intercropping and sole crop.",
      "descriptionTa": "ஒரே நேரத்தில் சீராக முதிர்ச்சி அடையக்கூடிய பளபளப்பான பச்சை தானியங்களை கொண்ட பாசிப்பயறு விதை.",
      "specifications": "Duration: 60–65 days, Pod length: 7–8cm, High protein (24%), Certified Foundation Seed.",
      "specificationsTa": "பயிர் காலம்: 60-65 நாட்கள், 24% புரதச்சத்து, நெல் தரிசு மற்றும் ஊடுபயிருக்கு மிகவும் ஏற்றது.",
      "optionType": "Buy",
      "price": "₹150",
      "priceUnit": "per kg",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹1,200",
      "wholesalePrice": "₹1,100 per 8kg pack",
      "packSize": "8 kg Pack (1 Acre)",
      "availability": "Available",
      "bookingRequirements": "Germination rate 92%+, Physical purity 98%. Immediate delivery available.",
      "bookingRequirementsTa": "92% முளைப்புத்திறன், 98% தூய்மை. விதைப்புக்கு உகந்த தரமான விதைகள்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "pulse-redgram-brg4",
      "title": "Certified Red Gram (Tur/Toor) Seeds – BRG-4",
      "titleTa": "சான்றளிக்கப்பட்ட துவரை விதைகள் – BRG-4",
      "image": "vivasayam/images/products/pulse-redgram-brg4.jpg",
      "description": "Medium-duration branched red gram variety with high pod bearing, suited for intercrop with groundnut or cotton.",
      "descriptionTa": "அதிக கிளைகள் மற்றும் காய்கள் பிடிக்கும் தன்மை கொண்ட நடுத்தர கால துவரை விதை, ஊடுபயிராக நட சிறந்தது.",
      "specifications": "Duration: 130–140 days, Indeterminate habit, High dhal recovery (78%), Wilt resistant.",
      "specificationsTa": "பயிர் காலம்: 130-140 நாட்கள், வாடல் நோயை எதிர்க்கும் தன்மை, 78% பருப்பு கிடைக்கும்.",
      "optionType": "Buy",
      "price": "₹165",
      "priceUnit": "per kg",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹825",
      "wholesalePrice": "₹750 per 5kg pack",
      "packSize": "5 kg Pack",
      "availability": "Available",
      "bookingRequirements": "Suitable for broad bed and furrow system. Certified quality seed.",
      "bookingRequirementsTa": "பாத்தி மற்றும் பார் முறையில் விதைக்க ஏற்றது. சான்றளிக்கப்பட்ட விதை.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "veg-seed-kit-hybrid",
      "title": "Farm & Kitchen Garden Vegetable Seed Kit (10 Varieties)",
      "titleTa": "பண்ணை மற்றும் வீட்டுத் தோட்டம் காய்கறி விதை தொகுப்பு (10 ரகம்)",
      "image": "vivasayam/images/products/veg-seed-kit-hybrid.jpg",
      "description": "Premium collection of 10 hybrid vegetable seed packets: Tomato, Chilli, Brinjal, Bhendi, Bottle Gourd, Bitter Gourd, Snake Gourd, Cluster Beans, Radish, Coriander.",
      "descriptionTa": "10 வகையான உயர் விளைச்சல் கலப்பின காய்கறி விதைகள்: தக்காளி, மிளகாய், கத்தரி, வெண்டை, சுரைக்காய், பாகற்காய், புடலங்காய், கொத்தவரை, முள்ளங்கி, கொத்தமல்லி.",
      "specifications": "10 Individual Seed Pouches, High F1 Hybrid Vigor, Germination 85%+, Instructions leaflet included.",
      "specificationsTa": "10 தனித்தனி விதை பாக்கெட்டுகள், வீரிய ஒட்டு F1 விதைகள், 85%க்கும் அதிகமான முளைப்புத்திறன்.",
      "optionType": "Buy",
      "price": "₹350",
      "priceUnit": "per kit",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹350",
      "wholesalePrice": "₹280 per kit (Box of 10 kits)",
      "packSize": "10 Variety Box",
      "availability": "Available",
      "bookingRequirements": "Each variety packaged in airtight aluminum foil pouch for long shelf life.",
      "bookingRequirementsTa": "ஒவ்வொரு ரகமும் அலுமினியம் பாயில் பைகளில் அடைக்கப்பட்டு நீண்ட நாள் முளைப்புடன் இருக்கும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "cotton-seeds-bt-hybrid",
      "title": "Bt Cotton Hybrid Seeds (RCH-2 / Kaveri Jadoo)",
      "titleTa": "வீரிய ஒட்டு பி.டி பருத்தி விதைகள் (RCH-2 / காவேரி ஜாது)",
      "image": "vivasayam/images/products/cotton-seeds-bt-hybrid.jpg",
      "description": "Bollworm-resistant high-yielding hybrid cotton with large boll weight, easy picking, and high lint turnout.",
      "descriptionTa": "காய்ப்புழு தாக்குதலை தடுத்து அதிக எடையுள்ள பஞ்சு காய்கள் தரும் உயர் விளைச்சல் வீரிய பருத்தி விதைகள்.",
      "specifications": "Duration: 155–165 days, Staple Length: 30–32mm, High Micronaire, Drought & pest tolerant.",
      "specificationsTa": "பயிர் காலம்: 155-165 நாட்கள், நீண்ட பஞ்சு இழை நீளம், சுலபமாக பறிக்கக்கூடிய காய்கள்.",
      "optionType": "Buy",
      "price": "₹860",
      "priceUnit": "per packet",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹860",
      "wholesalePrice": "₹820 per packet (10+ packets)",
      "packSize": "450g Pouch + 120g Non-Bt Refugia",
      "availability": "Available",
      "bookingRequirements": "Standard Government authorized pricing. Genuine lot certification seal.",
      "bookingRequirementsTa": "அரசு நிர்ணயித்த விலை. அதிகாரப்பூர்வ சீல் வைக்கப்பட்டு உத்தரவாதத்துடன் வழங்கப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "fodder-napier-slips",
      "title": "Super Napier Grass Stem Slips (CO-5 High Protein Fodder)",
      "titleTa": "சூப்பர் நேப்பியர் தீவன புல் கரணைகள் (CO-5 உயர் புரத தீவனம்)",
      "image": "vivasayam/images/products/fodder-napier-slips.jpg",
      "description": "Fast-growing perennial green fodder grass with 16-18% crude protein, succulent stems, and 350-400 tonnes/ha/yr green fodder.",
      "descriptionTa": "கால்நடைகளுக்கு அதிக பால் சுரக்க உதவும் 16-18% புரதச்சத்து கொண்ட வற்றாத பசுந்தீவன புல் கரணைகள்.",
      "specifications": "Rooted Stem Cuttings / Slips, First cut in 75 days, subsequent cuts every 40-45 days, 8 cuts/year.",
      "specificationsTa": "வேர்விட்ட தண்டு கரணைகள், முதல் அறுவடை 75 நாட்களில், பின்னர் 45 நாட்களுக்கு ஒரு முறை, ஆண்டுக்கு 8 அறுவடை.",
      "optionType": "Buy",
      "price": "₹1.50",
      "priceUnit": "per stem slip",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹750 per 500 slips",
      "wholesalePrice": "₹1,200 per 1,000 slips",
      "packSize": "Bundle of 500 Slips",
      "availability": "Available",
      "bookingRequirements": "Freshly harvested mature 2-node rooted stem cuttings. Delivered moist in gunny bags.",
      "bookingRequirementsTa": "அறுவடை செய்யப்பட்ட புதிய 2-கணு கரணைகள் ஈரப்பதம் குறையாமல் அனுப்பி வைக்கப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    }
  ],
  "testing-maintenance": [
    {
      "id": "soil-testing-appt",
      "title": "NABL-Accredited 14-Parameter Complete Soil Health Test",
      "titleTa": "அங்கீகரிக்கப்பட்ட 14-அளவீட்டு முழு மண் பரிசோதனை",
      "image": "vivasayam/images/products/soil-testing-appt.jpg",
      "description": "Government-certified laboratory soil test covering macronutrients, micronutrients, pH, and electrical conductivity with fertilizer card.",
      "descriptionTa": "அரசு அங்கீகாரம் பெற்ற ஆய்வகத்தில் 14 வகையான முதன்மை மற்றும் நுண்ணூட்ட சத்துக்களுக்கான விரிவான மண் பரிசோதனை.",
      "specifications": "Test parameters: pH, EC, Organic Carbon, Available N, P, K, Sulphur, Zinc, Boron, Iron, Manganese, Copper with Soil Health Card.",
      "specificationsTa": "pH, உவர்தன்மை, கரிம கரிமச்சத்து, தழை, மணி, சாம்பல், கந்தகம், துத்தநாகம், போரான், இரும்பு, மாங்கனீசு பரிசோதனை அறிக்கை.",
      "optionType": "Testing",
      "price": "₹450",
      "priceUnit": "per soil sample",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Single Sample Laboratory Test",
      "availability": "Available",
      "bookingRequirements": "Sample pickup available from farm gate or drop-off at nearest partner centre. Report in 5 days.",
      "bookingRequirementsTa": "வயலிலிருந்தே மாதிரி பெற்றுக்கொள்ளப்படும். 5 வேலை நாட்களில் விரிவான அறிக்கை வாட்ஸ்அப்பில் அனுப்பப்படும்.",
      "providerName": "Tamil Nadu Central Agri Testing Lab",
      "providerInfo": "NABL Accredited Laboratory",
      "serviceLocations": [
        "Thanjavur",
        "Coimbatore",
        "Madurai",
        "Salem",
        "Tiruchirappalli",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "water-quality-testing",
      "title": "Agricultural Borewell & Canal Irrigation Water Testing",
      "titleTa": "விவசாய பாசன நீர் முழு தர பரிசோதனை",
      "image": "vivasayam/images/products/water-quality-testing.jpg",
      "description": "Laboratory chemical analysis of borewell, well, and river water to assess suitability for drip irrigation and crop sensitivity.",
      "descriptionTa": "பாசன நீரின் உவர்தன்மை, காரத்தன்மை மற்றும் சொட்டுநீர் அடைப்பை ஏற்படுத்தும் தாதுக்களை கண்டறியும் ஆய்வக பரிசோதனை.",
      "specifications": "Parameters: pH, EC, TDS, Sodium Absorption Ratio (SAR), Residual Sodium Carbonate (RSC), Chlorides, Sulfates, Hardness.",
      "specificationsTa": "pH, TDS உப்புத்தன்மை, சோடியம் உறிஞ்சுதல் விகிதம் (SAR), குளோரைடு, கடினத்தன்மை மற்றும் கார்பனேட் அளவுகள்.",
      "optionType": "Testing",
      "price": "₹350",
      "priceUnit": "per water sample",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Single Water Sample Analysis",
      "availability": "Available",
      "bookingRequirements": "Collect 1 liter in clean plastic bottle. Report includes filtration and treatment advice.",
      "bookingRequirementsTa": "சுத்தமான 1 லிட்டர் பாட்டிலில் நீர் மாதிரி சேகரிக்க வேண்டும். சொட்டுநீர் வடிகட்டி தேர்வுக்கான ஆலோசனையுடன் அறிக்கை.",
      "providerName": "Ground Water Quality Testing Cell",
      "providerInfo": "Certified Environmental & Water Quality Analysts",
      "serviceLocations": [
        "Villupuram",
        "Erode",
        "Tiruppur",
        "Namakkal",
        "Ramanathapuram",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "seed-quality-testing",
      "title": "Seed Germination Rate & Genetic Purity Testing",
      "titleTa": "விதை முளைப்புத்திறன் & தர சான்றிதழ் பரிசோதனை",
      "image": "vivasayam/images/products/seed-quality-testing.jpg",
      "description": "Pre-sowing laboratory test to evaluate germination percentage, seed vigor index, moisture content, and weed seed contamination.",
      "descriptionTa": "விதைப்பதற்கு முன் முளைப்புத்திறன் சதவீதம், ஈரப்பதம் மற்றும் தூய்மையை உறுதி செய்யும் ஆய்வக பரிசோதனை.",
      "specifications": "ISTA standard testing: Germination rate (%), moisture %, physical purity %, seed vigor test.",
      "specificationsTa": "அங்கீகரிக்கப்பட்ட முளைப்புத்திறன் %, ஈரப்பதம் %, தூய்மை % மற்றும் களை விதை கலப்பு பரிசோதனை.",
      "optionType": "Testing",
      "price": "₹250",
      "priceUnit": "per seed lot sample",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Seed Lot Sample",
      "availability": "Available",
      "bookingRequirements": "500g seed sample required. Results ready in 7 days.",
      "bookingRequirementsTa": "500 கிராம் விதை மாதிரி தேவை. 7 நாட்களில் முடிவு வெளியிடப்படும்.",
      "providerName": "State Seed Testing Laboratory",
      "providerInfo": "ISTA Certified Seed Analysts",
      "serviceLocations": [
        "Coimbatore",
        "Madurai",
        "Tiruchirappalli",
        "Salem",
        "Tirunelveli",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "fertilizer-recommendations",
      "title": "Crop-Specific Targeted Fertilizer & Micronutrient Prescription",
      "titleTa": "பயிருக்கு ஏற்ற துல்லிய உர பரிந்துரை அறிக்கை",
      "image": "vivasayam/images/products/fertilizer-recommendations.jpg",
      "description": "Targeted nutrient dosing calculation matching your expected harvest yield to prevent over-fertilization and save input expenses.",
      "descriptionTa": "நீங்கள் எதிர்பார்க்கும் மகசூலுக்கு ஏற்ப அதிகப்படியான உரச்செலவை குறைத்து துல்லிய உரை பரிந்துரை தயாரிக்கும் சேவை.",
      "specifications": "STCR (Soil Test Crop Response) equation based N-P-K recommendation, basal and split-dose timing plan.",
      "specificationsTa": "மண் ஆய்வு அடிப்படையிலான துல்லிய உர அளவு, அடி உரம் மற்றும் மேலுரம் இடும் கால அட்டவணை.",
      "optionType": "Service",
      "price": "₹200",
      "priceUnit": "per field prescription",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Single Field Prescription",
      "availability": "Available",
      "bookingRequirements": "Delivered digitally to your phone within 24 hours of submitting details.",
      "bookingRequirementsTa": "விவரங்களை சமர்ப்பித்த 24 மணி நேரத்திற்குள் உங்கள் மொபைலுக்கு டிஜிட்டல் முறையில் அனுப்பப்படும்.",
      "providerName": "AgriNutrient Prescription Bureau",
      "providerInfo": "Qualified Agricultural Chemists",
      "serviceLocations": [
        "Thanjavur",
        "Madurai",
        "Salem",
        "Cuddalore",
        "Tiruvarur",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "farm-machinery-repair",
      "title": "On-Field Tractor, Tiller & Harvester Mechanical Repair",
      "titleTa": "வயல்வெளி டிராக்டர், பவர் டில்லர் பழுதுநீக்கும் மெக்கானிக் சேவை",
      "image": "vivasayam/images/products/farm-machinery-repair.jpg",
      "description": "Emergency doorstep technician visits for engine troubleshooting, clutch issues, hydraulic lift repairs, and brake adjustments.",
      "descriptionTa": "டிராக்டர் மற்றும் அறுவடை இயந்திரங்களில் ஏற்படும் எஞ்சின், கியர்பாக்ஸ் மற்றும் ஹைட்ராலிக் பழுதுகளை வயலிலேயே சரிசெய்யும் சேவை.",
      "specifications": "Experienced mechanic dispatch with tool kit, diesel engine diagnostics, hydraulic pressure test, on-field breakdown rescue.",
      "specificationsTa": "டூல் கிட் உடன் மெக்கானிக் நேரில் வருகை, டீசல் எஞ்சின் பழுதுநீக்கல், ஹைட்ராலிக் பிரஷர் சோதனை, அவசர பழுதுநீக்கம்.",
      "optionType": "Service",
      "price": "₹600",
      "priceUnit": "visiting inspection fee",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Doorstep Mechanic Service",
      "availability": "Available",
      "bookingRequirements": "Technician visits within 3 hours. Spare parts charged at fair market MRP.",
      "bookingRequirementsTa": "3 மணி நேரத்திற்குள் மெக்கானிக் வருகை தருவார். உதிரிபாகங்கள் சந்தை விலையில் வழங்கப்படும்.",
      "providerName": "Agro Mech Emergency Repair Team",
      "providerInfo": "Factory-Trained Agricultural Mechanics",
      "serviceLocations": [
        "Thanjavur",
        "Tiruvarur",
        "Villupuram",
        "Salem",
        "Coimbatore",
        "Madurai",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "agri-equipment-maintenance",
      "title": "Sprayer, Rotavator & Implement Routine Servicing",
      "titleTa": "தெளிப்பான், ரோட்டாவேட்டர் & கருவிகள் காலமுறை பராமரிப்பு",
      "image": "vivasayam/images/products/agri-equipment-maintenance.jpg",
      "description": "Seasonal tune-up, greasing, blade sharpening, pressure checks, and washer replacement for power sprayers, weeders, and implements.",
      "descriptionTa": "விசைத்தெளிப்பான்கள், களை எடுக்கும் கருவிகள் மற்றும் ரோட்டாவேட்டர் பிளேடுகளை கூர்மைப்படுத்தி பராமரிக்கும் சேவை.",
      "specifications": "HTP pressure pump oil change, nozzle cleaning & calibration, rotavator gear oil replenishment, grease gun lubrication.",
      "specificationsTa": "HTP பம்ப் ஆயில் மாற்றம், நாசில் தூய்மை செய்தல், கியர் ஆயில் நிரப்புதல், கிரீஸ் லூப்ரிகேஷன்.",
      "optionType": "Service",
      "price": "₹450",
      "priceUnit": "per equipment serviced",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Implement Service",
      "availability": "Available",
      "bookingRequirements": "Drop off at local service hub or doorstep mobile van service available.",
      "bookingRequirementsTa": "உள்ளூர் சேவை மையத்தில் தரலாம் அல்லது நடமாடும் சேவை வாகனம் வயலுக்கு வரும்.",
      "providerName": "Grama Implement Care Workshop",
      "providerInfo": "Certified Agro Implement Technicians",
      "serviceLocations": [
        "Coimbatore",
        "Erode",
        "Tiruppur",
        "Salem",
        "Namakkal",
        "Dindigul",
        "All Districts"
      ],
      "isActive": true
    }
  ],
  "equipment-rental": [
    {
      "id": "tractor-50hp",
      "title": "Tractor (45–50 HP Multi-Utility)",
      "titleTa": "டிராக்டர் (45–50 HP பல்நோக்கு உழவு)",
      "image": "vivasayam/images/products/tractor-50hp.jpg",
      "description": "High-performance 4WD/2WD tractor suitable for plowing, haulage, rotavator, and all farming field operations.",
      "descriptionTa": "உழவு, ரோட்டாவேட்டர், டிரெய்லர் மற்றும் அனைத்து வயல் பணிகளுக்கும் ஏற்ற அதிக திறன் கொண்ட 4WD/2WD டிராக்டர்.",
      "specifications": "50 HP Engine, Dual Clutch, 8 Forward + 2 Reverse gears, 540 RPM PTO, Power Steering.",
      "specificationsTa": "50 HP எஞ்சின், இரட்டை கிளட்ச், 8 முன்னோக்கி + 2 பின்னோக்கி கியர்கள், பவர் ஸ்டீயரிங்.",
      "optionType": "Rental",
      "price": "₹800",
      "priceUnit": "per hour",
      "pricePerDay": "₹6,500 / day",
      "pricePerAcre": "₹1,200 / acre",
      "purchasePrice": "₹7,50,000",
      "wholesalePrice": "Contact for bulk rates",
      "packSize": "Single Tractor Unit",
      "availability": "Available",
      "bookingRequirements": "Minimum 2 hours booking. Operator included. Diesel charged at actuals or as agreed.",
      "bookingRequirementsTa": "குறைந்தபட்சம் 2 மணிநேர முன்பதிவு. ஓட்டுநர் உண்டு. டீசல் பயன்பாடு ஒப்பந்தப்படி.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "tractor-24hp-compact",
      "title": "Mini Tractor (24 HP Orchard & Inter-cultivation)",
      "titleTa": "மினி டிராக்டர் (24 HP தோட்டம் & இடை உழவு)",
      "image": "vivasayam/images/products/tractor-24hp-compact.jpg",
      "description": "Compact 4WD mini tractor designed for sugarcane, banana, orchard, coconut groves and inter-row cultivation.",
      "descriptionTa": "கரும்பு, வாழை, பழத்தோட்டம், தென்னந்தோப்பு மற்றும் பயிர் இடைவெளிகளில் எளிதாக உழவு செய்ய ஏற்ற 4WD மினி டிராக்டர்.",
      "specifications": "24 HP 3-Cylinder Diesel Engine, 4WD, Ultra Narrow Width (900mm), 6 Forward + 2 Reverse gears.",
      "specificationsTa": "24 HP 3-சிலிண்டர் டீசல் எஞ்சின், 4WD, குறுகிய அகலம் (900 மிமீ), தோட்ட பயிர்களுக்கு சிறந்தது.",
      "optionType": "Rental",
      "price": "₹550",
      "priceUnit": "per hour",
      "pricePerDay": "₹4,200 / day",
      "pricePerAcre": "₹900 / acre",
      "purchasePrice": "₹4,20,000",
      "wholesalePrice": "Contact for bulk hire",
      "packSize": "Single Mini Tractor",
      "availability": "Available",
      "bookingRequirements": "Minimum 2 hours booking. Experienced driver available on request.",
      "bookingRequirementsTa": "குறைந்தபட்சம் 2 மணிநேர முன்பதிவு. அனுபவமிக்க ஓட்டுநர் உடன் கிடைக்கும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "tractor-75hp-heavy",
      "title": "Heavy Duty Tractor (75 HP 4WD Deep Tillage)",
      "titleTa": "ஹெவி டியூட்டி டிராக்டர் (75 HP 4WD ஆழ உழவு)",
      "image": "vivasayam/images/products/tractor-75hp-heavy.jpg",
      "description": "High-capacity 75 HP 4WD tractor for subsoiler deep tilling, heavy laser leveling, and large-scale farming.",
      "descriptionTa": "ஆழமான உழவு, லேசர் நிலம் சமன்படுத்துதல் மற்றும் பெரும் பண்ணை வேலைகளுக்கான அதிநவீன 75 HP 4WD டிராக்டர்.",
      "specifications": "75 HP Turbocharged Engine, 4WD, Synchromesh Transmission, 2500 kg Hydraulic Lift Capacity.",
      "specificationsTa": "75 HP டர்போசார்ஜ் எஞ்சின், 4WD, 2500 கிகி தூக்கும் திறன் கொண்ட ஹைட்ராலிக் லிப்ட்.",
      "optionType": "Rental",
      "price": "₹1,400",
      "priceUnit": "per hour",
      "pricePerDay": "₹11,000 / day",
      "pricePerAcre": "₹2,100 / acre",
      "purchasePrice": "₹12,80,000",
      "wholesalePrice": "Contact for institutional lease",
      "packSize": "Heavy Tractor",
      "availability": "Available",
      "bookingRequirements": "Advance booking required 24 hours prior. Minimum 3 hours slot.",
      "bookingRequirementsTa": "24 மணிநேரத்திற்கு முன் முன்பதிவு செய்ய வேண்டும். குறைந்தபட்சம் 3 மணிநேரம்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "rotavator-7ft",
      "title": "Rotavator / Rotary Tiller (6–7 Feet Heavy Duty)",
      "titleTa": "ரோட்டாவேட்டர் / சுழல் உழவுக்கருவி (6–7 அடி)",
      "image": "vivasayam/images/products/rotavator-7ft.jpg",
      "description": "Heavy-duty rotary tiller for fine soil tilth, weed shredding, and seedbed preparation in wet & dry fields.",
      "descriptionTa": "ஈர மற்றும் உலர் நிலங்களில் உழவு, களை அழிப்பு மற்றும் விதைப்படுக்கை தயார் செய்ய உதவும் சுழல் உழவுக் கருவி.",
      "specifications": "48–54 L-type Boron steel blades, heavy gear-driven transmission, fits 45+ HP tractor.",
      "specificationsTa": "48–54 L-வடிவ போரான் எஃகு கத்திகள், ஹெவி-டியூட்டி கியர் டிரைவ், 45+ HP டிராக்டருக்கு ஏற்றது.",
      "optionType": "Rental",
      "price": "₹1,100",
      "priceUnit": "per hour",
      "pricePerDay": "₹8,500 / day",
      "pricePerAcre": "₹1,400 / acre",
      "purchasePrice": "₹1,35,000",
      "wholesalePrice": "₹1,20,000 (Bulk 3+)",
      "packSize": "Implement Attachment",
      "availability": "Available",
      "bookingRequirements": "Tractor attachment; suitable 45+ HP tractor required or book combo with tractor.",
      "bookingRequirementsTa": "டிராக்டர் இணைப்பு கருவி; 45+ HP டிராக்டருடன் இயக்கப்பட வேண்டும் அல்லது காம்போவாக முன்பதிவு செய்க.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "paddy-harvester",
      "title": "Combined Paddy Harvester (Rubber Track Crawler)",
      "titleTa": "நெல் அறுவடை இயந்திரம் (ரப்பர் டிராக்)",
      "image": "vivasayam/images/products/paddy-harvester.jpg",
      "description": "Track-type rubber crawler combined harvester for harvesting, threshing, and cleaning paddy in wet/marshy fields.",
      "descriptionTa": "ஈரமான மற்றும் சேற்று வயல்களில் எளிதாக இறங்கி நெல் அறுவடை, கதிரடித்தல், தூற்றுதல் செய்யும் ரப்பர் டிராக் இயந்திரம்.",
      "specifications": "75 HP Turbo Diesel, 2.0m cutter bar, rubber crawler tracks for waterlogged soil, 1200L grain tank.",
      "specificationsTa": "75 HP டர்போ டீசல், 2.0மீ கட்டர் பார், சேற்று வயல்களுக்கான ரப்பர் டிராக், 1200L தானிய தொட்டி.",
      "optionType": "Rental",
      "price": "₹2,600",
      "priceUnit": "per hour",
      "pricePerDay": "₹22,000 / day",
      "pricePerAcre": "₹2,800 / acre",
      "purchasePrice": "₹28,50,000",
      "wholesalePrice": "Contact for harvest contract",
      "packSize": "Harvester Unit",
      "availability": "Available",
      "bookingRequirements": "Slot booking strictly 48 hours prior. Operator and fuel options available.",
      "bookingRequirementsTa": "48 மணிநேரத்திற்கு முன் முன்பதிவு அவசியம். அனுபவமிக்க ஆபரேட்டர் உடன் வழங்கப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "laser-leveller",
      "title": "Laser Land Leveller",
      "titleTa": "லேசர் நில சமன்படுத்தும் கருவி",
      "image": "vivasayam/images/products/laser-leveller.jpg",
      "description": "Precision laser-guided scraper for uniform land levelling, saving 25–30% irrigation water and improving yield.",
      "descriptionTa": "துல்லியமான லேசர் வழிகாட்டுதல் மூலம் நிலத்தை மட்டமாக்கி, 25–30% பாசன நீரைச் சேமிக்கும் நவீன கருவி.",
      "specifications": "2.5m scraper bucket, dual-slope laser transmitter, 500m operating radius, automatic hydraulic mast.",
      "specificationsTa": "2.5மீ ஸ்கிராப்பர் பக்கெட், டூயல்-ஸ்லோப் லேசர் டிரான்ஸ்மிட்டர், ஆட்டோமேட்டிக் ஹைட்ராலிக் மாஸ்ட்.",
      "optionType": "Rental",
      "price": "₹3,000",
      "priceUnit": "per hour",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Field must be dry plowed once before laser levelling operations.",
      "bookingRequirementsTa": "லேசர் மட்டமாக்கும் பணிக்கு முன் நிலம் ஒருமுறை உழப்பட்டு உலர்ந்திருக்க வேண்டும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "multicrop-harvester-wheel",
      "title": "Multi-Crop Wheeled Harvester (Maize, Pulses, Wheat)",
      "titleTa": "மல்டி-கிராப் சக்கர அறுவடை இயந்திரம் (மக்காச்சோளம், பயறு)",
      "image": "vivasayam/images/products/multicrop-harvester-wheel.jpg",
      "description": "Wheeled harvester with interchangeable cutter headers for maize cob picking, grain threshing, and soybean/gram harvesting.",
      "descriptionTa": "மக்காச்சோளம், உளுந்து, பாசிப்பயறு, கோதுமை போன்ற பல பயிர்களை ஒரே நேரத்தில் அறுவடை செய்து தானியங்களை பிரிக்கும் சக்கர இயந்திரம்.",
      "specifications": "101 HP Ashok Leyland Engine, 14 ft Cutter Bar, Hydrostatic Drive, Grain Loss Monitor.",
      "specificationsTa": "101 HP அசோக் லேலண்ட் எஞ்சின், 14 அடி கட்டர் பார், ஹைட்ரோஸ்டேடிக் டிரைவ்.",
      "optionType": "Rental",
      "price": "₹2,800",
      "priceUnit": "per hour",
      "pricePerDay": "₹24,000 / day",
      "pricePerAcre": "₹3,000 / acre",
      "purchasePrice": "₹34,00,000",
      "wholesalePrice": "Contract available",
      "packSize": "Multi-crop Harvester",
      "availability": "Available",
      "bookingRequirements": "Requires wide field road access. Minimum 2 acres booking.",
      "bookingRequirementsTa": "விவசாய நிலத்திற்கு அகலமான சாலை வசதி தேவை. குறைந்தபட்சம் 2 ஏக்கர்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "power-tiller-14hp",
      "title": "Power Tiller (14–15 HP Multi-Speed)",
      "titleTa": "பவர் டில்லர் (14–15 HP மல்டி-ஸ்பீட்)",
      "image": "vivasayam/images/products/power-tiller-14hp.jpg",
      "description": "Versatile two-wheel walking tractor for wet wetland puddling, dry field tilling, and ridging in small farms.",
      "descriptionTa": "சிறு மற்றும் குறு விவசாயிகளின் வயல்களில் சேற்றுழவு, உலர் உழவு மற்றும் பாத்தி அமைக்க பயன்படும் இருசக்கர உழவு இயந்திரம்.",
      "specifications": "15 HP Water-cooled Diesel Engine, Rotary Tiller Attachment, 6 Forward + 2 Reverse gears.",
      "specificationsTa": "15 HP தண்ணீர் குளிர்வூட்டப்பட்ட டீசல் எஞ்சின், ரோட்டரி உழவு இணைப்பு, உழவுக்கு ஏற்றது.",
      "optionType": "Rental",
      "price": "₹450",
      "priceUnit": "per hour",
      "pricePerDay": "₹3,200 / day",
      "pricePerAcre": "₹850 / acre",
      "purchasePrice": "₹1,95,000",
      "wholesalePrice": "₹1,80,000 (Bulk 2+)",
      "packSize": "Self-propelled Unit",
      "availability": "Available",
      "bookingRequirements": "Easy to operate. Half-day or full-day bookings available.",
      "bookingRequirementsTa": "இயக்க எளிதானது. அரை நாள் அல்லது முழு நாள் முன்பதிவு செய்யலாம்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "mini-power-weeder-7hp",
      "title": "Mini Power Weeder & Cultivator (7 HP Petrol)",
      "titleTa": "மினி பவர் களை எடுக்கும் இயந்திரம் (7 HP பெட்ரோல்)",
      "image": "vivasayam/images/products/mini-power-weeder-7hp.jpg",
      "description": "Lightweight agile weeding machine for de-weeding and soil loosening in vegetables, cotton, turmeric and sugarcane.",
      "descriptionTa": "காய்கறிகள், பருத்தி, மஞ்சள் மற்றும் கரும்பு வரிசைகளில் களை எடுத்து மண்ணை கிளறி விட ஏற்ற இலகுரக கருவி.",
      "specifications": "7 HP 4-Stroke Petrol Engine, Adjustable Tilling Width (24 to 36 inches), Low Fuel Consumption.",
      "specificationsTa": "7 HP 4-ஸ்ட்ரோக் பெட்ரோல் எஞ்சின், மாற்றி அமைக்கக்கூடிய உழவு அகலம், குறைந்த எரிபொருள் செலவு.",
      "optionType": "Rental",
      "price": "₹300",
      "priceUnit": "per hour",
      "pricePerDay": "₹2,200 / day",
      "pricePerAcre": "₹650 / acre",
      "purchasePrice": "₹48,000",
      "wholesalePrice": "₹44,000 (Trade)",
      "packSize": "Compact Weeder",
      "availability": "Available",
      "bookingRequirements": "Comes with furrower, weeding blades and ditching attachments.",
      "bookingRequirementsTa": "களை எடுக்கும் கத்திகள் மற்றும் பாத்தி அமைக்கும் இணைப்புகளுடன் கிடைக்கும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "paddy-transplanter",
      "title": "Mechanical Paddy Transplanter",
      "titleTa": "நெல் நாற்று நடவு இயந்திரம்",
      "image": "vivasayam/images/products/paddy-transplanter.jpg",
      "description": "Mechanized rice transplanter for uniform mat nursery transplanting at ideal spacing with minimal labor.",
      "descriptionTa": "பாய்ப் பாத்தி நாற்றுகளைக் கொண்டு துல்லியமான இடைவெளியில் அதிவிரைவாக நடவு செய்யும் இயந்திரம்.",
      "specifications": "4-row walk-behind or 8-row ride-on, seedling depth 1–5 cm, hill spacing 12–18 cm.",
      "specificationsTa": "4 வரிசை / 8 வரிசை நடவு திறன், நடவு ஆழம் 1–5 செ.மீ, பயிர் இடைவெளி 12–18 செ.மீ.",
      "optionType": "Rental",
      "price": "₹1,500",
      "priceUnit": "per hour",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Mat nursery raised on plastic sheets or trays required for machine feeding.",
      "bookingRequirementsTa": "பாய்ப் பாத்தி முறையில் பிளாஸ்டிக் விரிப்புகளில் வளர்க்கப்பட்ட நாற்றுகள் தேவை.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "power-sprayer-knapsack",
      "title": "Knapsack Engine Power Sprayer (25L Tank)",
      "titleTa": "விசைத்தெளிப்பான் / பவர் ஸ்ப்ரேயர் (25 லிட்டர்)",
      "image": "vivasayam/images/products/power-sprayer-knapsack.jpg",
      "description": "High-pressure motorized knapsack backpack sprayer for foliar nutrition, crop pest control, and orchard spraying.",
      "descriptionTa": "பயிர்களுக்கு மருந்து தெளித்தல், இலைவழி உரம் அளித்தல் மற்றும் பூச்சி கட்டுப்பாட்டிற்கு உதவும் அதிக அழுத்த என்ஜின் ஸ்ப்ரேயர்.",
      "specifications": "2-Stroke / 4-Stroke 26cc Engine, Brass Pump, 15–25 bar pressure, 25L chemical-resistant tank.",
      "specificationsTa": "26cc எஞ்சின், பித்தளை பம்ப், 15-25 பார் அழுத்தம், 25L மருந்து தொட்டி.",
      "optionType": "Rental",
      "price": "₹250",
      "priceUnit": "per day",
      "pricePerDay": "₹250 / day",
      "pricePerAcre": "₹150 / acre",
      "purchasePrice": "₹8,500",
      "wholesalePrice": "₹7,500 (Bulk 5+)",
      "packSize": "Backpack Sprayer",
      "availability": "Available",
      "bookingRequirements": "Available on daily rental. High pressure spray gun and 3-nozzle lance provided.",
      "bookingRequirementsTa": "நாள் வாடகைக்கு கிடைக்கும். உயர் அழுத்த ஸ்ப்ரே கன் மற்றும் 3 முனை பைப் வழங்கப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "boom-sprayer-tractor",
      "title": "Tractor Mounted Boom Sprayer (400L / 12m Boom)",
      "titleTa": "டிராக்டர் பூம் ஸ்ப்ரேயர் (400L தொட்டி / 12 மீ வீச்சு)",
      "image": "vivasayam/images/products/boom-sprayer-tractor.jpg",
      "description": "Large acreage high-speed uniform crop sprayer with folding boom arms covering 12 meters per pass.",
      "descriptionTa": "குறுகிய நேரத்தில் பல ஏக்கர் பரப்பளவில் சீராக மருந்து தெளிக்க உதவும் 12 மீட்டர் அகல பூம் ஸ்ப்ரேயர்.",
      "specifications": "400 Litre Polyethylene Tank, Triple Diaphragm Pump, 24 Anti-drip nozzles, PTO driven.",
      "specificationsTa": "400 லிட்டர் தொட்டி, 24 சொட்டு எதிர்ப்பு நாசில்கள், PTO மூலம் இயங்கும் பிஸ்டன் பம்ப்.",
      "optionType": "Rental",
      "price": "₹750",
      "priceUnit": "per hour",
      "pricePerDay": "₹5,800 / day",
      "pricePerAcre": "₹350 / acre",
      "purchasePrice": "₹1,65,000",
      "wholesalePrice": "₹1,50,000",
      "packSize": "Tractor Mount",
      "availability": "Available",
      "bookingRequirements": "Tractor PTO driven. Experienced operator handles precision spraying.",
      "bookingRequirementsTa": "டிராக்டர் PTO மூலம் இயங்கும். சீரான மருந்து தெளிப்புக்கு மிகவும் ஏற்றது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "battery-sprayer-16l",
      "title": "12V Battery Backpack Sprayer (16 Litres)",
      "titleTa": "பேட்டரி ஸ்ப்ரேயர் (16 லிட்டர் 12V)",
      "image": "vivasayam/images/products/battery-sprayer-16l.jpg",
      "description": "Zero-noise, effort-free rechargeable battery sprayer for vegetable gardens, floriculture, and small holdings.",
      "descriptionTa": "எளிதான பராமரிப்பு மற்றும் சத்தம் இல்லாத ரீசார்ஜபிள் பேட்டரி ஸ்ப்ரேயர், சிறு பண்ணைகளுக்கு ஏற்றது.",
      "specifications": "12V 12Ah Lithium-ion / Lead battery, 6 hours continuous spraying on single charge, telescopic lance.",
      "specificationsTa": "12V 12Ah பேட்டரி, ஒரு முறை சார்ஜ் செய்தால் 6 மணிநேரம் தொடர்ச்சியாக இயங்கும்.",
      "optionType": "Rental",
      "price": "₹150",
      "priceUnit": "per day",
      "pricePerDay": "₹150 / day",
      "pricePerAcre": "₹90 / acre",
      "purchasePrice": "₹3,200",
      "wholesalePrice": "₹2,600 (Wholesale 10+)",
      "packSize": "Portable Sprayer",
      "availability": "Available",
      "bookingRequirements": "Supplied with fast charger and multiple nozzle types.",
      "bookingRequirementsTa": "வேகமான சார்ஜர் மற்றும் பல்வேறு முனை நாசில்களுடன் வழங்கப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "cultivator-9tyne",
      "title": "Rigid / Spring Loaded Cultivator (9-Tyne)",
      "titleTa": "கலப்பை / கொழுக்கலப்பை (9 கொத்து)",
      "image": "vivasayam/images/products/cultivator-9tyne.jpg",
      "description": "Essential secondary tillage implement for breaking soil crust, aerating soil, and eradicating deep weed roots.",
      "descriptionTa": "மண்ணை இளக்கி காற்றோட்டமாக்கவும், ஆழமான களை வேர்களை அகற்றவும் உதவும் 9-கொத்து கலப்பை.",
      "specifications": "Heavy duty channel frame, high carbon forged steel shovels, spring suspension for rocky soil.",
      "specificationsTa": "ஹெவி டியூட்டி பிரேம், உறுதியான கார்பன் எஃகு கொழுக்கள், கற்கள் நிறைந்த நிலத்திற்கும் ஏற்றது.",
      "optionType": "Rental",
      "price": "₹750",
      "priceUnit": "per hour",
      "pricePerDay": "₹5,500 / day",
      "pricePerAcre": "₹950 / acre",
      "purchasePrice": "₹42,000",
      "wholesalePrice": "₹38,000",
      "packSize": "Implement",
      "availability": "Available",
      "bookingRequirements": "Compatible with all 35+ HP tractors. Available immediately.",
      "bookingRequirementsTa": "அனைத்து 35+ HP டிராக்டர்களுக்கும் பொருந்தும். உடனடியாக கிடைக்கும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "spring-cultivator-11tyne",
      "title": "Heavy Spring Cultivator (11-Tyne Duckfoot)",
      "titleTa": "ஹெவி ஸ்பிரிங் கலப்பை (11 கொத்து வாத்துக்கால்)",
      "image": "vivasayam/images/products/spring-cultivator-11tyne.jpg",
      "description": "Wide-coverage spring-loaded cultivator with reversible duckfoot shovels for stony and hardpan farmland.",
      "descriptionTa": "கடினமான மற்றும் பாறை கலந்த நிலங்களில் உழவு செய்ய உதவும் 11-கொத்து ஸ்பிரிங் வாத்துக்கால் கலப்பை.",
      "specifications": "11 Spring Loaded Tynes, 75mm x 40mm channel frame, reversible forged points.",
      "specificationsTa": "11 ஸ்பிரிங் கொத்துக்கள், இருபுறமும் பயன்படுத்தக்கூடிய கடின எஃகு புள்ளிகள்.",
      "optionType": "Rental",
      "price": "₹850",
      "priceUnit": "per hour",
      "pricePerDay": "₹6,200 / day",
      "pricePerAcre": "₹1,050 / acre",
      "purchasePrice": "₹52,000",
      "wholesalePrice": "₹47,000",
      "packSize": "Implement",
      "availability": "Available",
      "bookingRequirements": "45+ HP tractor required. Minimum 2 hours slot.",
      "bookingRequirementsTa": "45+ HP டிராக்டர் தேவை. குறைந்தபட்சம் 2 மணிநேர முன்பதிவு.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "mb-plough-hydraulic",
      "title": "Hydraulic Reversible MB Plough (2-Bottom / 3-Bottom)",
      "titleTa": "ஹைட்ராலிக் மவுல்ட்போர்டு கொழு கலப்பை",
      "image": "vivasayam/images/products/mb-plough-hydraulic.jpg",
      "description": "Deep soil inversion plough that completely buries surface trash and weed seeds, improving water infiltration.",
      "descriptionTa": "மேல் மண்ணை முழுமையாக புரட்டிப் போட்டு பயிர் கழிவுகளை மண்ணிற்குள் புதைக்கும் ஹைட்ராலிக் உழவுக்கலப்பை.",
      "specifications": "Boron steel moldboards, hydraulic rollover cylinder for effortless end-of-row reversal.",
      "specificationsTa": "போரான் எஃகு மவுல்ட்போர்டுகள், சுலபமாக திசை மாற்ற உதவும் ஹைட்ராலிக் ரோல்ஓவர் சிலிண்டர்.",
      "optionType": "Rental",
      "price": "₹1,200",
      "priceUnit": "per hour",
      "pricePerDay": "₹9,000 / day",
      "pricePerAcre": "₹1,600 / acre",
      "purchasePrice": "₹1,45,000",
      "wholesalePrice": "₹1,32,000",
      "packSize": "Deep Tillage Unit",
      "availability": "Available",
      "bookingRequirements": "Tractor with dual auxiliary spool valves required. Best suited for post-harvest primary tillage.",
      "bookingRequirementsTa": "அறுவடைக்கு பின் நிலத்தை தயார் செய்ய மிகச் சிறந்தது. 50+ HP டிராக்டர் தேவை.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "disc-harrow-heavy",
      "title": "Trailed Offset Heavy Disc Harrow (14–16 Discs)",
      "titleTa": "டிஸ்க் ஹாரோ / தட்டு கலப்பை (14–16 தட்டுகள்)",
      "image": "vivasayam/images/products/disc-harrow-heavy.jpg",
      "description": "Heavy disc harrow for pulverizing soil clods, cutting crop stubble (cotton/maize stalks), and mixing manure.",
      "descriptionTa": "கடினமான மண் கட்டிகளை உடைக்கவும், பருத்தி மற்றும் சோள தட்டுகளை துண்டு துண்டாக வெட்டி மண்ணில் கலக்கவும் ஏற்றது.",
      "specifications": "High-carbon notched and plain discs (22-inch diameter), heavy oil-sealed bearing spools.",
      "specificationsTa": "22 அங்குல உயர் கார்பன் வெட்டு தட்டுகள், ஆயில் சீல் செய்யப்பட்ட உறுதியான பேரிங்குகள்.",
      "optionType": "Rental",
      "price": "₹1,000",
      "priceUnit": "per hour",
      "pricePerDay": "₹7,500 / day",
      "pricePerAcre": "₹1,300 / acre",
      "purchasePrice": "₹98,000",
      "wholesalePrice": "₹90,000",
      "packSize": "Heavy Harrow",
      "availability": "Available",
      "bookingRequirements": "Ideal for clod crushing after deep plowing. Requires 45+ HP tractor.",
      "bookingRequirementsTa": "ஆழ உழவுக்கு பின் மண் கட்டிகளை பொடியாக்கி சமன் செய்ய சிறந்தது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "seed-drill-planter",
      "title": "Automatic Seed-Cum-Fertilizer Drill (9-Row Planter)",
      "titleTa": "விதை மற்றும் உரமிடும் இயந்திரம் (9 வரிசை)",
      "image": "vivasayam/images/products/seed-drill-planter.jpg",
      "description": "Precision planter that places seeds and base fertilizers simultaneously at calibrated depth and spacing.",
      "descriptionTa": "ஒரே நேரத்தில் விதை மற்றும் உரங்களை சரியான இடைவெளி மற்றும் ஆழத்தில் விதைக்கும் தானியங்கி விதைப்புக் கருவி.",
      "specifications": "9-Row Fluted Roller Mechanism, separate seed & fertilizer hoppers, depth control wheels.",
      "specificationsTa": "9 வரிசை தானியங்கி விதைப்பு, தனித்தனி விதை மற்றும் உரப் பெட்டிகள், ஆழ கட்டுப்பாட்டு சக்கரங்கள்.",
      "optionType": "Rental",
      "price": "₹900",
      "priceUnit": "per hour",
      "pricePerDay": "₹6,800 / day",
      "pricePerAcre": "₹1,100 / acre",
      "purchasePrice": "₹78,000",
      "wholesalePrice": "₹72,000",
      "packSize": "Planter Unit",
      "availability": "Available",
      "bookingRequirements": "Calibrated for groundnut, pulses, maize, wheat, and millets. Saves 30% seed cost.",
      "bookingRequirementsTa": "நிலக்கடலை, பயறு, மக்காச்சோளம் மற்றும் சிறுதானியங்களுக்கு ஏற்றது. விதை வீணாவதை தடுக்கும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "paddy-transplanter-4row",
      "title": "Paddy Transplanter (4-Row / 6-Row Ride-On)",
      "titleTa": "நெல் நாற்று நடவு இயந்திரம் (4 வரிசை / 6 வரிசை)",
      "image": "vivasayam/images/products/paddy-transplanter-4row.jpg",
      "description": "Self-propelled rice transplanter ensuring uniform row-to-row spacing, optimal hill density, and higher yields.",
      "descriptionTa": "நெல் நாற்றுகளை சீரான வரிசை மற்றும் இடைவெளியில் அதிவேகமாக நடவு செய்யும் தானியங்கி இயந்திரம்.",
      "specifications": "Rotary Planting Arm, Mat seedling type, 30cm row spacing, planting speed up to 1.5 m/s.",
      "specificationsTa": "சுழல் நடவு கை அமைப்பு, பாய் நாற்று முறைக்கு ஏற்றது, 30 செ.மீ வரிசை இடைவெளி, அதிவேக நடவு.",
      "optionType": "Rental",
      "price": "₹2,200",
      "priceUnit": "per hour",
      "pricePerDay": "₹18,000 / day",
      "pricePerAcre": "₹2,500 / acre",
      "purchasePrice": "₹4,25,000",
      "wholesalePrice": "Contract available",
      "packSize": "Ride-on Planter",
      "availability": "Available",
      "bookingRequirements": "Mat nursery trays must be prepared 15-18 days in advance. Certified operator provided.",
      "bookingRequirementsTa": "பாய் நாற்றங்கால் தயார் செய்திருக்க வேண்டும். பயிற்சி பெற்ற ஆப்ரேட்டர் உடன் வழங்கப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "tractor-trailer-tipping",
      "title": "Hydraulic Tipping Tractor Trailer (3–5 Ton)",
      "titleTa": "ஹைட்ராலிக் டிப்பிங் டிராக்டர் டிரெய்லர் (3–5 டன்)",
      "image": "vivasayam/images/products/tractor-trailer-tipping.jpg",
      "description": "Heavy structural steel tipping trolley for farm transport of harvested produce, sugarcane, manure, and gravel.",
      "descriptionTa": "விவசாய விளைபொருட்கள், கரும்பு, உரம் மற்றும் மண் கொண்டு செல்ல பயன்படும் ஹைட்ராலிக் டிப்பிங் டிரெய்லர்.",
      "specifications": "Heavy Leaf Spring Suspension, Hydraulic Ram for instant rear unloading, 12-ply nylon tyres.",
      "specificationsTa": "ஹெவி லீப் ஸ்பிரிங் சஸ்பென்ஷன், சுலபமாக பின்புறம் கொட்டும் ஹைட்ராலிக் ரேம், உறுதியான டயர்கள்.",
      "optionType": "Rental",
      "price": "₹400",
      "priceUnit": "per hour",
      "pricePerDay": "₹2,800 / day",
      "pricePerAcre": "Contact for haulage",
      "purchasePrice": "₹1,85,000",
      "wholesalePrice": "₹1,70,000",
      "packSize": "Tipping Trolley",
      "availability": "Available",
      "bookingRequirements": "Available on hourly or trip basis. Standard tractor hitch pin included.",
      "bookingRequirementsTa": "மணிநேரம் அல்லது நடை அடிப்படையில் வாடகைக்கு கிடைக்கும். உறுதியான அமைப்பு.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "brush-cutter-4stroke",
      "title": "Heavy Duty Petrol Brush & Weed Cutter (4-Stroke 50cc)",
      "titleTa": "பெட்ரோல் புல் & புதர் வெட்டும் கருவி (4-ஸ்ட்ரோக் 50cc)",
      "image": "vivasayam/images/products/brush-cutter-4stroke.jpg",
      "description": "Multi-purpose brush cutter with interchangeable 3-tooth blade, circular saw, and nylon trimmer head.",
      "descriptionTa": "வரப்புகள், தோட்டங்கள் மற்றும் முள் புதர்களை சுலபமாக வெட்டி சுத்தப்படுத்த உதவும் உயர் திறன் பெட்ரோல் கருவி.",
      "specifications": "50cc 4-Stroke Honda-type Engine, Low Vibration Shaft, 3T Steel Blade + 80T Wood Blade + Tap & Go.",
      "specificationsTa": "50cc 4-ஸ்ட்ரோக் என்ஜின், குறைந்த அதிர்வு, 3-பல் எஃகு கத்தி மற்றும் நைலான் ரோப் இணைப்புகள்.",
      "optionType": "Rental",
      "price": "₹350",
      "priceUnit": "per day",
      "pricePerDay": "₹350 / day",
      "pricePerAcre": "₹250 / acre",
      "purchasePrice": "₹16,500",
      "wholesalePrice": "₹14,000 (Bulk 3+)",
      "packSize": "Handheld Machine",
      "availability": "Available",
      "bookingRequirements": "Safety goggles, shoulder harness and tool kit included. Petrol not included.",
      "bookingRequirementsTa": "பாதுகாப்பு கண்ணாடி மற்றும் தோள்பட்டை கவசத்துடன் வழங்கப்படும். நாள் வாடகைக்கு கிடைக்கும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "solar-pump-5hp",
      "title": "Solar Submersible Agricultural Pump System (5 HP DC)",
      "titleTa": "சூரிய ஒளி விவசாய பம்ப் சிஸ்டம் (5 HP DC)",
      "image": "vivasayam/images/products/solar-pump-5hp.jpg",
      "description": "High efficiency zero-electricity-bill solar borewell water pumping system with MPPT smart controller.",
      "descriptionTa": "மின்சார தட்டுப்பாடு இன்றி சூரிய ஒளி மூலம் போர்வெல் மற்றும் கிணறுகளில் இருந்து பாசன நீர் இறைக்கும் 5 HP சோலார் பம்ப்.",
      "specifications": "5 HP DC Submersible Pump, 4800W Mono-PERC Solar Panel Array, 45,000 Litres/Day Discharge at 70m.",
      "specificationsTa": "5 HP DC பம்ப், 4800W மோனோ சோலார் பேனல்கள், நாள் ஒன்றுக்கு 45,000 லிட்டர் நீர் வெளியேற்றும் திறன்.",
      "optionType": "Service",
      "price": "₹1,500",
      "priceUnit": "per service",
      "pricePerDay": "₹2,500 / day rental setup",
      "pricePerAcre": "Free consultation",
      "purchasePrice": "₹2,85,000 (Subsidy applicable)",
      "wholesalePrice": "₹2,60,000",
      "packSize": "Complete Solar Kit",
      "availability": "Available",
      "bookingRequirements": "Rental portable dewatering demo units or full turnkey solar installation available.",
      "bookingRequirementsTa": "வாடகைக்கு தற்காலிக பயன்பாட்டிற்கும் கிடைக்கும்; நிரந்தர அமைப்பிற்கும் ஆலோசனை வழங்கப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    }
  ],
  "transport-logistics": [
    {
      "id": "tractor-trailer-rental",
      "title": "Heavy Duty Tractor with Hydraulic Tipping Trailer (3 to 5 Tonne)",
      "titleTa": "ஹைட்ராலிக் டிராக்டர் டிரெய்லர் வாடகை (3 முதல் 5 டன்)",
      "image": "vivasayam/images/products/tractor-trailer-rental.jpg",
      "description": "Powerful 50HP tractor with hydraulic dump trailer for moving harvested paddy, sugarcane, manure, sand, and heavy agricultural goods.",
      "descriptionTa": "நெல், கரும்பு, உரம் மற்றும் கனரக விவசாய பொருட்களை ஏற்றிச் செல்ல 50HP ஹைட்ராலிக் டிராக்டர் டிரெய்லர் வாடகைக்கு.",
      "specifications": "5-tonne hydraulic tipping bed, dual rear wheels, high clearance ground chassis, experienced driver included.",
      "specificationsTa": "5 டன் ஹைட்ராலிக் சாய்க்கும் டிரெய்லர், இரட்டை சக்கரங்கள், அனுபவமிக்க ஓட்டுநர் உடன் கிடைக்கும்.",
      "optionType": "Rental",
      "price": "₹700",
      "priceUnit": "per trip / hour",
      "pricePerDay": "₹4,500 / day",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Single Tractor & Trailer",
      "availability": "Available",
      "bookingRequirements": "Minimum 2 hours booking or per-trip contract available.",
      "bookingRequirementsTa": "குறைந்தபட்சம் 2 மணிநேர முன்பதிவு அல்லது நடை ஒப்பந்தம் செய்யலாம்.",
      "providerName": "Grama Vivasaya Logistics Hub",
      "providerInfo": "Verified Village Farm Vehicle Operators",
      "serviceLocations": [
        "Thanjavur",
        "Tiruvarur",
        "Nagapattinam",
        "Mayiladuthurai",
        "Cuddalore",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "harvest-crop-transport",
      "title": "Farm-Gate Harvested Paddy & Crop Bulk Haulage",
      "titleTa": "வயலில் இருந்து நெல் & பயிர்கள் மொத்த போக்குவரத்து",
      "image": "vivasayam/images/products/harvest-crop-transport.jpg",
      "description": "Dedicated bulk transportation of harvested grain directly from threshing floors to Direct Purchase Centres (DPCs), warehouses, or mills.",
      "descriptionTa": "களத்துமேட்டில் இருந்து நேரடி நெல் கொள்முதல் நிலையம் (DPC) அல்லது ஆலைகளுக்கு நெல் மூட்டைகளை ஏற்றிச் செல்லும் சேவை.",
      "specifications": "Heavy commercial lorries (10 to 16 tonne capacity), waterproof high-grade tarpaulin covers, digital weighment verification.",
      "specificationsTa": "10 முதல் 16 டன் கொள்ளளவு லாரிகள், மழைநீர் புகாத தார்ப்பாய் மூடி, எடை சரிபார்ப்பு வசதி.",
      "optionType": "Service",
      "price": "₹35",
      "priceUnit": "per bag (75kg)",
      "pricePerDay": "₹1,800 / trip (up to 20 km)",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Load / Per Bag",
      "availability": "Available",
      "bookingRequirements": "Advance booking during harvest season recommended. Covers all DPC routes.",
      "bookingRequirementsTa": "அறுவடை காலத்தில் முன்கூட்டியே முன்பதிவு செய்வது நல்லது. அனைத்து கொள்முதல் நிலையங்களுக்கும் செல்லும்.",
      "providerName": "Uzhavar Cargo Logistics",
      "providerInfo": "Official Mandi & DPC Transport Contractors",
      "serviceLocations": [
        "Thanjavur",
        "Tiruvarur",
        "Tiruchirappalli",
        "Madurai",
        "Villupuram",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "goods-vehicle-booking",
      "title": "Agricultural Goods Vehicle Booking (Tata Ace / Pickup 1.5 Tonne)",
      "titleTa": "விவசாய மினி லாரி / பிக்கப் வாகனம் வாடகை (1.5 டன்)",
      "image": "vivasayam/images/products/goods-vehicle-booking.jpg",
      "description": "Reliable mini commercial trucks for carrying vegetable crates, fruit baskets, seeds, fertilizers, and farm equipment.",
      "descriptionTa": "காய்கறி கூடைகள், பழங்கள், விதை மூட்டைகள் மற்றும் உரங்களை எடுத்துச் செல்ல 1.5 டன் மினி சரக்கு வாகனம்.",
      "specifications": "1.5 Tonne payload capacity, side safety railings, covered canopy option for rain protection, GPS tracked vehicle.",
      "specificationsTa": "1.5 டன் எடை தாங்கும் திறன், பக்கவாட்டு பாதுகாப்பு கம்பிகள், மழை பாதுகாப்பு கூரை, ஜி.பி.எஸ் இணைப்பு.",
      "optionType": "Rental",
      "price": "₹1,200",
      "priceUnit": "base fare (includes 30 km)",
      "pricePerDay": "₹3,200 / day",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Single Mini Truck Trip",
      "availability": "Available",
      "bookingRequirements": "Additional distance charged at ₹18 per km beyond base 30 km.",
      "bookingRequirementsTa": "அடிப்படை 30 கி.மீ தாண்டி செல்லும் ஒவ்வொரு கி.மீ-க்கும் ₹18 வசூலிக்கப்படும்.",
      "providerName": "FastAgri Transport Network",
      "providerInfo": "Verified Commercial Goods Vehicle Fleet",
      "serviceLocations": [
        "Coimbatore",
        "Madurai",
        "Salem",
        "Tiruchirappalli",
        "Tirunelveli",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "farm-to-market-transport",
      "title": "Scheduled Farm-to-Uzhavar Sandhai Daily Morning Transit",
      "titleTa": "உழவர் சந்தைக்கான அதிகாலை தினசரி போக்குவரத்து சேவை",
      "image": "vivasayam/images/products/farm-to-market-transport.jpg",
      "description": "Regular early-morning farm-gate pickup of freshly harvested vegetables and flowers, transported directly to urban Uzhavar Sandhais.",
      "descriptionTa": "அதிகாலையில் பறிக்கப்பட்ட காய்கறிகள் மற்றும் பூக்களை வயலில் இருந்து நேரடியாக உழவர் சந்தைக்கு கொண்டு சேர்க்கும் சேவை.",
      "specifications": "Ventilated crates arrangement, timely 4:00 AM delivery to market stalls, shared logistics for smallholder farmers.",
      "specificationsTa": "காற்றோட்டமான கூடை வைக்கும் வசதி, காலை 4:00 மணிக்கே சந்தை சென்றடையும் உத்தரவாதம், சிறு விவசாயிகளுக்கு குறைந்த கட்டணம்.",
      "optionType": "Service",
      "price": "₹25",
      "priceUnit": "per vegetable crate / day",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Crate Service",
      "availability": "Available",
      "bookingRequirements": "Daily morning schedule. Subscription available for weekly market vendors.",
      "bookingRequirementsTa": "தினசரி அதிகாலை சேவை. வாராந்திர சந்தை விற்பனையாளர்களுக்கு சிறப்பு கட்டணம்.",
      "providerName": "Pasumai Uzhavar Sandhai Express",
      "providerInfo": "Dedicated Fresh Produce Logistics Network",
      "serviceLocations": [
        "Madurai",
        "Dindigul",
        "Salem",
        "Coimbatore",
        "Tirunelveli",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "loading-unloading-services",
      "title": "Skilled Agricultural Loading & Unloading Labour Gang",
      "titleTa": "விவசாய சரக்கு ஏற்றுதல் & இறக்குதல் தொழிலாளர்கள்",
      "image": "vivasayam/images/products/loading-unloading-services.jpg",
      "description": "Experienced agricultural labor squads for fast, careful loading and unloading of grain bags, fertilizer sacks, and produce crates.",
      "descriptionTa": "நெல் மூட்டைகள், உரம் மற்றும் விளைபொருட்களை விரைவாகவும் கவனமாகவும் லாரிகளில் ஏற்ற-இறக்க அனுபவம் வாய்ந்த தொழிலாளர்கள்.",
      "specifications": "Trained handling team, weighing and counting assistance, stacking in godowns or farm sheds.",
      "specificationsTa": "பயிற்சி பெற்ற தொழிலாளர் குழு, எடை சரிபார்த்தல், கிடங்கு மற்றும் களத்தில் நேர்த்தியாக அடுக்குதல்.",
      "optionType": "Service",
      "price": "₹12",
      "priceUnit": "per bag (50kg-100kg)",
      "pricePerDay": "₹750 / worker / day",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Bag or Daily Gang Rate",
      "availability": "Available",
      "bookingRequirements": "Minimum 50 bags or full-day team booking.",
      "bookingRequirementsTa": "குறைந்தபட்சம் 50 மூட்டைகள் அல்லது முழு நாள் குழு முன்பதிவு.",
      "providerName": "Tamil Nadu Uzhavar Sumaithooki Sangam",
      "providerInfo": "Verified Local Agricultural Handling Crews",
      "serviceLocations": [
        "Thanjavur",
        "Madurai",
        "Salem",
        "Coimbatore",
        "Villupuram",
        "Erode",
        "All Districts"
      ],
      "isActive": true
    }
  ],
  "organic-shops": [
    {
      "id": "vermicompost-50kg",
      "title": "Aged Organic Vermicompost (Earthworm Castings, 50 kg Bag)",
      "titleTa": "முதிர்ந்த மண்புழு உரம் (50 கிலோ மூட்டை)",
      "image": "vivasayam/images/products/vermicompost-50kg.jpg",
      "description": "Premium 100% natural organic compost enriched with humic acid, earthworm castings, and beneficial flora.",
      "descriptionTa": "ஹியூமிக் அமிலம், நன்மை செய்யும் பாக்டீரியாக்கள் நிறைந்த 100% தூய இயற்கை மண்புழு உரம்.",
      "specifications": "C:N ratio < 15:1, organic carbon > 16%, moisture 20–25%, odorless and weed-seed free, 50 kg bag.",
      "specificationsTa": "கரிமச்சத்து 16%க்கு மேல், ஈரப்பதம் 20–25%, களை விதைகள் அற்றது, 50 கிலோ மூட்டை.",
      "optionType": "Retail Purchase",
      "price": "₹400",
      "priceUnit": "per 50 kg bag (₹8/kg)",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Bulk order discounts available for tractor loads (1 tonne+) with door delivery.",
      "bookingRequirementsTa": "1 டன்னுக்கு மேல் பண்ணை மொத்த ஆர்டர்களுக்கு இலவச டெலிவரி & விலை தள்ளுபடி.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "panchagavya-5l",
      "title": "Traditional Fermented Panchagavya Organic Tonic (5 Litres)",
      "titleTa": "பாரம்பரிய இயற்கை பஞ்சகவ்யா வளர்ச்சி ஊக்கி (5 லிட்டர்)",
      "image": "vivasayam/images/products/panchagavya-5l.jpg",
      "description": "Ancient Ayurvedic desi cow 5-ingredient growth stimulant and immunity booster for all flowering crops and trees.",
      "descriptionTa": "நாட்டুপசுவின் 5 பொருட்களைக் கொண்டு பாரம்பரிய முறைப்படி நொதிக்க வைக்கப்பட்ட அருமையான இயற்கை வளர்ச்சி ஊக்கி.",
      "specifications": "Prepared with desi cow dung, urine, milk, curd, ghee + tender coconut water, sugarcane juice & bananas.",
      "specificationsTa": "நாட்டுப்பசு சாணம், கோமியம், பால், தயிர், நெய், இளநீர், கரும்புச்சாறு கொண்டு 21 நாட்கள் நொதிக்க வைக்கப்பட்டது.",
      "optionType": "Retail Purchase",
      "price": "₹350",
      "priceUnit": "per 5 Litre can",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Foliar spray dilution: 300ml in 10 Litres water. Spray in early morning or late evening.",
      "bookingRequirementsTa": "10 லிட்டர் தண்ணீருக்கு 300 மி.லி கலந்து தெளிக்கவும். காலை அல்லது மாலை வேளையில் தெளிப்பது சிறந்தது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "cold-pressed-oils",
      "title": "Pure Wood-Pressed Cold-Pressed Oils (Sesame, Groundnut, Coconut)",
      "titleTa": "பாரம்பரிய மரச்செக்கு எண்ணெய்கள் (நல்லெண்ணெய், கடலை, தேங்காய்)",
      "image": "vivasayam/images/products/cold-pressed-oils.jpg",
      "description": "Single-origin unfiltered cold-pressed cooking oils extracted in traditional wooden churners at room temperature.",
      "descriptionTa": "பாரம்பரிய வாகை மரச்செக்கில் மெதுவாக ஆட்டி எடுக்கப்பட்ட, சத்துக்கள் அழியாத தூய சமையல் எண்ணெய்கள்.",
      "specifications": "100% pure raw unrefined oil, zero chemical bleaching or preservatives, 1 Litre glass bottle.",
      "specificationsTa": "100% தூய முதல் தரம், ரசாயனங்களோ கலப்படமோ அற்றது, 1 லிட்டர் கண்ணாடி பாட்டில்.",
      "optionType": "Retail Purchase",
      "price": "₹320",
      "priceUnit": "per Litre",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Select oil type (Sesame: ₹380, Groundnut: ₹280, Coconut: ₹320) in request details.",
      "bookingRequirementsTa": "தேவையான எண்ணெய் வகையை (நல்லெண்ணெய், கடலை எண்ணெய், தேங்காய் எண்ணெய்) குறிப்பிடவும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-millet-pack",
      "title": "Unpolished Organic Sirudhanya Millets Combo (5 kg Pack)",
      "titleTa": "தீட்டப்படாத இயற்கை சிறுதானிய தொகுப்பு (5 கிலோ பேக்)",
      "image": "vivasayam/images/products/organic-millet-pack.jpg",
      "description": "Fiber-rich, low glycemic index native millets: Foxtail (Thinai), Little (Samai), Kodo (Varagu), Barnyard (Kuthiraivali).",
      "descriptionTa": "அரிசிக்கு மாற்றாக அதிக நார்ச்சத்து மற்றும் குறைந்த சர்க்கரை குறியீடு கொண்ட சத்துமிக்க இயற்கை சிறுதானியங்கள்.",
      "specifications": "1 kg each of 5 native varieties, unpolished bran intact, vacuum packed for extended freshness.",
      "specificationsTa": "தலா 1 கிலோ வீதம் 5 ரகங்கள் (தினை, சாமை, வரகு, குதிரைவாலி, பனிவரகு), தவிடு நீக்கப்படாதது.",
      "optionType": "Retail Purchase",
      "price": "₹450",
      "priceUnit": "per 5 kg combo pack",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Vacuum sealed pack retains freshness for 6 months from packaging date.",
      "bookingRequirementsTa": "காற்று நீக்கி அடைக்கப்பட்ட பை, 6 மாதங்கள் வரை புத்துணர்ச்சியுடன் இருக்கும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "neem-cake-manure",
      "title": "Neem Seed Kernel Cake Manure (25 kg Bag)",
      "titleTa": "வேப்பம் புண்ணாக்கு இயற்கை உரம் (25 கிலோ மூட்டை)",
      "image": "vivasayam/images/products/neem-cake-manure.jpg",
      "description": "Dual-action organic fertilizer and natural root nematicide conditioning soil and deterring subterranean pests.",
      "descriptionTa": "மண்ணிற்கு உரமாகவும், அதே நேரத்தில் கரையான், வேர்ப்புழுக்களை விரட்டும் இயற்கை பூச்சி விரட்டியாகவும் பயன்படும்.",
      "specifications": "Cold expelled neem cake, Azadirachtin content > 1000 ppm, N:P:K organic analysis 5.2 : 1.1 : 1.4.",
      "specificationsTa": "அசாடிராக்டின் செறிவு > 1000 ppm, இயற்கை தழை, மணி, சாம்பல் சத்துக்கள் நிறைந்தது, 25 கிலோ பை.",
      "optionType": "Retail Purchase",
      "price": "₹650",
      "priceUnit": "per 25 kg bag",
      "pricePerDay": "",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "",
      "availability": "Available",
      "bookingRequirements": "Apply 100–150 kg per acre mixed with farmyard manure for optimum root zone protection.",
      "bookingRequirementsTa": "ஏக்கருக்கு 100–150 கிலோ வீதம் மக்கிய தொழு உரத்துடன் கலந்து அடியுரமாக இடவும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-vermicompost-50kg",
      "title": "Enriched Organic Vermicompost (50 kg Poly Bag)",
      "titleTa": "செறிவூட்டப்பட்ட மண்புழு உரம் (50 கிகி பை)",
      "image": "vivasayam/images/products/organic-vermicompost-50kg.jpg",
      "description": "Pure worm castings enriched with beneficial microbes, humic substances, and balanced plant available nutrients.",
      "descriptionTa": "இயற்கை முறையில் தயாரிக்கப்பட்டு நன்மை செய்யும் நுண்ணுயிரிகள் மற்றும் ஹியூமிக் அமிலத்தால் செறிவூட்டப்பட்ட மண்புழு உரம்.",
      "specifications": "100% Organic, Earthworm Eisenia fetida castings, Moisture 20%, Carbon to Nitrogen ratio 12:1.",
      "specificationsTa": "100% இயற்கை உரம், மாட்டு சாணம் மற்றும் மக்கும் கழிவுகள் மூலம் எய்சீனியா பெட்டிடா புழுக்களால் உற்பத்தி செய்யப்பட்டது.",
      "optionType": "Buy",
      "price": "₹350",
      "priceUnit": "per 50kg bag",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹350",
      "wholesalePrice": "₹280 per 50kg (Order 1 Ton+)",
      "packSize": "50 kg Bag",
      "availability": "Available",
      "bookingRequirements": "Free from weed seeds, stones, and pathogens. Increases soil water retention by 40%.",
      "bookingRequirementsTa": "களை விதைகள் மற்றும் நச்சுக்கள் அற்றது. மண்ணின் ஈரப்பதத்தை 40% வரை தக்கவைக்கும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-panchagavya-5l",
      "title": "Fermented Organic Panchagavya (5 Litre Jerry Can)",
      "titleTa": "பாரம்பரிய பஞ்சகவ்யா வளர்ச்சி ஊக்கி (5 லிட்டர் கேன்)",
      "image": "vivasayam/images/products/organic-panchagavya-5l.jpg",
      "description": "Traditional Vedic bio-growth stimulant prepared from indigenous cow products, honey, bananas, and coconut water.",
      "descriptionTa": "நாட்டு மாட்டின் 5 பொருட்கள், தேன், வாழைப்பழம் மற்றும் இளநீர் கலந்து பாரம்பரிய முறையில் நொதிக்க வைக்கப்பட்ட பஞ்சகவ்யா.",
      "specifications": "Contains natural Auxins, Gibberellins, Cytokinins, Lactic acid bacteria, and beneficial yeasts.",
      "specificationsTa": "இயற்கை வளர்ச்சி ஹார்மோன்கள், லாக்டிக் அமில பாக்டீரியாக்கள் மற்றும் ஈஸ்ட்கள் நிறைந்தது.",
      "optionType": "Buy",
      "price": "₹450",
      "priceUnit": "per 5L can",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹450",
      "wholesalePrice": "₹380 per 5L (Order 4+ cans)",
      "packSize": "5 Litre Can",
      "availability": "Available",
      "bookingRequirements": "Dilution: 300ml per 10 Litres of water (3%). Accelerates root growth and profuse flowering.",
      "bookingRequirementsTa": "10 லிட்டர் தண்ணீருக்கு 300 மி.லி (3%) கலந்து பயிர்களுக்கு தெளிக்கவும். கிளைகள் மற்றும் பூக்கள் அதிகம் பிடிக்கும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-jeevamrutham-10l",
      "title": "Bio-Dynamic Jeevamrutham Liquid Culture (10L Canister)",
      "titleTa": "உயிரூட்டிய ஜீவாமிர்தம் திரவ உரம் (10 லிட்டர் கேன்)",
      "image": "vivasayam/images/products/organic-jeevamrutham-10l.jpg",
      "description": "Live microbial broth fermented with Desi cow dung, cow urine, jaggery, pulse flour, and virgin anthill soil.",
      "descriptionTa": "நாட்டு மாட்டு சாணம், கோமியம், நாட்டு சர்க்கரை, பயறு மாவு மற்றும் வரப்பு மண் கொண்டு தயாரிக்கப்பட்ட அமுதக் கரைசல்.",
      "specifications": "Rich in billions of living beneficial bacteria, mycorrhizae, and earthworm attractants.",
      "specificationsTa": "மண்ணில் உள்ள கோடி கணக்கான நுண்ணுயிரிகளை உடனடியாக பெருக்கி மண்ணை பஞ்சு போல மாற்றும்.",
      "optionType": "Buy",
      "price": "₹280",
      "priceUnit": "per 10L can",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹280",
      "wholesalePrice": "₹240 per 10L (Order 5+ cans)",
      "packSize": "10 Litre Can",
      "availability": "Available",
      "bookingRequirements": "Apply 200 Litres per acre per month through flood or drip irrigation water.",
      "bookingRequirementsTa": "மாதம் ஒரு முறை ஏக்கருக்கு 200 லிட்டர் பாசன நீரில் கலந்து விட வேண்டும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-neem-cake-25kg",
      "title": "Pure Cold-Pressed Neem Cake Powder (25 kg Bag)",
      "titleTa": "தூய வேப்பம் புண்ணாக்கு உரம் (25 கிகி பை)",
      "image": "vivasayam/images/products/organic-neem-cake-25kg.jpg",
      "description": "Natural organic fertilizer and soil nematicide; prevents termite, white grub, and nematode attacks on crop roots.",
      "descriptionTa": "மண்ணில் உள்ள வேர்ப்புழு, கரையான் மற்றும் நூற்புழுக்களை அழிக்கும் சிறந்த இயற்கை உரம் மற்றும் பூச்சி விரட்டி.",
      "specifications": "Nitrogen 5.2%, Phosphorus 1.1%, Potassium 1.5%, Azadirachtin residue 1000+ ppm.",
      "specificationsTa": "தழை, மணி, சாம்பல் சத்துக்களுடன் அதிக அளவு அசாடிராக்டின் கசப்புத்தன்மை கொண்டது.",
      "optionType": "Buy",
      "price": "₹650",
      "priceUnit": "per 25kg bag",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹650",
      "wholesalePrice": "₹580 per 25kg (Order 10+ bags)",
      "packSize": "25 kg Bag",
      "availability": "Available",
      "bookingRequirements": "Mix with urea to reduce nitrogen loss or apply 100 kg per acre as soil amendment.",
      "bookingRequirementsTa": "யூரியாவுடன் கலந்து இடலாம் அல்லது ஏக்கருக்கு 100 கிகி அடியுரமாக இடலாம்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-castor-cake-25kg",
      "title": "Cold-Pressed Castor Cake Organic Manure (25 kg Bag)",
      "titleTa": "விளக்கெண்ணெய் ஆமணக்கு புண்ணாக்கு உரம் (25 கிகி பை)",
      "image": "vivasayam/images/products/organic-castor-cake-25kg.jpg",
      "description": "High nitrogen slow-release organic oil cake that enhances soil humus and promotes vigorous vegetative growth.",
      "descriptionTa": "அதிக தழைச்சத்து கொண்ட ஆமணக்கு புண்ணாக்கு, மண்ணின் ஈரப்பதத்தை காத்து செழிப்பான வளர்ச்சியை தரும்.",
      "specifications": "Nitrogen 4.5%, Phosphorus 1.9%, Potassium 1.4%, 100% natural expeller pressed.",
      "specificationsTa": "4.5% தழைச்சத்து, செடிகளின் தண்டு மற்றும் இலைகளின் பசுமை நிறத்தை அதிகரிக்கும்.",
      "optionType": "Buy",
      "price": "₹580",
      "priceUnit": "per 25kg bag",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹580",
      "wholesalePrice": "₹520 per 25kg (Order 10+ bags)",
      "packSize": "25 kg Bag",
      "availability": "Available",
      "bookingRequirements": "Ideal for banana, sugarcane, turmeric, and all vegetable crops.",
      "bookingRequirementsTa": "வாழை, கரும்பு, மஞ்சள் மற்றும் அனைத்து காய்கறி பயிர்களுக்கும் மிகவும் உகந்தது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-seaweed-extract-1l",
      "title": "Ascophyllum Nodosum Seaweed Liquid Extract (1 Litre)",
      "titleTa": "கடல்பாசி திரவ உரம் & பயிர் ஊக்கி (1 லிட்டர் பாட்டில்)",
      "image": "vivasayam/images/products/organic-seaweed-extract-1l.jpg",
      "description": "Cold-extracted marine algae bio-stimulant rich in natural plant hormones, amino acids, and 60+ trace minerals.",
      "descriptionTa": "இயற்கையான கடல்பாசியில் இருந்து குளிர் முறையில் பிரித்தெடுக்கப்பட்ட வளர்ச்சி ஊக்கி, பூ மற்றும் பிஞ்சு உதிர்வதை தடுக்கும்.",
      "specifications": "100% Liquid Seaweed Extract (Ascophyllum nodosum), Cytokinins, Betaines, Mannitol.",
      "specificationsTa": "இயற்கை சைட்டோகைனின், அமினோ அமிலங்கள் மற்றும் 60க்கும் மேற்பட்ட தாதுக்கள் அடங்கியது.",
      "optionType": "Buy",
      "price": "₹380",
      "priceUnit": "per 1L bottle",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹380",
      "wholesalePrice": "₹320 per litre (Box of 12L)",
      "packSize": "1 Litre Bottle",
      "availability": "Available",
      "bookingRequirements": "Dose: 2ml per Litre of water. Mitigates drought heat stress in crops.",
      "bookingRequirementsTa": "1 லிட்டர் தண்ணீருக்கு 2 மி.லி கலந்து தெளிக்கவும். வறட்சி மற்றும் அதிக வெப்பத்தை தாங்கும் ஆற்றல் தரும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-humic-fulvic-1l",
      "title": "Humic Acid 12% + Fulvic Acid Plant Tonic (1 Litre)",
      "titleTa": "ஹியூமிக் அமிலம் 12% + புல்விக் அமிலம் வேர் ஊக்கி (1 லிட்டர்)",
      "image": "vivasayam/images/products/organic-humic-fulvic-1l.jpg",
      "description": "Concentrated potassium humate liquid that triggers rapid white root development and improves nutrient uptake.",
      "descriptionTa": "வெள்ளை வேர்கள் அதிவேகமாக வளரவும், மண்ணில் உள்ள சத்துக்களை செடிகள் எளிதில் உறிஞ்சவும் உதவும் இயற்கை வேர் ஊக்கி.",
      "specifications": "Active Humic Acid 12%, Fulvic Acid 3%, Potassium 2%, Derived from natural Leonardite.",
      "specificationsTa": "12% ஹியூமிக் அமிலம், 3% புல்விக் அமிலம், இயற்கை லியோனார்டைட் பாறையில் இருந்து தயாரிக்கப்பட்டது.",
      "optionType": "Buy",
      "price": "₹320",
      "priceUnit": "per 1L bottle",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹320",
      "wholesalePrice": "₹260 per litre (Box of 12L)",
      "packSize": "1 Litre Bottle",
      "availability": "Available",
      "bookingRequirements": "Drench around root zone or apply through drip irrigation at 1L per acre.",
      "bookingRequirementsTa": "ஏக்கருக்கு 1 லிட்டர் சொட்டுநீரில் செலுத்தலாம் அல்லது வேர்ப்பகுதியில் ஊற்றலாம்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-millet-combo-5kg",
      "title": "Heritage Unpolished Organic Millet Combo Pack (5 kg)",
      "titleTa": "பாரம்பரிய தீட்டப்படாத ஆர்கானிக் சிறுதானிய தொகுப்பு (5 கிகி)",
      "image": "vivasayam/images/products/organic-millet-combo-5kg.jpg",
      "description": "Healthy nutritious combo pack of 5 indigenous Tamil Nadu millets: 1kg Samai, 1kg Varagu, 1kg Thinai, 1kg Kuthiraivali, 1kg Ragi.",
      "descriptionTa": "இயற்கை முறையில் விளைவிக்கப்பட்ட 5 வகை சிறுதானியங்களின் சத்து நிறைந்த தொகுப்பு: தலா 1 கிகி சாமை, வரகு, தினை, குதிரைவாலி, கேழ்வரகு.",
      "specifications": "100% Certified Organic, Unpolished with bran intact, High fiber, Zero chemicals or polishing wax.",
      "specificationsTa": "100% இயற்கை சான்றளிக்கப்பட்டது, தவிடு நீக்கப்படாதது, நார்ச்சத்து நிறைந்தது, பாலிஷ் செய்யப்படாதது.",
      "optionType": "Buy",
      "price": "₹480",
      "priceUnit": "per 5kg pack",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹480",
      "wholesalePrice": "₹420 per pack (Box of 4 sets)",
      "packSize": "5 kg Box (5 x 1kg)",
      "availability": "Available",
      "bookingRequirements": "Vaccuum sealed food grade packaging ensuring 9 months freshness.",
      "bookingRequirementsTa": "வெற்றிட முறையில் பேக் செய்யப்பட்டு 9 மாதங்கள் வரை கெடாமல் பாதுகாப்பாக இருக்கும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-coldpressed-oil-combo",
      "title": "Pure Wood-Pressed (Marachekku) Edible Oil Combo (1L Sesame + 1L Groundnut)",
      "titleTa": "மரச்செக்கு சுத்தமான நல்லெண்ணெய் & கடலை எண்ணெய் (தலா 1 லிட்டர்)",
      "image": "vivasayam/images/products/organic-coldpressed-oil-combo.jpg",
      "description": "Traditional wood-pressed virgin edible oils extracted at room temperature with jaggery, retaining natural aroma and vitamins.",
      "descriptionTa": "நாட்டு விதைகளில் இருந்து மரச்செக்கில் ஆட்டப்பட்ட தூய நல்லெண்ணெய் மற்றும் கடலை எண்ணெய் தொகுப்பு.",
      "specifications": "100% Pure Virgin Marachekku Oil, Unrefined, Unfiltered, No chemical additives or trans-fats.",
      "specificationsTa": "எந்தவித ரசாயனமும் கலக்கப்படாத சுத்தமான மரச்செக்கு எண்ணெய், உடலுக்கு ஆரோக்கியமானது.",
      "optionType": "Buy",
      "price": "₹680",
      "priceUnit": "per 2L combo",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹680",
      "wholesalePrice": "₹600 per combo (Carton of 6 sets)",
      "packSize": "2 Litre Set",
      "availability": "Available",
      "bookingRequirements": "Glass bottled or food grade tin container options available.",
      "bookingRequirementsTa": "உணவு தர பாட்டில்களில் சுகாதாரமான முறையில் அடைத்து பாதுகாப்பாக விநியோகம் செய்யப்படுகிறது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-moringa-powder-1kg",
      "title": "Farm-Fresh Organic Moringa Leaf Powder (1 kg Vacuum Pack)",
      "titleTa": "இயற்கை முருங்கை இலை பொடி (1 கிகி வாக்யூம் பேக்)",
      "image": "vivasayam/images/products/organic-moringa-powder-1kg.jpg",
      "description": "Shadow-dried organic drumstick tree leaf powder, rich in natural iron, calcium, vitamin C, and 46 antioxidants.",
      "descriptionTa": "நிழலில் உலர்த்தி அரைக்கப்பட்ட தூய முருங்கை இலை பொடி, இரும்புச்சத்து, கால்சியம் மற்றும் வைட்டமின்கள் நிறைந்தது.",
      "specifications": "Certified Organic, Shadow Dried, Triple Sieved, 100% Pure Moringa oleifera, No fillers.",
      "specificationsTa": "100% தூய முருங்கை இலை பொடி, எவ்வித கலப்படமும் இல்லாத இயற்கை ஊட்டச்சத்து உணவு.",
      "optionType": "Buy",
      "price": "₹450",
      "priceUnit": "per 1kg pack",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹450",
      "wholesalePrice": "₹380 per kg (Bulk 5+ kg)",
      "packSize": "1 kg Vacuum Pack",
      "availability": "Available",
      "bookingRequirements": "Food grade vacuum pouch. Suitable for daily dietary intake or herbal formulation.",
      "bookingRequirementsTa": "தினசரி உணவில் சேர்த்துக்கொள்ள அல்லது மூலிகை பயன்பாட்டிற்கு மிகவும் ஏற்றது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-decomposed-cow-manure",
      "title": "Well-Decomposed Indigenous Cow Farmyard Manure (50 kg Bag)",
      "titleTa": "நன்கு மக்கிய நாட்டு மாட்டு எரு / தொழுவுரம் (50 கிகி பை)",
      "image": "vivasayam/images/products/organic-decomposed-cow-manure.jpg",
      "description": "Naturally decomposed dry Desi cow manure enriched with beneficial soil microbes, ready for field application.",
      "descriptionTa": "1 ஆண்டு காலம் வரை திறந்தவெளியில் இயற்கை முறையில் நன்கு மக்க வைக்கப்பட்ட நாட்டு மாட்டு தொழுவுரம்.",
      "specifications": "Moisture: 15–20%, Fine sieved, Rich in organic matter, Zero weeds or plastics.",
      "specificationsTa": "15-20% ஈரப்பதம், சலித்து சுத்தப்படுத்தப்பட்டது, பிளாஸ்டிக் மற்றும் களை விதைகள் இல்லாதது.",
      "optionType": "Buy",
      "price": "₹220",
      "priceUnit": "per 50kg bag",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹220",
      "wholesalePrice": "₹3,500 per Ton (Loose Truckload)",
      "packSize": "50 kg Bag",
      "availability": "Available",
      "bookingRequirements": "Direct supply from rural gaushalas and dairy clusters. Minimum order 5 bags.",
      "bookingRequirementsTa": "கிராமப்புற கோசாலைகளில் இருந்து நேரடியாக பெறப்படுகிறது. குறைந்தபட்ச ஆர்டர் 5 பைகள்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    }
  ],
  "irrigation-services": [
    {
      "id": "water-pump-rental",
      "title": "Water Pump Rental (5HP / 7.5HP Diesel & Kerosene)",
      "titleTa": "நீர் பம்ப் வாடகை (5HP / 7.5HP டீசல் & மண்ணெண்ணெய் பம்ப்)",
      "image": "vivasayam/images/products/water-pump-rental.jpg",
      "description": "High-discharge portable agricultural water pump sets suitable for irrigation from canals, open wells, and farm ponds.",
      "descriptionTa": "வாய்க்கால், திறந்தவெளி கிணறு மற்றும் பண்ணை குட்டைகளில் இருந்து பாசனம் செய்ய ஏற்ற அதிக திறன் கொண்ட நடமாடும் பம்ப் செட்.",
      "specifications": "5HP-7.5HP Engine, 4-stroke air-cooled, 1000 LPM discharge rate, 50m heavy duty flexible hose delivery pipe included.",
      "specificationsTa": "5HP-7.5HP எஞ்சின், 4-ஸ்ட்ரோக் ஏர்-கூல்டு, நிமிடத்திற்கு 1000 லிட்டர் நீர் வெளியேற்றும் திறன், 50மீ பைப் உடன்.",
      "optionType": "Rental",
      "price": "₹350",
      "priceUnit": "per day",
      "pricePerDay": "₹350 / day",
      "pricePerAcre": "₹600 / acre",
      "purchasePrice": "₹28,000",
      "wholesalePrice": "₹25,000 (Bulk purchase)",
      "packSize": "Single Pump Unit with 50m Hose",
      "availability": "Available",
      "bookingRequirements": "Minimum 1 day rental. Delivery to farm gate available. Fuel at actuals.",
      "bookingRequirementsTa": "குறைந்தபட்சம் 1 நாள் வாடகை. வயல்வெளிக்கே கொண்டு வந்து தரப்படும். எரிபொருள் வாடிக்கையாளர் பொறுப்பு.",
      "providerName": "Thanjavur Agro Irrigation Hub",
      "providerInfo": "Verified Government Certified Pump Rental Centre",
      "serviceLocations": [
        "Thanjavur",
        "Tiruvarur",
        "Nagapattinam",
        "Mayiladuthurai",
        "Tiruchirappalli",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "motor-pump-services",
      "title": "Motor Pump Rewinding & Emergency On-Field Repair",
      "titleTa": "மோட்டார் பம்ப் ரீவைண்டிங் & வயல்வெளி பழுதுபார்ப்பு சேவை",
      "image": "vivasayam/images/products/motor-pump-services.jpg",
      "description": "Doorstep electrical repair and rewinding for agricultural submersible motors, mono-blocks, and open-well pumps.",
      "descriptionTa": "விவசாய சப்மர்சிபிள் மோட்டார்கள், மோனோ-பிளாக் மற்றும் திறந்தவெளி கிணற்று பம்புகளுக்கான உடனடி வயல்வெளி பழுதுநீக்கல்.",
      "specifications": "Copper winding repair, starter box repair, capacitor replacement, bearing overhaul, thermal overload protection testing.",
      "specificationsTa": "செப்பு கம்பி ரீவைண்டிங், ஸ்டார்ட்டர் பாக்ஸ் சரிசெய்தல், பேரிங் மாற்றம் மற்றும் மின்னழுத்த பாதுகாப்பு சோதனை.",
      "optionType": "Service",
      "price": "₹850",
      "priceUnit": "per service visit",
      "pricePerDay": "₹850 / inspection",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Per Motor Repair",
      "availability": "Available",
      "bookingRequirements": "Electrician team visits within 4 hours. Replacement motors available on standby.",
      "bookingRequirementsTa": "4 மணி நேரத்திற்குள் மெக்கானிக் வருகை தருவார். அவசர தேவைக்கு மாற்று மோட்டார் வசதி உண்டு.",
      "providerName": "Tamil Nadu Agro Electricals & Repair Crew",
      "providerInfo": "Licensed Agricultural Electricians & Mechanics (15+ Yrs Exp)",
      "serviceLocations": [
        "Coimbatore",
        "Tiruppur",
        "Erode",
        "Salem",
        "Namakkal",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "drip-irrigation-installation",
      "title": "Drip Irrigation System Design & Field Installation",
      "titleTa": "சொட்டுநீர் பாசன அமைப்பு வடிவமைப்பு & பொருத்துதல்",
      "image": "vivasayam/images/products/drip-irrigation-installation.jpg",
      "description": "Customized drip irrigation system installation with automated fertigation venturi and 100% government subsidy assistance.",
      "descriptionTa": "அரசு மானிய வழிகாட்டுதலுடன் கூடிய துல்லிய சொட்டுநீர் பாசன வடிவமைப்பு மற்றும் வயல்வெளி பொருத்துதல் சேவை.",
      "specifications": "Inline 16mm/20mm drip lines, 2LPH/4LPH pressure compensating drippers, hydrocyclone sand filter, venturi injector, 5-year warranty.",
      "specificationsTa": "16மிமீ/20மிமீ சொட்டுநீர் குழாய்கள், மணல் வடிகட்டி, வெஞ்சுரி உரம் செலுத்தும் கருவி, 5 வருட உத்தரவாதம்.",
      "optionType": "Service",
      "price": "₹3,500",
      "priceUnit": "per acre (Setup & Commissioning)",
      "pricePerDay": "",
      "pricePerAcre": "₹3,500 / acre",
      "purchasePrice": "₹35,000 / acre (Full Kit)",
      "wholesalePrice": "₹30,000 / acre (FPO bulk)",
      "packSize": "1 Acre Complete Installation",
      "availability": "Available",
      "bookingRequirements": "Land sketch & water test report required. Subsidies up to 100% for small/marginal farmers.",
      "bookingRequirementsTa": "நில வரைபடம் மற்றும் நீர் பரிசோதனை அறிக்கை தேவை. சிறு/குறு விவசாயிகளுக்கு 100% வரை அரசு மானியம்.",
      "providerName": "Jain & Netafim Certified Agri Engineers",
      "providerInfo": "PMKSY Registered Drip Implementation Partner",
      "serviceLocations": [
        "Madurai",
        "Dindigul",
        "Theni",
        "Virudhunagar",
        "Sivagangai",
        "Ramanathapuram",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "sprinkler-system-installation",
      "title": "Micro & Overhead Sprinkler System Setup",
      "titleTa": "மைக்ரோ & தெளிப்புநீர் பாசன அமைப்பு பொருத்துதல்",
      "image": "vivasayam/images/products/sprinkler-system-installation.jpg",
      "description": "High-efficiency sprinkler irrigation setup ideal for pulses, oilseeds, groundnut, tea, and vegetable crops.",
      "descriptionTa": "பயறு வகைகள், நிலக்கடலை மற்றும் காய்கறி பயிர்களுக்கு ஏற்ற உயர் செயல்திறன் கொண்ட தெளிப்புநீர் பாசன கட்டமைப்பு.",
      "specifications": "Impact sprinkler nozzles, 63mm/75mm HDPE quick-coupled pipes, 12m-18m spray radius, pressure regulator valve included.",
      "specificationsTa": "தாக்க தெளிப்பான் முனைகள், 63மிமீ/75மிமீ HDPE குழாய்கள், 12மீ-18மீ வட்ட தெளிப்பு பரப்பு, அழுத்த சீராக்கி.",
      "optionType": "Service",
      "price": "₹2,800",
      "priceUnit": "per acre",
      "pricePerDay": "",
      "pricePerAcre": "₹2,800 / acre",
      "purchasePrice": "₹22,000 / acre (Equipment Kit)",
      "wholesalePrice": "₹19,500 / acre (Bulk)",
      "packSize": "1 Acre Sprinkler Grid",
      "availability": "Available",
      "bookingRequirements": "Water pump of at least 3HP required for optimal nozzle pressure.",
      "bookingRequirementsTa": "குறைந்தபட்சம் 3HP மோட்டார் பம்ப் அழுத்தம் தேவை.",
      "providerName": "Kaveri Micro-Irrigation Solutions",
      "providerInfo": "Certified Water Conservation Agricultural Engineers",
      "serviceLocations": [
        "Krishnagiri",
        "Dharmapuri",
        "Vellore",
        "Tiruvannamalai",
        "Ranipet",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "irrigation-pipe-rental",
      "title": "Quick-Lock HDPE & Flexible Irrigation Pipe Rental",
      "titleTa": "நெகிழ்வான HDPE பாசன குழாய்கள் வாடகை (100 மீட்டர்)",
      "image": "vivasayam/images/products/irrigation-pipe-rental.jpg",
      "description": "Heavy duty lightweight quick-lock HDPE irrigation pipes and canvas delivery hose available for rent on daily basis.",
      "descriptionTa": "சுலபமாக இடமாற்றக்கூடிய இலகுரக விரைவு-பூட்டு HDPE பாசன குழாய்கள் மற்றும் கேன்வாஸ் பைப் தினசரி வாடகைக்கு.",
      "specifications": "2.5 inch & 3 inch diameter, 6-meter pipe lengths with latch-type quick couplers, UV-stabilized, burst pressure 6 kg/cm2.",
      "specificationsTa": "2.5 மற்றும் 3 அங்குல விட்டம், 6 மீட்டர் நீள துண்டுகள், விரைவு இணைப்பு வளையங்கள், 6 கி.கி/ச.செ.மீ தாங்கும் திறன்.",
      "optionType": "Rental",
      "price": "₹400",
      "priceUnit": "per 100 meters / day",
      "pricePerDay": "₹400 / day",
      "pricePerAcre": "",
      "purchasePrice": "₹18,000 / 100m set",
      "wholesalePrice": "₹15,500 / set (Wholesale)",
      "packSize": "100m Bundle with Couplers",
      "availability": "Available",
      "bookingRequirements": "Deposit refundable on return. Flexible extension cords and bend connectors provided.",
      "bookingRequirementsTa": "திருப்பித் தரும்போது முன்வைப்புத் தொகை திருப்பித் தரப்படும். வளைவு இணைப்புகள் இலவசமாக வழங்கப்படும்.",
      "providerName": "Uzhavan Pipe Rental Network",
      "providerInfo": "Verified Farm Equipment Rental Provider",
      "serviceLocations": [
        "Villupuram",
        "Cuddalore",
        "Kallakurichi",
        "Perambalur",
        "Ariyalur",
        "All Districts"
      ],
      "isActive": true
    },
    {
      "id": "borewell-pump-maintenance",
      "title": "Borewell Air-Compressor Flushing & Deep Camera Inspection",
      "titleTa": "ஆழ்துளை கிணறு தூர்வாருதல் & கேமரா ஆய்வு சேவை",
      "image": "vivasayam/images/products/borewell-pump-maintenance.jpg",
      "description": "High-pressure air compressor borewell flushing, silt clearance, yield testing, and high-depth video camera scanning.",
      "descriptionTa": "அதிவேக அழுத்த காற்று மூலம் ஆழ்துளை கிணறு தூர்வாருதல், சேறு நீக்கம் மற்றும் பூமிக்கடி வீடியோ கேமரா ஆய்வு.",
      "specifications": "1200 CFM high pressure compressor flushing up to 1200 ft depth, 360-degree color borewell camera, water yield rate measurement.",
      "specificationsTa": "1200 அடி ஆழம் வரை 1200 CFM அதிவேக கம்ப்ரசர் தூர்வாருதல், 360 டிகிரி வண்ண கேமரா ஆய்வு, நீர் மட்டம் அளவீடு.",
      "optionType": "Service",
      "price": "₹4,500",
      "priceUnit": "per borewell service",
      "pricePerDay": "₹4,500 / borewell",
      "pricePerAcre": "",
      "purchasePrice": "",
      "wholesalePrice": "",
      "packSize": "Single Borewell Service",
      "availability": "Available",
      "bookingRequirements": "Prior booking required. Farm accessibility for compressor truck needed.",
      "bookingRequirementsTa": "முன்பதிவு அவசியம். கம்ப்ரசர் வாகனம் வயல்வெளிக்கு வர தகுந்த வழிப்பாதை தேவை.",
      "providerName": "Deepwell Agro Geotechnical Services",
      "providerInfo": "Certified Borewell Inspection Technicians",
      "serviceLocations": [
        "Salem",
        "Namakkal",
        "Karur",
        "Dindigul",
        "Tiruchirappalli",
        "All Districts"
      ],
      "isActive": true
    }
  ],
  "soil-testing": [
    {
      "id": "soil-health-card-12",
      "title": "Comprehensive Soil Health Card (12 Macro & Micro Parameters)",
      "titleTa": "முழுமையான மண் பரிசோதனை அட்டை (12 ஊட்டச்சத்து அளவுகள்)",
      "image": "vivasayam/images/products/soil-health-card-12.jpg",
      "description": "Complete laboratory testing for Primary (N,P,K), Secondary (S), Micronutrients (Zn, Fe, Cu, Mn, B), and Physical parameters (pH, EC, Organic Carbon).",
      "descriptionTa": "பயிருக்கு தேவையான தழை, மணி, சாம்பல் சத்து, கந்தகம், நுண்ணூட்டச்சத்துக்கள், கார-அமிலத்தன்மை மற்றும் கரிம கார்பன் அளவிடும் முழுமையான பரிசோதனை.",
      "specifications": "Report within 48 hours, GIS mapped, Includes crop-specific fertilizer dosage chart and lime/gypsum recommendation.",
      "specificationsTa": "48 மணிநேரத்தில் ஆய்வறிக்கை, பயிருக்கு ஏற்ற துல்லிய உர பரிந்துரை அட்டவணை வழங்கப்படும்.",
      "optionType": "Service",
      "price": "₹450",
      "priceUnit": "per sample",
      "pricePerDay": "N/A",
      "pricePerAcre": "₹450 / acre profile",
      "purchasePrice": "₹450",
      "wholesalePrice": "₹350 / sample (Group 10+ samples)",
      "packSize": "1 Soil Sample",
      "availability": "Available",
      "bookingRequirements": "Sample collection kit provided. Doorstep pickup or courier sample drop available.",
      "bookingRequirementsTa": "மண் மாதிரி எடுக்கும் பை வழங்கப்படும். கூரியர் மூலம் அல்லது நேரடி சேகரிப்பு வசதி உண்டு.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "basic-soil-test",
      "title": "Basic Soil Fertility Check (NPK + pH + EC)",
      "titleTa": "அடிப்படை மண் வள பரிசோதனை (NPK + pH + EC)",
      "image": "vivasayam/images/products/basic-soil-test.jpg",
      "description": "Fast-track testing of vital primary nutrients and soil salinity/acidity to prevent fertilizer wastage.",
      "descriptionTa": "உர செலவை குறைக்க உதவும் முதன்மை சத்துக்கள் (N, P, K), கார-அமிலத்தன்மை (pH) மற்றும் மின்கடத்துத்திறன் (EC) விரைவு பரிசோதனை.",
      "specifications": "Parameters: Available Nitrogen, Available Phosphorus, Available Potassium, pH, Electrical Conductivity.",
      "specificationsTa": "பரிசோதிக்கப்படுபவை: தழைச்சத்து, மணிச்சத்து, சாம்பல் சத்து, கார-அமிலத்தன்மை மற்றும் உப்புத்தன்மை.",
      "optionType": "Service",
      "price": "₹250",
      "priceUnit": "per sample",
      "pricePerDay": "N/A",
      "pricePerAcre": "₹250 / acre profile",
      "purchasePrice": "₹250",
      "wholesalePrice": "₹200 / sample (Bulk 5+)",
      "packSize": "1 Soil Sample",
      "availability": "Available",
      "bookingRequirements": "Digital PDF report via WhatsApp & email within 24–36 hours.",
      "bookingRequirementsTa": "24-36 மணிநேரத்தில் வாட்ஸ்அப் மற்றும் மின்னஞ்சல் மூலம் டிஜிட்டல் சான்றிதழ் வழங்கப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "water-quality-test",
      "title": "Irrigation Water Quality Testing (Salinity, SAR, RSC & Heavy Salts)",
      "titleTa": "பாசன நீர் தர பரிசோதனை (உப்புத்தன்மை, SAR, RSC அளவுகள்)",
      "image": "vivasayam/images/products/water-quality-test.jpg",
      "description": "Laboratory chemical analysis of borewell, well, and canal water to evaluate suitability for drip irrigation and crops.",
      "descriptionTa": "போர்வெல் மற்றும் கிணற்று நீரின் உப்புத்தன்மை, கடினத்தன்மை மற்றும் சொட்டுநீர் பாசனத்திற்கு உகந்ததா என்பதை கண்டறியும் பரிசோதனை.",
      "specifications": "Tested: pH, EC, Total Dissolved Solids (TDS), Sodium Adsorption Ratio (SAR), Residual Sodium Carbonate (RSC), Chlorides, Boron.",
      "specificationsTa": "பரிசோதனை விவரம்: pH, EC, உப்பு அளவு (TDS), சோடியம் அளவு (SAR), கார்பனேட், குளோரைடு நச்சுத்தன்மை.",
      "optionType": "Service",
      "price": "₹400",
      "priceUnit": "per sample",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹400",
      "wholesalePrice": "₹320 / sample (Combo with Soil)",
      "packSize": "1 Litre Water Sample",
      "availability": "Available",
      "bookingRequirements": "Send 1 Litre water sample in clean mineral water bottle. Report with drip clog prevention tips.",
      "bookingRequirementsTa": "சுத்தமான பாட்டிலில் 1 லிட்டர் பாசன நீர் மாதிரி தேவை. சொட்டுநீர் அடைப்பை தடுக்கும் வழிகாட்டுதல் உண்டு.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "nematode-fungus-test",
      "title": "Nematode & Soil-Borne Fungal Pathogen Screening",
      "titleTa": "மண் நூற்புழு & பூஞ்சை நோய்க்கிருமி பரிசோதனை",
      "image": "vivasayam/images/products/nematode-fungus-test.jpg",
      "description": "Microscopic identification of root-knot nematodes, Fusarium wilt, Rhizoctonia root rot, and Phytophthora damping-off.",
      "descriptionTa": "வேர் முடிச்சு நூற்புழுக்கள், வாடல் நோய் மற்றும் வேர் அழுகல் உண்டாக்கும் நச்சு பூஞ்சைகளை நுண்ணோக்கி மூலம் கண்டறியும் ஆய்வு.",
      "specifications": "Includes pathogen count per gram of soil and biological control treatment protocol.",
      "specificationsTa": "மண்ணில் உள்ள நோய்க்கிருமிகளின் எண்ணிக்கை மற்றும் அவற்றை இயற்கை முறையில் அழிக்கும் மருத்துவ முறை.",
      "optionType": "Service",
      "price": "₹600",
      "priceUnit": "per sample",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹600",
      "wholesalePrice": "₹500 / sample (5+ samples)",
      "packSize": "1 Soil + Root Sample",
      "availability": "Available",
      "bookingRequirements": "Essential for polyhouse crops, banana, ginger, tomato, and pomegranate growers.",
      "bookingRequirementsTa": "வாழை, தக்காளி, இஞ்சி, மாதுளை மற்றும் பாலிஹவுஸ் பயிரிடுவோருக்கு மிகவும் அத்தியாவசியமானது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "heavy-metals-residue-test",
      "title": "Soil Heavy Metals & Toxic Chemical Residue Analysis",
      "titleTa": "கன உலோகங்கள் & ரசாயன நச்சு எச்ச பரிசோதனை",
      "image": "vivasayam/images/products/heavy-metals-residue-test.jpg",
      "description": "Advanced spectrometer screening for Lead (Pb), Cadmium (Cd), Arsenic (As), and persistent organochlorine pesticide residues.",
      "descriptionTa": "ஈயம், காட்மியம், ஆர்சனிக் போன்ற நச்சு உலோகங்கள் மற்றும் பூச்சிக்கொல்லி எச்சங்கள் மண்ணில் உள்ளதா என்பதை அறியும் பரிசோதனை.",
      "specifications": "AAS / ICP Spectrometry detection down to 0.01 PPM; satisfies export and organic certification audits.",
      "specificationsTa": "ஏற்றுமதி மற்றும் ஆர்கானிக் சான்றிதழ் பெற தேவையான சர்வதேச தர சோதனையறிக்கை.",
      "optionType": "Service",
      "price": "₹1,500",
      "priceUnit": "per sample",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹1,500",
      "wholesalePrice": "₹1,250 / sample (Bulk)",
      "packSize": "500g Soil Sample",
      "availability": "Available",
      "bookingRequirements": "NABL accredited test format. 5 business days processing time.",
      "bookingRequirementsTa": "NABL அங்கீகாரம் பெற்ற சோதனை முறை. 5 வேலை நாட்களில் விரிவான அறிக்கை.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "organic-carbon-biomass-test",
      "title": "Soil Organic Carbon (SOC) & Microbial Activity Assay",
      "titleTa": "கரிம கார்பன் & மண் நுண்ணுயிர் பெருக்க பரிசோதனை",
      "image": "vivasayam/images/products/organic-carbon-biomass-test.jpg",
      "description": "Assessment of humus levels, active soil carbon, and beneficial bacteria/fungi population to evaluate regenerative health.",
      "descriptionTa": "மண்ணின் உயிர்ப்புத்தன்மை, மட்கிய கரிம கார்பன் சதவீதம் மற்றும் நன்மை செய்யும் நுண்ணுயிரிகளின் எண்ணிக்கையை அளவிடும் பரிசோதனை.",
      "specifications": "Chromic acid titration for SOC %, Dehydrogenase enzyme activity assay, Colony Forming Units (CFU).",
      "specificationsTa": "கரிம கார்பன் சதவீதம், என்சைம் செயல்பாடு மற்றும் நுண்ணுயிர் பெருக்க அளவு கண்டறியப்படும்.",
      "optionType": "Service",
      "price": "₹500",
      "priceUnit": "per sample",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹500",
      "wholesalePrice": "₹400 / sample",
      "packSize": "1 Soil Sample",
      "availability": "Available",
      "bookingRequirements": "Provides organic amendment guidelines (compost and green manure dosage).",
      "bookingRequirementsTa": "கரிம கார்பனை உயர்த்த தேவையான தொழுவுரம் மற்றும் பசுந்தாள் உர அளவு பரிந்துரைக்கப்படும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "micronutrient-deficiency-pack",
      "title": "Micronutrient Complete Diagnostic Package (Zn, Fe, Cu, Mn, B)",
      "titleTa": "நுண்ணூட்டச்சத்து குறைபாடு சிறப்பு பரிசோதனை (Zn, Fe, Cu, Mn, B)",
      "image": "vivasayam/images/products/micronutrient-deficiency-pack.jpg",
      "description": "Atomic Absorption Spectrophotometry (AAS) analysis of 5 critical trace elements to remedy leaf yellowing and low yields.",
      "descriptionTa": "இலை மஞ்சள் நிறமாதல் மற்றும் பூ உதிர்வதை தடுக்கும் 5 அத்தியாவசிய நுண்ணூட்டச்சத்துக்கள் துல்லிய பரிசோதனை.",
      "specifications": "Zinc (Zn), Iron (Fe), Copper (Cu), Manganese (Mn), and Boron (B) accurate ppm measurement.",
      "specificationsTa": "துத்தநாகம், இரும்பு, தாமிரம், மாங்கனீசு மற்றும் போரான் சத்துக்கள் மிகத் துல்லியமாக கணக்கிடப்படும்.",
      "optionType": "Service",
      "price": "₹550",
      "priceUnit": "per sample",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹550",
      "wholesalePrice": "₹450 / sample",
      "packSize": "1 Soil Sample",
      "availability": "Available",
      "bookingRequirements": "Critical for citrus, banana, paddy, cotton and jasmine farms.",
      "bookingRequirementsTa": "எலுமிச்சை, வாழை, நெல், பருத்தி மற்றும் மல்லிகை விவசாயிகளுக்கு மிகவும் பயனுள்ளது.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    },
    {
      "id": "leaf-tissue-petiole-test",
      "title": "Plant Leaf Tissue & Petiole Nutrient Analysis",
      "titleTa": "பயிர் இலை & தண்டு திசு ஊட்டச்சத்து பரிசோதனை",
      "image": "vivasayam/images/products/leaf-tissue-petiole-test.jpg",
      "description": "Direct analysis of plant leaves to identify actual nutrient uptake and diagnose hidden hunger during standing crop season.",
      "descriptionTa": "நிற்கும் பயிரில் ஊட்டச்சத்துக்கள் சரியாக சென்றடைகிறதா என்பதை இலை திசுக்களை பரிசோதித்து உடனடியாக கண்டறிதல்.",
      "specifications": "Total N, P, K, Ca, Mg, S and trace minerals in leaf tissue, comparison with standard sufficiency index.",
      "specificationsTa": "இலையில் உள்ள தழை, மணி, சாம்பல், சுண்ணாம்பு மற்றும் மெக்னீசியம் சத்துக்களின் நேரடி அளவு.",
      "optionType": "Service",
      "price": "₹650",
      "priceUnit": "per sample",
      "pricePerDay": "N/A",
      "pricePerAcre": "N/A",
      "purchasePrice": "₹650",
      "wholesalePrice": "₹550 / sample",
      "packSize": "25 Fresh Leaves Sample",
      "availability": "Available",
      "bookingRequirements": "Collect fresh mature leaves and dispatch in ventilated paper bag within 24 hours.",
      "bookingRequirementsTa": "புதிய இலை மாதிரிகளை காகித பையில் வைத்து 24 மணிநேரத்தில் ஆய்வகத்திற்கு அனுப்ப வேண்டும்.",
      "providerName": "Namma Vivasayee Verified Hub",
      "providerInfo": "Verified & Certified Service Provider",
      "serviceLocations": [],
      "isActive": true
    }
  ]
};

// Helper to build multi-tier pricing HTML
function buildProductPricingHTML(p, lang) {
  const parts = [];
  
  // 1. Primary rate / Hourly rate
  if (p.price && p.price.trim()) {
    const isRental = p.optionType === 'Rental' || (p.priceUnit && p.priceUnit.includes('hour'));
    const label = isRental ? (lang === 'ta' ? 'வாடகை / மணி' : 'Rent / Hour') : (lang === 'ta' ? 'சேவை கட்டணம்' : 'Price / Fee');
    parts.push(`
      <div class="bms-price-pill bms-price-primary">
        <span class="bms-pill-label">${label}</span>
        <span class="bms-pill-val">${p.price} <small class="bms-pill-unit">${p.priceUnit || ''}</small></span>
      </div>
    `);
  }
  
  // 2. Daily rental rate
  if (p.pricePerDay && p.pricePerDay.trim()) {
    parts.push(`
      <div class="bms-price-pill bms-price-day">
        <span class="bms-pill-label">${lang === 'ta' ? 'நாள் வாடகை' : 'Per Day'}</span>
        <span class="bms-pill-val">${p.pricePerDay}</span>
      </div>
    `);
  }

  // 3. Per acre rate
  if (p.pricePerAcre && p.pricePerAcre.trim()) {
    parts.push(`
      <div class="bms-price-pill bms-price-acre">
        <span class="bms-pill-label">${lang === 'ta' ? 'ஏக்கர் வீதம்' : 'Per Acre'}</span>
        <span class="bms-pill-val">${p.pricePerAcre}</span>
      </div>
    `);
  }

  // 4. Purchase price (Buy)
  if (p.purchasePrice && p.purchasePrice.trim()) {
    parts.push(`
      <div class="bms-price-pill bms-price-buy">
        <span class="bms-pill-label">${lang === 'ta' ? 'விலைக்கு வாங்க' : 'Buy Price'}</span>
        <span class="bms-pill-val">${p.purchasePrice}</span>
      </div>
    `);
  }

  // 5. Wholesale price
  if (p.wholesalePrice && p.wholesalePrice.trim()) {
    parts.push(`
      <div class="bms-price-pill bms-price-wholesale">
        <span class="bms-pill-label">${lang === 'ta' ? 'மொத்த கட்டணம் (Wholesale)' : 'Wholesale / Bulk'}</span>
        <span class="bms-pill-val">${p.wholesalePrice}</span>
      </div>
    `);
  }

  // If no pricing fields are present at all:
  if (parts.length === 0) {
    return `
      <div class="bms-price-pill bms-price-contact">
        <span class="bms-pill-label">${lang === 'ta' ? 'விலை விபரம்' : 'Pricing'}</span>
        <span class="bms-pill-val">${lang === 'ta' ? 'விலை அறிய தொடர்பு கொள்ளவும்' : 'Contact for Price'}</span>
      </div>
    `;
  }

  return parts.join("");
}

function renderServiceDetail(service, lang) {
  const sData = service[lang] || service.en;
  // Get products from database service object or fallback
  let allProds = service.products || [];
  if (!allProds || allProds.length === 0) {
    allProds = BMS_FALLBACK_PRODUCTS[service.id] || [];
  }

  const container = document.createElement("div");
  container.className = "main-content-container bms-content-container";

  // Header
  const header = document.createElement("div");
  header.className = "page-header";
  header.innerHTML = `
    <button class="back-btn" onclick="window.location.hash='book'">&#8592;</button>
    <div class="book-header-icon-wrapper">
      <span class="book-header-emoji">${service.icon}</span>
    </div>
    <div>
      <h2>${sData.title}</h2>
      <p style="font-size:0.84rem; color:#476550; margin-top:2px;">${sData.description}</p>
    </div>
  `;
  container.appendChild(header);

  // Filter & Search Toolbar with Location Filter
  const filterToolbar = document.createElement("div");
  filterToolbar.className = "bms-filter-toolbar";
  filterToolbar.innerHTML = `
    <div class="bms-search-input-group">
      <span class="bms-search-icon">🔍</span>
      <input type="search" id="bms-prod-search" class="bms-search-input" placeholder="${lang === 'ta' ? 'சேவைகள், உபகரணங்கள், விவரங்களை தேடுங்கள்...' : 'Search services, equipment, providers, specs...'}" />
    </div>
    <div class="bms-filter-actions">
      <!-- Location Filter -->
      <select class="bms-filter-select" id="bms-filter-location">
        <option value="all">📍 ${lang === 'ta' ? 'அனைத்து பகுதிகள் (All Locations)' : 'All Locations'}</option>
        <option value="Thanjavur">Thanjavur (தஞ்சாவூர்)</option>
        <option value="Tiruvarur">Tiruvarur (திருவாரூர்)</option>
        <option value="Nagapattinam">Nagapattinam (நாகப்பட்டினம்)</option>
        <option value="Mayiladuthurai">Mayiladuthurai (மயிலாடுதுறை)</option>
        <option value="Tiruchirappalli">Tiruchirappalli (திருச்சிராப்பள்ளி)</option>
        <option value="Madurai">Madurai (மதுரை)</option>
        <option value="Dindigul">Dindigul (திண்டுக்கல்)</option>
        <option value="Theni">Theni (தேனி)</option>
        <option value="Virudhunagar">Virudhunagar (விருதுநகர்)</option>
        <option value="Coimbatore">Coimbatore (கோயம்புத்தூர்)</option>
        <option value="Tiruppur">Tiruppur (திருப்பூர்)</option>
        <option value="Erode">Erode (ஈரோடு)</option>
        <option value="Salem">Salem (சேலம்)</option>
        <option value="Namakkal">Namakkal (நாமக்கல்)</option>
        <option value="Karur">Karur (கரூர்)</option>
        <option value="Krishnagiri">Krishnagiri (கிருஷ்ணகிரி)</option>
        <option value="Dharmapuri">Dharmapuri (தர்மபுரி)</option>
        <option value="Villupuram">Villupuram (விழுப்புரம்)</option>
        <option value="Cuddalore">Cuddalore (கடலூர்)</option>
        <option value="Kallakurichi">Kallakurichi (கள்ளக்குறிச்சி)</option>
        <option value="Tirunelveli">Tirunelveli (திருநெல்வேலி)</option>
        <option value="Chennai">Chennai (சென்னை)</option>
      </select>

      <select class="bms-filter-select" id="bms-filter-type">
        <option value="all">${lang === 'ta' ? 'அனைத்து வகைகள் (All Types)' : 'All Types'}</option>
        <option value="Rental">${lang === 'ta' ? 'வாடகை (Rental)' : 'Rental'}</option>
        <option value="Service">${lang === 'ta' ? 'சேவை (Service)' : 'Service'}</option>
        <option value="Testing">${lang === 'ta' ? 'பரிசோதனை (Testing)' : 'Testing'}</option>
        <option value="Retail">${lang === 'ta' ? 'சில்லறை (Retail)' : 'Retail'}</option>
        <option value="Wholesale">${lang === 'ta' ? 'மொத்த விற்பனை (Wholesale)' : 'Wholesale'}</option>
      </select>

      <select class="bms-filter-select" id="bms-filter-avail">
        <option value="all">${lang === 'ta' ? 'அனைத்து நிலை (All Status)' : 'All Status'}</option>
        <option value="Available">${lang === 'ta' ? 'கிடைக்கும் (Available)' : 'Available'}</option>
        <option value="unconfirmed">${lang === 'ta' ? 'உறுதிப்படுத்தப்பட உள்ளது' : 'To Be Confirmed'}</option>
      </select>

      <select class="bms-filter-select" id="bms-sort-price">
        <option value="default">${lang === 'ta' ? 'இயல்பு வரிசை' : 'Default Order'}</option>
        <option value="asc">${lang === 'ta' ? 'விலை: குறைவு முதல் அதிகம்' : 'Price: Low to High'}</option>
        <option value="desc">${lang === 'ta' ? 'விலை: அதிகம் முதல் குறைவு' : 'Price: High to Low'}</option>
      </select>
    </div>
  `;
  container.appendChild(filterToolbar);

  // Count banner
  const countBanner = document.createElement("div");
  countBanner.className = "service-count-banner";
  countBanner.id = "bms-count-banner";
  countBanner.innerHTML = `
    <span>${service.icon} <strong id="bms-visible-count">${allProds.length}</strong> ${lang === 'ta' ? 'சேவைகள் மற்றும் உபகரணங்கள் சரிபார்க்கப்பட்டு தயாராக உள்ளன' : 'Services & Equipment Verified and Available'}</span>
  `;
  container.appendChild(countBanner);

  // Products Grid
  const gridContainer = document.createElement("div");
  gridContainer.className = "bms-product-grid";
  gridContainer.id = "bms-product-grid";
  container.appendChild(gridContainer);

  function parseNumericPrice(str) {
    if (!str) return 0;
    const clean = str.replace(/[^0-9]/g, '');
    return clean ? parseInt(clean, 10) : 0;
  }

  function renderCards() {
    gridContainer.innerHTML = "";
    const searchTerm = (document.getElementById("bms-prod-search")?.value || "").toLowerCase().trim();
    const locFilter = document.getElementById("bms-filter-location")?.value || "all";
    const typeFilter = document.getElementById("bms-filter-type")?.value || "all";
    const availFilter = document.getElementById("bms-filter-avail")?.value || "all";
    const sortPrice = document.getElementById("bms-sort-price")?.value || "default";

    let filtered = allProds.filter((p) => {
      const prodTitle = (lang === 'ta' ? (p.titleTa || p.title) : p.title).toLowerCase();
      const prodDesc = (lang === 'ta' ? (p.descriptionTa || p.description) : p.description).toLowerCase();
      const prodSpecs = (lang === 'ta' ? (p.specificationsTa || p.specifications) : p.specifications).toLowerCase();
      const provName = (p.providerName || "").toLowerCase();

      // Search match
      if (searchTerm) {
        const matchesSearch = prodTitle.includes(searchTerm) || prodDesc.includes(searchTerm) || prodSpecs.includes(searchTerm) || provName.includes(searchTerm);
        if (!matchesSearch) return false;
      }

      // Location filter: strictly check if provider serves selected location
      if (locFilter !== "all") {
        const locations = p.serviceLocations || ["All Districts"];
        const servesLocation = locations.some(loc => 
          loc.toLowerCase() === "all districts" || 
          loc.toLowerCase() === locFilter.toLowerCase() ||
          loc.toLowerCase().includes(locFilter.toLowerCase())
        );
        if (!servesLocation) return false;
      }

      // Option type filter
      if (typeFilter !== "all") {
        const opt = (p.optionType || "").toLowerCase();
        if (!opt.includes(typeFilter.toLowerCase())) return false;
      }

      // Availability filter
      if (availFilter !== "all") {
        const isAvail = (p.availability || "Available") === "Available";
        if (availFilter === "Available" && !isAvail) return false;
        if (availFilter === "unconfirmed" && isAvail) return false;
      }

      return true;
    });

    // Sorting
    if (sortPrice === "asc") {
      filtered.sort((a, b) => parseNumericPrice(a.price || a.pricePerDay) - parseNumericPrice(b.price || b.pricePerDay));
    } else if (sortPrice === "desc") {
      filtered.sort((a, b) => parseNumericPrice(b.price || b.pricePerDay) - parseNumericPrice(a.price || a.pricePerDay));
    }

    // Update count banner
    const countEl = document.getElementById("bms-visible-count");
    if (countEl) countEl.innerText = filtered.length;

    if (filtered.length === 0) {
      gridContainer.innerHTML = `
        <div class="bms-empty-box" style="grid-column: 1 / -1; text-align: center; padding: 3rem 1.5rem; background: #fff; border-radius: 12px; border: 1.5px dashed #bce3c8;">
          <p style="font-size: 1.15rem; color: #3b5443; font-weight: 700; margin-bottom: 0.5rem;">${lang === 'ta' ? 'தேர்ந்தெடுக்கப்பட்ட பகுதியில் அல்லது நிபந்தனையில் சேவைகள் எதுவும் கிடைக்கவில்லை' : 'No active verified providers found serving this location / filter'}</p>
          <p style="color: #63786c; font-size: 0.88rem; margin-bottom: 1.2rem;">${lang === 'ta' ? 'தயவுசெய்து இடத்தை மாற்றி அல்லது வடிப்பான்களை மீட்டமைக்கவும்.' : 'Please try selecting \'All Locations\' or adjusting your search filters.'}</p>
          <button type="button" class="bms-slot-btn" onclick="document.getElementById('bms-prod-search').value=''; document.getElementById('bms-filter-location').value='all'; document.getElementById('bms-filter-type').value='all'; document.getElementById('bms-filter-avail').value='all'; document.getElementById('bms-prod-search').dispatchEvent(new Event('input'));">
            ${lang === 'ta' ? 'வடிப்பான்களை மீட்டமைக்கவும்' : 'Reset All Filters'}
          </button>
        </div>
      `;
      return;
    }

    filtered.forEach((p, idx) => {
      const prodTitle = lang === 'ta' ? (p.titleTa || p.title) : p.title;
      const prodDesc = lang === 'ta' ? (p.descriptionTa || p.description) : p.description;
      const prodSpecs = lang === 'ta' ? (p.specificationsTa || p.specifications) : p.specifications;
      const prodReqs = lang === 'ta' ? (p.bookingRequirementsTa || p.bookingRequirements) : p.bookingRequirements;
      let imgSrc = (p.image || "").trim() || service.image || "images/machinery.jpg";
      // If it's a web URL (http:// or https:// or data:image), use it directly!
      if (/^(https?:\/\/|data:image\/)/i.test(imgSrc)) {
        // Direct web URL or base64 data URL
      } else if (imgSrc.startsWith("vivasayam/")) {
        imgSrc = imgSrc.replace(/^vivasayam\//, "");
      } else if (imgSrc.startsWith("/vivasayam/")) {
        imgSrc = imgSrc.replace(/^\/vivasayam\//, "");
      }
      const optType = p.optionType || "Service";
      const isAvail = (p.availability || "Available") === "Available" && p.isActive !== false;
      const availText = isAvail 
        ? (lang === 'ta' ? 'கிடைக்கும்' : 'Available') 
        : (lang === 'ta' ? 'உறுதிப்படுத்தப்பட உள்ளது' : 'Availability to be confirmed');

      const card = document.createElement("div");
      card.className = "bms-product-card";
      card.style.animationDelay = `${Math.min(idx * 0.04, 0.4)}s`;

      card.innerHTML = `
        <div class="bms-product-img-box">
          <img src="${imgSrc}" alt="${prodTitle}" class="bms-product-img" onerror="this.src='${(service.image || 'images/machinery.jpg').replace(/^\/?vivasayam\//, '')}'" />
          <span class="bms-option-badge bms-badge-${optType.toLowerCase()}">${optType}</span>
          <span class="bms-avail-badge ${isAvail ? 'available' : 'unconfirmed'}">
            <span class="bms-dot"></span> ${availText}
          </span>
        </div>
        <div class="bms-product-body">
          <h4 class="bms-product-title">${prodTitle}</h4>
          <p class="bms-product-desc">${prodDesc}</p>
          
          <!-- Provider Information -->
          <div class="bms-provider-badge-box">
            <div class="bms-provider-title-row">
              <span class="bms-provider-shield">🛡️</span>
              <strong class="bms-provider-name">${p.providerName || 'Namma Vivasayee Verified Hub'}</strong>
            </div>
            <div class="bms-provider-sub">${p.providerInfo || (lang === 'ta' ? 'சரிபார்க்கப்பட்ட சேவை மையம்' : 'Verified & Certified Service Hub')}</div>
          </div>

          <!-- Coverage Locations -->
          <div class="bms-location-row">
            <span class="bms-loc-pin">📍</span>
            <span class="bms-loc-cities">
              <strong>${lang === 'ta' ? 'சேவை பகுதிகள்:' : 'Coverage:'}</strong> ${(p.serviceLocations || ['All Districts']).slice(0, 5).join(', ')}${(p.serviceLocations || []).length > 5 ? '...' : ''}
            </span>
          </div>

          ${p.packSize ? `
            <div class="bms-pack-tag">
              <span class="bms-pack-icon">📦</span>
              <span class="bms-pack-text"><strong>${lang === 'ta' ? 'அளவு / விவரம்:' : 'Pack / Capacity:'}</strong> ${p.packSize}</span>
            </div>
          ` : ''}

          ${prodSpecs ? `
            <div class="bms-spec-box">
              <span class="bms-spec-title">${lang === 'ta' ? 'விவரக்குறிப்புகள் / தரம்:' : 'Specifications / Details:'}</span>
              <span>${prodSpecs}</span>
            </div>
          ` : ''}

          ${prodReqs ? `
            <div class="bms-req-box">
              <strong>⚠️ ${lang === 'ta' ? 'முன்பதிவு வழிகாட்டுதல்:' : 'Booking Requirement:'}</strong> ${prodReqs}
            </div>
          ` : ''}

          <div class="bms-product-footer">
            <div class="bms-pricing-container">
              ${buildProductPricingHTML(p, lang)}
            </div>
            ${isAvail ? `
              <button type="button" class="bms-slot-btn" data-prod-id="${p.id}">
                📅 <span>${lang === 'ta' ? 'முன்பதிவு செய்' : 'Request for Slot'}</span>
              </button>
            ` : `
              <button type="button" class="bms-slot-btn bms-slot-btn--disabled" disabled title="Currently unavailable">
                🚫 <span>${lang === 'ta' ? 'தற்போது கிடைக்கவில்லை' : 'Unavailable'}</span>
              </button>
            `}
          </div>
        </div>
      `;

      // Button event listener
      const btn = card.querySelector(".bms-slot-btn:not([disabled])");
      if (btn) {
        btn.addEventListener("click", () => {
          const payload = {
            serviceId: service.id,
            categoryName: sData.title,
            productId: p.id,
            productName: prodTitle,
            providerName: p.providerName || 'Namma Vivasayee Verified Hub',
            providerInfo: p.providerInfo || '',
            serviceLocations: p.serviceLocations || ['All Districts'],
            price: p.price || p.pricePerDay || p.purchasePrice || '',
            optionType: optType
          };
          if (typeof window.onRequestSlot === 'function') {
            window.onRequestSlot(payload);
          } else if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'OPEN_BOOK_SLOT', ...payload }, '*');
          }
        });
      }

      gridContainer.appendChild(card);
    });
  }

  // Hook up search & filter listeners
  setTimeout(() => {
    const sInput = document.getElementById("bms-prod-search");
    const lSelect = document.getElementById("bms-filter-location");
    const tSelect = document.getElementById("bms-filter-type");
    const aSelect = document.getElementById("bms-filter-avail");
    const pSort = document.getElementById("bms-sort-price");

    if (sInput) sInput.addEventListener("input", renderCards);
    if (lSelect) lSelect.addEventListener("change", renderCards);
    if (tSelect) tSelect.addEventListener("change", renderCards);
    if (aSelect) aSelect.addEventListener("change", renderCards);
    if (pSort) pSort.addEventListener("change", renderCards);
  }, 10);

  renderCards();

  // Mandatory Official Namma Vivasayee Contact Information Section
  const contactCard = document.createElement("div");
  contactCard.className = "bms-official-contact-card";
  contactCard.innerHTML = `
    <div class="bms-contact-top">
      <span class="bms-contact-icon">📞</span>
      <div>
        <h3 class="bms-contact-title">${lang === 'ta' ? 'கூடுதல் விவரங்களுக்கு எங்களை தொடர்பு கொள்ளவும்:' : 'For more details, contact us:'}</h3>
        <p class="bms-contact-sub">${lang === 'ta' ? 'நம்ம விவசாயி அதிகாரப்பூர்வ உதவி மையம்' : 'Official Namma Vivasayee Customer Support'}</p>
      </div>
    </div>
    <div class="bms-contact-links">
      <div class="bms-contact-row">
        <span class="bms-contact-lbl">${lang === 'ta' ? 'தொலைபேசி:' : 'Phone:'}</span>
        <a href="tel:+918148402208" class="bms-contact-val bms-tel-link">+91 81484 02208</a>
      </div>
      <div class="bms-contact-row">
        <span class="bms-contact-lbl">${lang === 'ta' ? 'மின்னஞ்சல்:' : 'Email:'}</span>
        <a href="mailto:nammavivasayee30@gmail.com" class="bms-contact-val bms-mail-link">nammavivasayee30@gmail.com</a>
      </div>
    </div>
    <div class="bms-contact-btns">
      <a href="tel:+918148402208" class="bms-btn bms-btn-call">
        <span>📞</span> ${lang === 'ta' ? 'இப்போது அழைக்கவும்' : 'Call Now'}
      </a>
      <a href="mailto:nammavivasayee30@gmail.com" class="bms-btn bms-btn-mail">
        <span>✉️</span> ${lang === 'ta' ? 'மின்னஞ்சல் அனுப்பவும்' : 'Email Us'}
      </a>
    </div>
    <p class="bms-privacy-note">
      🔒 ${lang === 'ta' 
        ? 'பாதுகாப்பு விதி: அனைத்து முன்பதிவுகளும் நம்ம விவசாயி தளம் மூலமாக மட்டுமே ஒருங்கிணைக்கப்படுகின்றன. தனிப்பட்ட விற்பனையாளர் எண்கள் பகிரப்பட மாட்டாது.' 
        : 'Privacy & Security: All bookings, machinery rentals, and consultations are coordinated directly through official Namma Vivasayee channels. Individual vendor personal details remain private.'}
    </p>
  `;
  container.appendChild(contactCard);

  // Back to all services button
  const backBtn = document.createElement("div");
  backBtn.className = "service-back-all";
  backBtn.innerHTML = `
    <a href="#book" class="service-back-all-btn">
      ← ${lang === 'ta' ? 'அனைத்து பிரிவுகளுக்கும் திரும்பு' : 'Back to All Categories'}
    </a>
  `;
  container.appendChild(backBtn);

  appRoot.appendChild(container);
}

// Initial render
window.addEventListener("hashchange", renderApp);
window.addEventListener("languageChanged", renderApp);
document.addEventListener("DOMContentLoaded", renderApp);
