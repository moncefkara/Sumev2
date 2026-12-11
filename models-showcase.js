const BIKE_MODEL_DATA = {
  classico: {
    id: "classico",
    title: "Classico",
    category: "Urban Classic",
    description:
      "A simple, reliable city bike designed for daily movement, short rides, and accessible public transport.",
    image: "./assets/classico-bike.png?v=2",
    imageSize: { width: 1536, height: 1024 },
    imageAlt: "Classico city bike with a teal front basket",
    accent: "#25f0df",
    accentSoft: "#9af8f0",
    specs: [
      { label: "Power", value: "Pedal-powered" },
      { label: "Frame", value: "Step-through" },
      { label: "Cargo", value: "Front basket and rear rack" },
      { label: "Parking", value: "Center stand" },
    ],
  },
  electro: {
    id: "electro",
    title: "Electro",
    category: "Smart E-Bike",
    description:
      "An electric-assisted model built for longer city rides, hills, and effortless commuting.",
    image: "./assets/electro-bike.png?v=2",
    imageSize: { width: 1536, height: 1024 },
    imageAlt: "Electro e-bike with a teal front basket and rear rack",
    accent: "#42e8ff",
    accentSoft: "#c4fbff",
    specs: [
      { label: "Power", value: "Electric pedal assist" },
      { label: "Cockpit", value: "Handlebar display" },
      { label: "Cargo", value: "Front basket and rear rack" },
      { label: "Lighting", value: "Front headlight" },
    ],
  },
  glide: {
    id: "glide",
    title: "Glide",
    category: "Urban E-Scooter",
    description:
      "A compact electric scooter for short city trips and easy everyday mobility.",
    image: "./assets/glide-scooter.png?v=2",
    imageSize: { width: 1199, height: 1312 },
    imageAlt: "Glide electric scooter with a teal stem and black deck",
    accent: "#53d0dc",
    accentSoft: "#b7f4ff",
    specs: [
      { label: "Power", value: "Electric motor" },
      { label: "Riding position", value: "Stand-up deck" },
      { label: "Cockpit", value: "Handlebar display" },
      { label: "Lighting", value: "Front headlight" },
    ],
  },
};

const MODEL_IDS = Object.keys(BIKE_MODEL_DATA);
const MODEL_COPY = {
  fr: {
    eyebrow: "Gamme SUME",
    specsTitle: "Caractéristiques",
    classico: ["Vélo de ville", "Un vélo simple et fiable pour les petits trajets et les déplacements de tous les jours.", "Vélo Classico avec un panier avant turquoise"],
    electro: ["Vélo à assistance électrique", "L’assistance au pédalage facilite les montées et les trajets plus longs.", "Vélo électrique Electro avec panier avant et porte-bagages arrière"],
    glide: ["Trottinette électrique", "Une trottinette compacte pour les petits trajets en ville.", "Trottinette Glide avec une colonne turquoise et un plateau noir"],
    terms: {
      Power: "Propulsion", Frame: "Cadre", Cargo: "Rangement", Parking: "Stationnement",
      Cockpit: "Commandes", Lighting: "Éclairage", "Riding position": "Position de conduite",
      "Pedal-powered": "Pédalage sans assistance", "Step-through": "Cadre ouvert",
      "Front basket and rear rack": "Panier avant et porte-bagages arrière",
      "Center stand": "Béquille centrale", "Electric pedal assist": "Assistance au pédalage",
      "Handlebar display": "Écran au guidon", "Front headlight": "Phare avant",
      "Electric motor": "Moteur électrique", "Stand-up deck": "Plateau pour rouler debout",
    },
  },
  ar: {
    eyebrow: "طرازات SUME",
    specsTitle: "المواصفات",
    classico: ["دراجة للمدينة", "دراجة بسيطة وعملية للمشاوير القصيرة والتنقّل اليومي.", "دراجة Classico بسلة أمامية فيروزية"],
    electro: ["دراجة بمساعدة كهربائية", "تسهّل مساعدة الدوّاسات صعود المرتفعات وقطع مسافات أطول.", "دراجة Electro الكهربائية بسلة أمامية وحامل أمتعة خلفي"],
    glide: ["سكوتر كهربائي", "سكوتر مدمج للمشاوير القصيرة داخل المدينة.", "سكوتر Glide بعمود توجيه فيروزي ومنصّة سوداء"],
    terms: {
      Power: "طريقة الدفع", Frame: "الهيكل", Cargo: "حمل الأمتعة", Parking: "الركن",
      Cockpit: "التحكّم", Lighting: "الإضاءة", "Riding position": "وضعية القيادة",
      "Pedal-powered": "دوّاسات دون مساعدة كهربائية", "Step-through": "هيكل مفتوح",
      "Front basket and rear rack": "سلّة أمامية وحامل أمتعة خلفي",
      "Center stand": "مسند مركزي", "Electric pedal assist": "مساعدة كهربائية عند استخدام الدوّاسات",
      "Handlebar display": "شاشة على المقود", "Front headlight": "مصباح أمامي",
      "Electric motor": "محرّك كهربائي", "Stand-up deck": "منصّة للقيادة وقوفًا",
    },
  },
};

