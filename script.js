const projects = [
  {
    id: "calendar",
    title: "《湖山岁月历》立体日历设计",
    subtitle: "Cultural product & storytelling",
    cover: "./assets/project2.jpg",
    pages: [
      "calender1.jpg",
      "calender2.jpg",
      "calender3.jpg",
      "calender4.jpg",
    ],
    badge: "PROJECT",
    tone: "project",
  },
  {
    id: "fifth-project",
    title: "翻花首饰",
    subtitle: "Traditional Craft & Modern Design",
    cover: "./assets/project5.png",
    pages: ["fanhua1.jpg", "fanhua2.jpg", "fanhua3.jpg", "fanhua4.jpg"],
    badge: "PROJECT",
    tone: "project",
  },
  {
    id: "give-me-four",
    title: "Give Me Four！NFC 交互活动",
    subtitle: "Interactive experience & campaign",
    cover: "./assets/project1.jpg",
    pages: ["nfc1.jpg", "nfc2.jpg", "nfc3.jpg", "nfc4.jpg", "nfc5.jpg"],
    badge: "PROJECT",
    tone: "project",
  },
  {
    id: "pop-up-book",
    title: "立体书《和馆长的一天》",
    subtitle: "Personal narrative & paper craft",
    cover: "./assets/project3.jpg",
    pages: ["popup1.jpg", "popup2.jpg"],
    badge: "PROJECT",
    tone: "project",
  },
  {
    id: "social-media",
    title: "小红书官方账号运营",
    subtitle: "Social media operations & video",
    cover: "./assets/work-experience.jpg",
    pages: ["media1.jpg", "media2.jpg", "media3.jpg"],
    badge: "WORK EXPERIENCE",
    tone: "work",
    homeOnly: true,
  },
  {
    id: "more-works",
    title: "更多作品",
    subtitle: "Selected projects & archive",
    cover: "./assets/more.jpg",
    pages: ["more.jpg"],
    badge: "MORE WORKS",
  },
];

const navigableProjects = projects.filter(
  (project) => !project.homeOnly && project.pages.length > 0,
);

const fullPortfolioPages = [
  "intro.png",
  ...navigableProjects.flatMap((project) => project.pages),
];

const imageSizes = {
  "intro.png": [3508, 2480],
};

const overlay = document.querySelector("#portfolio-overlay");
const projectGrid = document.querySelector("#project-grid");
const stage = document.querySelector("#project-stage");
const reader = document.querySelector("#portfolio-reader");
const pagesContainer = document.querySelector("#portfolio-pages");
const emptyState = document.querySelector("#portfolio-empty");
const loadingMessage = document.querySelector(".portfolio-loading");
const viewerTitle = document.querySelector("#viewer-title");
const viewerKicker = document.querySelector("#viewer-kicker");
const openFullButtons = [...document.querySelectorAll("[data-open-full]")];
const closeButton = document.querySelector("[data-close-portfolio]");
const previousButton = document.querySelector("[data-previous-project]");
const nextButton = document.querySelector("[data-next-project]");
const projectLabel = document.querySelector("#current-project-label");

let activeMode = "project";
let activeProjectId = null;
let activeProjectIndex = -1;
let currentPage = 1;
let lastFocusedElement = null;
let loadFallback = null;
let scrollFrame = null;
let pageElements = [];
let activeNavigation = navigableProjects;

function projectById(projectId) {
  return projects.find((project) => project.id === projectId);
}

function projectIndexForPage(page) {
  return navigableProjects.findIndex((project) => project.pages.includes(page));
}

function createPlaceholderArtwork() {
  const artwork = document.createElement("span");
  artwork.className = "placeholder-artwork";
  artwork.setAttribute("aria-hidden", "true");

  for (let index = 0; index < 4; index += 1) {
    artwork.append(document.createElement("span"));
  }

  const number = document.createElement("strong");
  number.textContent = "05";
  artwork.append(number);
  return artwork;
}

