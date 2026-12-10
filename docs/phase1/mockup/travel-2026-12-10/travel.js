"use strict";

// 시안용 예시 데이터. 여행 일정, 난이도와 확인일은 발행할 내용이 아니다.
const levels = { beginner: "입문", intermediate: "중급", advanced: "상급" };
const trips = [
  {
    id: "balicasag",
    region: "필리핀 보홀",
    place: "발리카삭",
    title: "발리카삭에서 보내는 하루",
    summary: "팡라오에서 보트를 타고 떠나는 날. 출발 전 확인할 것과 돌아온 뒤의 시간을 함께 정리했습니다.",
    level: "intermediate",
    season: "보트 운항 일정에 맞춰",
    checked: "2026-11-30",
    photo: {
      src: "https://6jf5r6rjpyxf06lj.public.blob.vercel-storage.com/media/2026/11/38c047c9e0c9c28b00d47b40bca6940f.webp",
      alt: "발리카삭 산호 절벽 옆을 헤엄치는 거북이와 다이버",
      source: "https://www.diverkyu.com/story/bohol-freediving-tour-day-4",
    },
    sections: [
      ["팡라오에서 출발하기", "섬으로 가는 날에는 숙소에서 선착장까지의 이동과 보트 출발 시간을 한 묶음으로 잡아두면 편합니다. 예약할 때 집결 장소와 돌아오는 시간을 같이 메모해 두세요."],
      ["바다 일정이 달라질 때", "보트 일정이나 현지 이용 조건은 달라질 수 있습니다. 예약처에서 최신 안내를 확인하고, 계획이 바뀌면 팡라오에서 보낼 시간을 남겨 두세요."],
      ["돌아와서 할 일", "돌아오자마자 다음 일정을 잡기보다 숙소에 들러 쉬고 저녁을 먹는 정도면 하루를 여유 있게 마무리할 수 있습니다."],
    ],
  },
  {
    id: "coron-lakes", region: "필리핀 팔라완", place: "코론 바라쿠다 호", level: "intermediate",
    title: "코론의 호수와 섬을 한 일정에", summary: "바라쿠다 호와 섬 방문을 묶을 때 선착장 이동과 보트 일정을 먼저 살펴봅니다.",
    checked: "2026-11-28", sections: [["이동 시간을 같이 보기", "호수와 섬을 같은 날에 넣을 때는 방문지 수보다 오가는 시간을 먼저 적어보세요. 출발지와 하선지를 확인하고 다음 일정 사이에 여유를 둡니다."]],
  },
  {
    id: "jeju-seogwipo", region: "제주", place: "서귀포", level: "beginner",
    title: "서귀포에서 바다와 쉬는 시간을", summary: "서귀포를 거점으로 바다와 동네를 함께 둘러보는 짧은 여행 계획입니다.",
    checked: "2026-10-21", sections: [["머물 곳부터 고르기", "이동 거리를 줄이고 싶다면 바다 일정이 출발하는 곳과 숙소를 지도에서 같이 표시해 보세요. 바다 일정이 없는 날에도 걸어서 둘러볼 곳을 하나 골라 두면 좋습니다."]],
  },
  {
    id: "panglao-arrival", region: "필리핀 보홀", place: "팡라오", level: "beginner",
    title: "팡라오에 도착한 첫날", summary: "공항에서 숙소로 이동하고, 다음 날 바다 일정을 확인하는 느긋한 첫날입니다.",
    checked: "2026-11-26", sections: [["도착 후 동선을 가볍게", "도착 시간이 늦으면 공항에서 숙소까지의 이동만 미리 정해 두고, 식사는 숙소 근처에서 해결하는 흐름으로 잡아볼 수 있습니다."]],
  },
  {
    id: "dimipac", region: "필리핀 팔라완", place: "디미팍 섬 일대", level: "advanced",
    title: "디미팍 섬에 가기 전 확인할 것", summary: "현지 출항 조건과 이동편을 미리 확인하는 코론 바깥쪽 일정입니다.",
    checked: "2025-09-02", sections: [["가능한 일정부터 확인하기", "섬 방문을 계획할 때는 실제 가는 날의 운항 여부와 승선 장소를 현지 예약처에 먼저 확인해 주세요. 확인되지 않은 이동편은 일정에서 비워 두는 편이 좋습니다."]],
  },
  {
    id: "jeju-weekend", region: "제주", place: "제주시 동부", level: "beginner",
    title: "주말에 떠나는 제주 동쪽", summary: "바다 일정과 카페, 산책을 한 동네에 모아 이동을 줄여봅니다.",
    checked: "2026-09-13", sections: [["반나절만 비워 두기", "바다 일정이 바뀔 수 있으니 같은 동네에서 보낼 수 있는 대안을 하나 잡아두세요. 돌아가는 날에는 공항 이동 시간을 따로 남겨 둡니다."]],
  },
  {
    id: "napaling", region: "필리핀 보홀", place: "나팔링", level: "intermediate",
    title: "나팔링 일정 전후로 쉬어가기", summary: "바다 일정만 빽빽하게 채우지 않도록 팡라오에서의 이동과 식사 시간을 함께 봅니다.",
    checked: "2026-11-24", sections: [["앞뒤 일정 살펴보기", "머무는 날 중 한 번은 출발 전에 필요한 시간을 넉넉히 잡고, 돌아온 뒤에는 가까운 곳에서 천천히 식사할 수 있게 계획해 보세요."]],
  },
  {
    id: "coron-town", region: "필리핀 팔라완", place: "코론 타운", level: "beginner",
    title: "코론 타운에 머무는 날", summary: "숙소 위치와 선착장 이동, 여유 시간이 생겼을 때 둘러볼 동네를 정리합니다.",
    checked: "", sections: [["숙소와 집결 장소를 같이 지도에", "숙소를 고를 때 다음 날 집결 장소까지의 시간을 살펴보세요. 여정 첫날에는 도착 후 끼니와 다음 날 준비할 것을 먼저 챙겨도 충분합니다."]],
  },
  {
    id: "jeju-south", region: "제주", place: "서귀포 해안 일대", level: "intermediate",
    title: "제주 남쪽, 날씨에 맞춰 일정 잡기", summary: "바다에 가는 날과 육지에 머무는 날을 바꿀 수 있도록 동선을 나눠봅니다.",
    checked: "2026-08-30", sections: [["바뀔 수 있는 일정을 나눠두기", "바다 일정과 동네 일정을 따로 적어 놓으면 그날 상황에 맞춰 순서를 바꾸기 쉽습니다. 방문 전에는 현지 안내를 확인하세요."]],
  },
  {
    id: "bohol-extra", region: "필리핀 보홀", place: "팡라오와 탁빌라란", level: "beginner",
    title: "보홀에서 반나절이 남았을 때", summary: "공항으로 돌아가기 전 가까운 곳에서 느긋하게 마지막 시간을 보내는 계획입니다.",
    checked: "2026-10-12", sections: [["돌아가는 시간부터 정하기", "마지막 날에는 공항 출발 시간을 먼저 정해 두고, 그 안에서 가능한 식사나 산책만 가볍게 넣어보세요."]],
  },
];

