import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "framer-motion";

const h = React.createElement;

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

function BikeModelShowcase() {
  const [activeId, setActiveId] = useState(() => modelFromHash() ?? "classico");
  const [language, setModelLanguage] = useState(() => document.documentElement.lang);
  useEffect(() => {
    function syncModel() {
      const id = modelFromHash();
      if (id) setActiveId(id);
    }
    window.addEventListener("hashchange", syncModel);
    return () => window.removeEventListener("hashchange", syncModel);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const syncLanguage = () => setModelLanguage(root.lang);
    const observer = new MutationObserver(syncLanguage);
    observer.observe(root, { attributes: true, attributeFilter: ["lang"] });
    syncLanguage();
    return () => observer.disconnect();
  }, []);

  const copy = MODEL_COPY[language];
  const activeModel = localizeModel(BIKE_MODEL_DATA[activeId], copy);

  return h(
    "section",
    {
      className:
        "spatial-model-page relative isolate overflow-hidden px-5 py-8 sm:px-8 lg:px-10",
      style: {
        "--model-accent": activeModel.accent,
        "--model-accent-soft": activeModel.accentSoft,
      },
    },
    h(
      "div",
      { className: "spatial-model-layout relative z-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)] lg:items-center" },
      h(
        motion.div,
        {
          className: "spatial-model-copy max-w-[27rem] self-center",
          initial: { opacity: 0, x: -24 },
          animate: { opacity: 1, x: 0 },
          transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
        },
        h("p", { className: "section-label" }, copy?.eyebrow ?? "SUME model"),
        h(
          motion.div,
          {
            key: activeModel.id,
            initial: { opacity: 0, y: 18, filter: "blur(8px)" },
            animate: { opacity: 1, y: 0, filter: "blur(0px)" },
            transition: { duration: 0.38, ease: [0.16, 1, 0.3, 1] },
          },
          h("h1", { className: "mt-4 text-5xl font-bold leading-none" }, activeModel.title),
          h("p", { className: "mt-5 text-lg font-semibold" }, activeModel.category),
          h("p", { className: "mt-5 text-base leading-7 text-[var(--text-soft)]" }, activeModel.description),
        ),
      ),
      h(BikeVisual, { model: activeModel }),
      h(BikeDetails, { model: activeModel, title: copy?.specsTitle ?? "Model specs" }),
    ),
    h(ModelSwitcher, { activeId, onChange: setActiveId }),
  );
}

function BikeVisual({ model }) {
  const [loadedImage, setLoadedImage] = useState(null);
  const hasPhoto = loadedImage === model.image;

  return h(
    "div",
    { className: "spatial-product-wrap relative flex min-h-[380px] items-center justify-center lg:min-h-[500px]" },
    h(
      motion.div,
      {
        key: model.id,
        className: "spatial-bike-visual",
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.25 },
      },
      h("img", {
        src: model.image,
        alt: model.imageAlt,
        ...model.imageSize,
        draggable: "false",
        hidden: !hasPhoto,
        onLoad: () => setLoadedImage(model.image),
      }),
      !hasPhoto && h(BikeFallback, { model }),
    ),
  );
}

function BikeFallback({ model }) {
  return h(
    "svg",
    {
      className: "spatial-bike-fallback",
      viewBox: "0 0 820 420",
      role: "img",
      "aria-label": model.imageAlt,
    },
    h("circle", { className: "spatial-bike-wheel", cx: "208", cy: "306", r: "84" }),
    h("circle", { className: "spatial-bike-wheel", cx: "610", cy: "306", r: "84" }),
    h("path", { className: "spatial-bike-frame", d: "M208 306 L356 174 L416 292 L610 306 L500 174 L356 174 L416 292 L208 306" }),
    h("path", { className: "spatial-bike-detail", d: "M356 174 L336 112 M304 112 H380 M500 174 L536 104 M522 104 H626 M600 104 L642 82" }),
    h("path", { className: "spatial-bike-frame spatial-bike-frame--accent", d: model.id === "glide" ? "M186 278 C300 220 452 220 628 282" : "M282 240 C368 198 474 204 565 255" }),
    model.id === "electro"
      ? h("rect", { className: "spatial-bike-battery", x: "394", y: "218", width: "116", height: "42", rx: "18" })
      : null,
    model.id === "classico"
      ? h("path", { className: "spatial-bike-basket", d: "M632 150 H722 L700 216 H650 Z M650 172 H714 M644 194 H706" })
      : null,
    model.id === "glide"
      ? h("path", { className: "spatial-bike-glide", d: "M154 358 C274 388 536 388 684 352" })
      : null,
  );
}

function BikeDetails({ model, title }) {
  return h(
    motion.aside,
    {
      id: "model-specs",
      className: "spatial-specs self-center",
      "aria-labelledby": "model-specs-title",
      layout: true,
      transition: { layout: { duration: 0.42, ease: [0.16, 1, 0.3, 1] } },
    },
    h("h2", { id: "model-specs-title", className: "spatial-specs-title" }, title),
    h(
      motion.dl,
      {
        key: model.id,
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.28 },
        className: "spatial-specs-list",
      },
      model.specs.map(({ label, value }) =>
        h("div", { className: "spatial-spec-row", key: label }, h("dt", null, label), h("dd", null, value)),
      ),
    ),
  );
}

function ModelSwitcher({ activeId, onChange }) {
  return h(
    "div",
    { className: "spatial-switcher-wrap relative z-20 mx-auto mt-8 flex w-full max-w-[560px] justify-center" },
    h(
      "div",
      { className: "spatial-switcher flex w-full items-center justify-between gap-2 rounded-full p-2" },
      MODEL_IDS.map((id) => {
        const model = BIKE_MODEL_DATA[id];
        const isActive = activeId === id;

        return h(
          motion.button,
          {
            key: id,
            type: "button",
            layout: true,
            onClick: () => onChange(id),
            className: `spatial-switcher-button ${isActive ? "is-active" : ""}`,
            "aria-pressed": isActive,
          },
          isActive ? h(motion.span, { className: "spatial-switcher-active", layoutId: "activeModelTab" }) : null,
          h("span", { className: "relative z-10" }, model.title),
        );
      }),
    ),
  );
}

const rootElement = document.getElementById("bike-model-showcase-root");

if (rootElement) {
  createRoot(rootElement).render(h(BikeModelShowcase));
}