function createProjectCard(project) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "project-card";
  card.dataset.projectId = project.id;
  card.setAttribute("aria-label", `查看项目：${project.title}`);

  if (project.id === "more-works") {
    card.classList.add("project-card--more-works");

    const label = document.createElement("span");
    label.className = "more-works-label";
    label.textContent = "MORE WORKS";

    const circle = document.createElement("span");
    circle.className = "more-works-circle";
    circle.setAttribute("aria-hidden", "true");
    circle.textContent = "→";

    card.append(label, circle);
    card.addEventListener("click", () => {
      openProject(project.id);
    });
    return card;
  }

  const media = document.createElement("span");
  media.className = "project-card-media";

  if (project.cover) {
    const image = document.createElement("img");
    image.src = project.cover;
    image.alt = project.title;
    image.loading = "lazy";
    image.decoding = "async";
    image.draggable = false;
    media.append(image);
  } else {
    media.append(createPlaceholderArtwork());
  }

  const badge = document.createElement("span");
  badge.className = `card-status card-status--${project.tone || "project"}`;
  badge.textContent = project.badge;
  media.append(badge);

  const body = document.createElement("span");
  body.className = "project-card-body";

  const title = document.createElement("strong");
  title.textContent = project.title;

  const subtitle = document.createElement("small");
  subtitle.textContent = project.subtitle;

  body.append(title, subtitle);
  card.append(media, body);
  card.addEventListener("click", () => {
    openProject(project.id);
  });
  return card;
}

function renderProjects() {
  const cards = projects.map(createProjectCard);
  projectGrid.replaceChildren(...cards);
}

function prepareOverlay() {
  if (overlay.classList.contains("is-open")) return;

  lastFocusedElement = document.activeElement;
  document.body.classList.add("portfolio-open");
  overlay.removeAttribute("inert");
  overlay.setAttribute("aria-hidden", "false");
  overlay.classList.add("is-open");
}

function completeLoading() {
  window.clearTimeout(loadFallback);
  stage.classList.add("is-loaded");
}

function showLoadError(error) {
  console.error(error);
  if (loadingMessage) {
    loadingMessage.textContent = "图片加载失败，请检查路径后重试。";
  }
}

function createPages(pages, title) {
  pageElements = [];
  pagesContainer.replaceChildren();
  window.clearTimeout(loadFallback);
  stage.classList.remove("is-loaded", "is-empty");

  if (!pages.length) {
    reader.hidden = true;
    emptyState.hidden = false;
    stage.classList.add("is-loaded", "is-empty");
    return;
  }

  reader.hidden = false;
  emptyState.hidden = true;
  loadingMessage.textContent = "正在加载作品…";

  const fragment = document.createDocumentFragment();

  pages.forEach((pageFile, index) => {
    const pageElement = document.createElement("section");
    pageElement.className = "portfolio-page";
    pageElement.dataset.page = pageFile;
    pageElement.setAttribute("aria-label", `${title}第 ${index + 1} 页`);

    const image = document.createElement("img");
    const [imageWidth, imageHeight] = imageSizes[pageFile] || [1684, 1191];
    image.src = `./assets/${pageFile}`;
    image.alt = `${title}第 ${index + 1} 页`;
    image.width = imageWidth;
    image.height = imageHeight;
    image.decoding = "async";
    image.loading = index === 0 ? "eager" : "lazy";
    image.draggable = false;
    image.setAttribute("draggable", "false");

    if (index === 0) {
      image.fetchPriority = "high";
      image.addEventListener("load", completeLoading, { once: true });
      image.addEventListener(
        "error",
        () => showLoadError(new Error(`Failed to load page ${pageFile}`)),
        { once: true },
      );
    }

    pageElement.append(image);
    fragment.append(pageElement);
    pageElements.push(pageElement);
  });

  pagesContainer.replaceChildren(fragment);
  reader.scrollTop = 0;
  loadFallback = window.setTimeout(completeLoading, 4000);
}

function updateProjectControls(projectIndex) {
  if (activeMode === "full" && projectIndex < 0) {
    if (previousButton) previousButton.disabled = false;
    if (nextButton) nextButton.disabled = activeNavigation.length === 0;
    if (projectLabel) projectLabel.textContent = "完整作品集";
    return;
  }

  if (previousButton) previousButton.disabled = projectIndex === 0;
  if (nextButton) {
    nextButton.disabled = projectIndex >= activeNavigation.length - 1;
  }
  if (projectLabel) {
    projectLabel.textContent = `项目 ${projectIndex + 1} / ${activeNavigation.length}`;
  }
}