const regionOptions = [...new Set(trips.map(trip => trip.region))];
const levelOptions = Object.keys(levels).filter(level => trips.some(trip => trip.level === level));
const pageSize = 9;
const staleBefore = "2025-12-10"; // 이 시안의 검토 기준일에서 12개월 전
const initial = new URLSearchParams(location.search);
const filters = {
  region: regionOptions.includes(initial.get("region")) ? initial.get("region") : "",
  level: levelOptions.includes(initial.get("level")) ? initial.get("level") : "",
};
const requestedPage = Number(initial.get("page"));
let page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

function node(tag, className = "", content = "") {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (content) el.textContent = content;
  return el;
}

function link(href, label, className = "") {
  const el = node("a", className, label);
  el.href = href;
  return el;
}

function urlFor({ trip = "", listPage = page } = {}) {
  const params = new URLSearchParams();
  if (trip) params.set("trip", trip);
  if (filters.region) params.set("region", filters.region);
  if (filters.level) params.set("level", filters.level);
  if (listPage > 1) params.set("page", String(listPage));
  return "index.html" + (params.size ? "?" + params : "");
}

function rows(fields, className = "") {
  const el = node("dl", className);
  for (const [label, value] of fields) {
    if (!value) continue;
    const row = node("div");
    row.append(node("dt", "", label), node("dd", "", value));
    el.append(row);
  }
  return el;
}