function localizeModel(model, copy) {
  if (!copy) return model;
  const [category, description, imageAlt] = copy[model.id];
  const specs = model.specs.map(({ label, value }) => ({
    label: copy.terms[label] ?? label,
    value: copy.terms[value] ?? value,
  }));
  return { ...model, category, description, imageAlt, specs };
}

function modelFromHash() {
  const id = window.location.hash.slice(1);
  return MODEL_IDS.includes(id) ? id : null;
}

const root = document.getElementById("bike-model-showcase-root");
if (root) {
  root.innerHTML = `
    <section class="spatial-model-page">
      <div class="spatial-model-layout">
        <div class="spatial-model-copy">
          <p class="section-label" data-model-eyebrow></p>
          <h1 data-model-name></h1>
          <p class="spatial-model-category"></p>
          <p class="spatial-model-description"></p>
        </div>
        <div class="spatial-product-wrap"><div class="spatial-bike-visual"><img draggable="false" alt=""></div></div>
        <aside id="model-specs" class="spatial-specs" aria-labelledby="model-specs-title">
          <h2 id="model-specs-title" class="spatial-specs-title"></h2>
          <dl class="spatial-specs-list"></dl>
        </aside>
      </div>
      <div class="spatial-switcher-wrap"><div class="spatial-switcher" role="group"></div></div>
    </section>`;
  const select = (selector) => root.querySelector(selector);
  const page = select(".spatial-model-page");
  const switcher = select(".spatial-switcher");
  const photo = select(".spatial-bike-visual img");
  const specs = select(".spatial-specs-list");
  const buttons = new Map();
  let activeId = modelFromHash() || MODEL_IDS[0];

  function render() {
    const lang = document.documentElement.lang;
    const copy = MODEL_COPY[lang];
    const model = localizeModel(BIKE_MODEL_DATA[activeId], copy);
    page.style.setProperty("--model-accent", model.accent);
    page.style.setProperty("--model-accent-soft", model.accentSoft);
    select("[data-model-eyebrow]").textContent = copy?.eyebrow ?? "SUME model";
    select("[data-model-name]").textContent = model.title;
    select(".spatial-model-category").textContent = model.category;
    select(".spatial-model-description").textContent = model.description;
    select("#model-specs-title").textContent = copy?.specsTitle ?? "Model specs";
    switcher.setAttribute("aria-label", { fr: "Choisir un modèle", ar: "اختر الطراز" }[lang] || "Choose a model");
    photo.alt = model.imageAlt;
    if (photo.getAttribute("src") !== model.image) {
      photo.width = model.imageSize.width;
      photo.height = model.imageSize.height;
      photo.src = model.image;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        photo.getAnimations().forEach((animation) => animation.cancel());
        photo.animate([{ opacity: 0.65 }, { opacity: 1 }], { duration: 180 });
      }
    }
    specs.replaceChildren(...model.specs.map(({ label, value }) => {
      const row = document.createElement("div");
      const term = document.createElement("dt");
      const detail = document.createElement("dd");
      row.className = "spatial-spec-row";
      term.textContent = label;
      detail.textContent = value;
      row.append(term, detail);
      return row;
    }));
    for (const [id, button] of buttons) {
      button.classList.toggle("is-active", id === activeId);
      button.setAttribute("aria-pressed", String(id === activeId));
    }
  }

  for (const id of MODEL_IDS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "spatial-switcher-button";
    button.textContent = BIKE_MODEL_DATA[id].title;
    button.addEventListener("click", () => {
      activeId = id;
      history.replaceState(null, "", `#${id}`);
      render();
    });
    buttons.set(id, button);
    switcher.append(button);
  }
  window.addEventListener("hashchange", () => {
    activeId = modelFromHash() || MODEL_IDS[0];
    render();
  });
  new MutationObserver(render).observe(document.documentElement, { attributeFilter: ["lang"] });
  render();
}