function showProject(projectId) {
  const project = projectById(projectId);
  const projectIndex = activeNavigation.findIndex((item) => item.id === projectId);
  if (!project || projectIndex < 0) return;

  activeMode = project.homeOnly ? "home-only" : "project";
  activeProjectId = project.id;
  activeProjectIndex = projectIndex;
  currentPage = project.pages[0] || "";
  viewerKicker.textContent = project.badge;
  viewerTitle.textContent = project.title;
  updateProjectControls(projectIndex);
  createPages(project.pages, project.title);
}

function openProject(projectId) {
  prepareOverlay();
  const project = projectById(projectId);
  if (project?.homeOnly) {
    const moreIndex = navigableProjects.findIndex(
      (item) => item.id === "more-works",
    );
    activeNavigation = [
      ...navigableProjects.slice(0, moreIndex),
      project,
      ...navigableProjects.slice(moreIndex),
    ];
  } else {
    activeNavigation = navigableProjects;
  }
  showProject(projectId);
  closeButton?.focus({ preventScroll: true });
}

function openFullPortfolio() {
  prepareOverlay();
  activeMode = "full";
  activeProjectId = null;
  activeProjectIndex = -1;
  activeNavigation = navigableProjects;
  currentPage = fullPortfolioPages[0];
  viewerKicker.textContent = "2023–2026";
  viewerTitle.textContent = "完整作品集";
  updateProjectControls(-1);
  createPages(fullPortfolioPages, "完整作品集");
  closeButton?.focus({ preventScroll: true });
}

function closeOverlay() {
  if (!overlay) return;

  overlay.classList.remove("is-open");
  overlay.setAttribute("aria-hidden", "true");
  overlay.setAttribute("inert", "");
  document.body.classList.remove("portfolio-open");

  if (lastFocusedElement instanceof HTMLElement) {
    lastFocusedElement.focus({ preventScroll: true });
  }
}

function updatePageFromScroll() {
  if (activeMode !== "full" || !pageElements.length) return;

  const anchor = reader.getBoundingClientRect().top + reader.clientHeight * 0.2;
  let visiblePage = fullPortfolioPages[0];

  for (const pageElement of pageElements) {
    if (pageElement.getBoundingClientRect().top <= anchor) {
      visiblePage = pageElement.dataset.page;
    } else {
      break;
    }
  }

  currentPage = visiblePage;
  activeProjectIndex = projectIndexForPage(visiblePage);
  updateProjectControls(activeProjectIndex);
}

function goToRelativeProject(offset) {
  if (activeMode === "full") {
    const targetIndex =
      activeProjectIndex < 0
        ? offset > 0
          ? 0
          : -1
        : activeProjectIndex + offset;
    if (targetIndex >= 0 && targetIndex < activeNavigation.length) {
      showProject(activeNavigation[targetIndex].id);
    }
    return;
  }

  const targetIndex = activeProjectIndex + offset;
  const target = activeNavigation[targetIndex];
  if (!target) return;

  if (activeMode === "home-only" && !target.homeOnly) {
    activeNavigation = navigableProjects;
  }
  showProject(target.id);
}

renderProjects();

openFullButtons.forEach((button) => {
  button.addEventListener("click", openFullPortfolio);
});

closeButton?.addEventListener("click", closeOverlay);
previousButton?.addEventListener("click", () => goToRelativeProject(-1));
nextButton?.addEventListener("click", () => goToRelativeProject(1));

reader?.addEventListener(
  "scroll",
  () => {
    if (activeMode !== "full" || scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = null;
      updatePageFromScroll();
    });
  },
  { passive: true },
);

pagesContainer?.addEventListener("contextmenu", (event) => {
  if (event.target.closest(".portfolio-page")) {
    event.preventDefault();
  }
});

document.addEventListener("keydown", (event) => {
  if (!overlay?.classList.contains("is-open")) return;

  if (event.key === "Escape") closeOverlay();
  if (event.key === "ArrowLeft") previousButton?.click();
  if (event.key === "ArrowRight") nextButton?.click();
});