function dateLabel(date) {
  return date.replaceAll("-", ".");
}

function tripCard(trip, featured = false) {
  const card = node("article", featured ? "spotlight" : "card");
  const href = urlFor({ trip: trip.id });
  const fields = [["장소", trip.place], ["추천 시기", trip.season], ["정보 확인일", trip.checked && dateLabel(trip.checked)]];
  const warning = trip.checked && trip.checked < staleBefore
    ? node("p", "warning", "정보 확인일이 오래되었습니다")
    : null;
  if (featured) {
    const copy = node("div");
    copy.append(node("p", "eyebrow", trip.region + " · " + levels[trip.level]), node("h3", "", trip.title), node("p", "summary", trip.summary));
    const info = node("div", "spotlight-info");
    const action = link(href, "여행 정보 보기 ↗", "spotlight-link card-link");
    action.setAttribute("aria-label", trip.title + " 여행 정보 보기");
    info.append(rows(fields, "data-strip"));
    if (warning) info.append(warning);
    info.append(action);
    card.append(copy, info);
  } else {
    const top = node("div", "card-top");
    top.append(node("span", "eyebrow", trip.region), node("span", "tag", levels[trip.level]));
    const heading = node("h3");
    heading.append(link(href, trip.title, "card-link"));
    card.append(top, heading, node("p", "summary", trip.summary), rows(fields, "data-strip"));
    if (warning) card.append(warning);
  }
  return card;
}

function syncFilters() {
  document.querySelectorAll(".chip").forEach(chip => {
    chip.setAttribute("aria-pressed", String(filters[chip.dataset.filter] === chip.dataset.value));
  });
}

function renderResults() {
  const matching = trips.filter(trip =>
    (!filters.region || trip.region === filters.region) && (!filters.level || trip.level === filters.level)
  );
  const count = Math.max(1, Math.ceil(matching.length / pageSize));
  page = Math.min(page, count);
  const items = matching.slice((page - 1) * pageSize, page * pageSize);
  const results = document.getElementById("results");
  results.replaceChildren();
  document.getElementById("count").textContent = matching.length + "건";
  document.getElementById("reset").hidden = !filters.region && !filters.level;
  if (!items.length) {
    results.append(node("p", "empty", "조건에 맞는 여행 추천이 없습니다. 필터를 초기화하거나 다른 지역과 난이도를 골라보세요."));
  } else {
    if (page === 1 && !filters.region && !filters.level) results.append(tripCard(items.shift(), true));
    if (items.length) {
      const grid = node("ul", "card-list");
      items.forEach(trip => {
        const item = node("li");
        item.append(tripCard(trip));
        grid.append(item);
      });
      results.append(grid);
    }
  }
  const pages = document.getElementById("pages");
  pages.hidden = count === 1;
  pages.replaceChildren();
  for (let number = 1; count > 1 && number <= count; number++) {
    const target = link(urlFor({ listPage: number }) + "#results", String(number));
    target.setAttribute("aria-label", number + "페이지");
    if (number === page) target.setAttribute("aria-current", "page");
    pages.append(target);
  }
}

function filterGroup(key, title, options) {
  const group = node("div", "filter-group");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", title);
  const choices = node("div", "choices");
  for (const [value, label] of [["", "전체"], ...options]) {
    const chip = node("button", "chip", label);
    chip.type = "button";
    chip.dataset.filter = key;
    chip.dataset.value = value;
    chip.addEventListener("click", () => {
      filters[key] = value;
      refreshFilters();
    });
    choices.append(chip);
  }
  group.append(node("p", "filter-label", title), choices);
  return group;
}

function refreshFilters() {
  page = 1;
  history.replaceState(null, "", urlFor());
  syncFilters();
  renderResults();
}

function renderList() {
  document.getElementById("main").append(document.getElementById("list-template").content.cloneNode(true));
  const group = document.getElementById("filters");
  if (regionOptions.length > 1) group.append(filterGroup("region", "지역", regionOptions.map(region => [region, region])));
  if (levelOptions.length) group.append(filterGroup("level", "난이도", levelOptions.map(level => [level, levels[level]])));
  document.getElementById("reset").addEventListener("click", () => {
    filters.region = "";
    filters.level = "";
    refreshFilters();
    group.querySelector("button")?.focus();
  });
  syncFilters();
  renderResults();
}

function renderDetail(trip) {
  document.getElementById("main").append(document.getElementById("detail-template").content.cloneNode(true));
  document.title = trip.title + " · Travel · KYU";
  document.querySelector("[data-back]").href = urlFor();
  document.getElementById("current-crumb").textContent = trip.title;
  document.getElementById("detail-place").textContent = trip.region + " · " + trip.place;
  document.getElementById("detail-title").textContent = trip.title;
  document.getElementById("detail-lead").textContent = trip.summary;
  document.getElementById("facts").replaceWith(rows([
    ["지역", trip.region], ["장소", trip.place], ["추천 시기", trip.season], ["난이도", levels[trip.level]],
    ["예산(참고)", trip.budget], ["정보 확인일", trip.checked && dateLabel(trip.checked)],
  ]));
  const warning = document.getElementById("warning");
  if (!trip.checked || trip.checked < staleBefore) {
    warning.textContent = trip.checked
      ? "정보가 오래되었을 수 있습니다. 가기 전에 최신 정보를 확인해 주세요."
      : "정보 확인일이 적혀 있지 않습니다.";
    warning.hidden = false;
  }
  const copy = document.getElementById("article-copy");
  if (trip.photo) {
    const media = node("figure", "media");
    const image = node("img");
    image.src = trip.photo.src;
    image.alt = trip.photo.alt;
    image.width = 720;
    image.height = 540;
    image.referrerPolicy = "no-referrer";
    const caption = node("figcaption", "", "발리카삭의 바닷속 · ");
    caption.append(link(trip.photo.source, "KYU 보홀 여행 기록", "source"));
    media.append(image, caption);
    copy.append(media);
  }
  for (const [title, body] of trip.sections) copy.append(node("h2", "", title), node("p", "", body));
  const index = trips.indexOf(trip);
  const next = trips[index - 1];
  const previous = trips[index + 1];
  const neighbors = document.getElementById("neighbors");
  neighbors.append(link(urlFor() + "#results", "← 여행 추천 목록", "back"));
  if (previous) neighbors.append(link(urlFor({ trip: previous.id }), "이전 글 · " + previous.title));
  if (next) neighbors.append(link(urlFor({ trip: next.id }), "다음 글 · " + next.title + " →"));
}

const trip = trips.find(item => item.id === initial.get("trip"));
if (trip) renderDetail(trip);
else renderList();

const menu = document.querySelector(".menu-toggle");
const navigation = document.getElementById("main-nav");
const submenu = document.querySelector(".submenu-toggle");
const submenuPanel = document.getElementById("freediving-menu");

menu.addEventListener("click", () => {
  const opened = navigation.classList.toggle("open");
  menu.setAttribute("aria-expanded", String(opened));
});
submenu.addEventListener("click", () => {
  submenuPanel.hidden = !submenuPanel.hidden;
  submenu.setAttribute("aria-expanded", String(!submenuPanel.hidden));
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (!submenuPanel.hidden) {
    submenuPanel.hidden = true;
    submenu.setAttribute("aria-expanded", "false");
    submenu.focus();
  } else if (navigation.classList.contains("open")) {
    navigation.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
    menu.focus();
  }
});
