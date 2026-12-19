"use strict";

const topics = {
  bohol: {
    title: "보홀 교통편에 이동수단 비교 추가",
    field: "프리다이빙",
    description: "보홀 여행팁 교통편의 그랩·툭툭 안내를 재검토합니다.",
    target: "기존 Story · 보홀 여행팁 ― 교통편",
    reader: "팡라오에 처음 가는 여행자",
    route: "구현 시 연결된 교통편 글 편집기로 이동합니다. 발행된 본문은 편집기에서 직접 검토하고 발행합니다.",
    brief: ["상황별로 그랩과 툭툭을 비교합니다.", "요금·이용 조건은 출처와 확인 날짜를 표시합니다.", "1일차 여행기에서 교통편 글로 연결할 문장을 검토합니다."],
  },
  ai: {
    title: "한 장면으로 보여주는 AI 인물 일관성 제작기",
    field: "AI 영상",
    description: "숏드라마의 한 장면을 골라 인물이 달라지는 문제를 어떻게 확인하고 고쳤는지 보여주는 아이디어입니다.",
    target: "새 Story 후보 · 관련 작품은 Films에서 연결",
    reader: "AI 영상에서 같은 인물을 여러 컷에 유지하려는 제작자",
    route: "구현 시 기획에서 새 Story 초안을 한 건 만들거나, 만들어 둔 초안을 다시 엽니다.",
    brief: ["직접 만든 실패 컷과 수정 컷을 확보합니다.", "사용한 도구·버전과 설정을 실제 작업 기록에서 확인합니다.", "완성 장면이 있는 작품과 제작기를 서로 연결할 수 있는지 검토합니다."],
  },
};

const emptyStates = {
  sparse: {
    title: "검색 데이터가 더 필요합니다",
    description: "판단에 쓸 검색어·페이지 표본이 부족합니다. 시장 검색량은 미확인입니다. 공개 글과 직접 확인할 자료를 정리할 수 있습니다.",
    action: "확인할 후보 보기",
  },
  empty: {
    title: "지금 검토할 추천이 없습니다",
    description: "현재 조건에 맞는 콘텐츠 작업이 없습니다. 확인·보류 중인 주제를 보거나 직접 기획할 수 있습니다.",
    action: "확인·보류 보기",
  },
  error: {
    title: "최근 동기화에 실패했습니다",
    description: "마지막 성공 자료는 SEO 현황에서 확인할 수 있습니다. 추천은 자료를 다시 확인할 때까지 표시하지 않습니다.",
    action: "확인·보류 보기",
    link: ["연동 상태 확인 ↗", "https://www.diverkyu.com/admin/seo/connections"],
  },
};

const node = (id) => document.getElementById(id);
const setText = (parent, selector, text) => {
  parent.querySelector(selector).textContent = text;
};
const clone = (id) => node(id).content.cloneNode(true);
const plans = new Set();
const holds = new Map();
let currentView = "recommendations";
let topicToHold = null;
let holdTrigger = null;

function action(text, dataset, value, primary = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = primary ? "primary" : "button";
  button.dataset[dataset] = value;
  button.textContent = text;
  return button;
}

function addDetails(dl, rows) {
  for (const [label, value] of rows) {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    row.append(term, description);
    dl.append(row);
  }
}

function reviewIds(scenario) {
  return Object.keys(topics).filter((id) => {
    if (plans.has(id)) return false;
    return id === "ai" || holds.has(id) || scenario === "sparse";
  });
}

function renderRecommendations() {
  const root = node("recommend-body");
  const scenario = node("scenario").value;
  const field = node("field").value;
  const eligible = scenario === "normal" && !plans.has("bohol") && !holds.has("bohol");
  const visible = eligible && field !== "ai";
  node("recommend-count").textContent = eligible ? "1" : "0";
  node("recommend-summary").textContent = visible ? "현재 조건에서 1건" : "";
  if (visible) {
    root.replaceChildren(clone("bohol-card"));
    return;
  }

  const state = emptyStates[scenario] ?? {
    title: eligible && field === "ai" ? "선택한 분야의 추천이 없습니다" : "검토할 추천이 없습니다",
    description: eligible && field === "ai" ? "전체 분야로 바꾸면 다른 추천을 볼 수 있습니다." : "채택한 작업은 콘텐츠 기획에, 보류한 작업은 확인·보류에 있습니다.",
    action: "확인·보류 보기",
  };
  const view = clone("empty-state");
  const actions = view.querySelector(".actions");
  setText(view, ".empty-title", state.title);
  setText(view, ".empty-description", state.description);
  if (eligible && field === "ai") {
    actions.append(action("전체 분야 보기", "allFields", "true", true));
  } else if (scenario === "normal" && plans.has("bohol")) {
    actions.append(action("등록한 기획 보기", "view", "plans", true));
  } else if (state.link) {
    const link = document.createElement("a");
    link.className = "primary";
    [link.textContent, link.href] = state.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    actions.append(link, action(state.action, "view", "review"));
  } else {
    actions.append(action(state.action, "view", "review", true));
  }
  root.replaceChildren(view);
}

function renderReview() {
  const root = node("review-body");
  const ids = reviewIds(node("scenario").value);
  node("review-count").textContent = String(ids.length);
  if (!ids.length) {
    const empty = document.createElement("p");
    empty.className = "card";
    empty.textContent = "확인하거나 보류한 주제가 없습니다.";
    root.replaceChildren(empty);
    return;
  }

  const cards = ids.map((id) => {
    const topic = topics[id];
    const postponed = holds.get(id);
    const view = clone("review-card");
    setText(view, ".review-status", postponed ? "보류" : "확인 대기");
    setText(view, ".review-field", topic.field);
    setText(view, ".review-title", topic.title);
    setText(view, ".review-description", topic.description);
    const rows = postponed
      ? [["보류 이유", postponed.reason], ["다시 볼 날짜", postponed.date || "날짜 미지정"]]
      : id === "ai"
        ? [["확인할 근거", "비교 컷, 도구·버전, 실제로 고친 과정"], ["시장 검색량", "미확인"]]
        : [["확인할 근거", "교통편의 최신 정보와 Google 원본 보고서"], ["시장 검색량", "미확인"]];
    addDetails(view.querySelector(".review-details"), rows);
    if (id === "ai" && !postponed) {
      const source = document.createElement("a");
      source.className = "note";
      source.href = "https://www.diverkyu.com/films/brilliant-ordinary-days-ep9";
      source.textContent = "관련 작품 · 찬란한 보통의 날들 EP9 ↗";
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      view.querySelector(".review-description").append(document.createElement("br"), source);
    }
    const actions = view.querySelector(".review-actions");
    if (postponed) {
      actions.append(action("다시 검토", "reopen", id, true));
    } else {
      if (id === "ai") actions.append(action("수동 기획에 등록", "adopt", id, true));
      actions.append(action("보류", "hold", id));
    }
    return view;
  });
  root.replaceChildren(...cards);
}

function renderPlans() {
  const root = node("plans-body");
  node("plan-count").textContent = String(plans.size);
  node("plan-summary").textContent = plans.size ? "등록한 기획 " + plans.size + "건" : "등록한 기획이 없습니다.";
  if (!plans.size) {
    const empty = document.createElement("div");
    empty.className = "card";
    const hint = document.createElement("p");
    hint.textContent = "추천을 채택하거나 확인 목록의 아이디어를 수동 기획에 등록할 수 있습니다.";
    const actions = document.createElement("div");
    actions.className = "actions";
    actions.append(action("추천 보기", "view", "recommendations", true));
    empty.append(hint, actions);
    root.replaceChildren(empty);
    return;
  }

  const cards = Array.from(plans, (id) => {
    const topic = topics[id];
    const view = clone("plan-card");
    setText(view, ".plan-title", topic.title);
    setText(view, ".plan-field", topic.field);
    const rows = [["대상", topic.target], ["독자", topic.reader], ["등록 경로", id === "bohol" ? "공개 글 보완 추천 채택" : "수동 기획 · 시장 검색량 미확인"]];
    addDetails(view.querySelector(".plan-details"), rows);
    const list = view.querySelector(".brief-items");
    for (const task of topic.brief) {
      const item = document.createElement("li");
      item.textContent = task;
      list.append(item);
    }
    const editorNote = view.querySelector(".editor-note");
    const editorButton = view.querySelector(".editor-button");
    editorNote.id = id + "-editor-note";
    editorNote.textContent = topic.route;
    editorButton.setAttribute("aria-controls", editorNote.id);
    editorButton.setAttribute("aria-expanded", "false");
    editorButton.addEventListener("click", () => {
      editorNote.hidden = !editorNote.hidden;
      editorButton.setAttribute("aria-expanded", String(!editorNote.hidden));
    });
    return view;
  });
  root.replaceChildren(...cards);
}

function render() {
  renderRecommendations();
  renderReview();
  renderPlans();
  for (const tab of document.querySelectorAll(".tabs button")) {
    const selected = tab.dataset.view === currentView;
    if (selected) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
    node(tab.dataset.view).hidden = !selected;
  }
}

function show(view, message = "") {
  currentView = view;
  render();
  node("notice").textContent = message;
  node(view + "-title").focus();
}

node("scenario").addEventListener("change", () => {
  currentView = "recommendations";
  node("field").value = "all";
  node("notice").textContent = "";
  render();
});
node("field").addEventListener("change", renderRecommendations);
node("reset").addEventListener("click", () => {
  plans.clear();
  holds.clear();
  node("scenario").value = "normal";
  node("field").value = "all";
  show("recommendations", "시안을 초기화했습니다.");
});

node("main").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { view, adopt, hold, reopen, allFields } = button.dataset;
  if (view) show(view);
  if (allFields) {
    node("field").value = "all";
    renderRecommendations();
    node("field").focus();
  }
  if (adopt) {
    const exists = plans.has(adopt);
    plans.add(adopt);
    holds.delete(adopt);
    show("plans", exists ? "이미 등록된 기획을 열었습니다." : "콘텐츠 기획에 등록했습니다.");
  }
  if (hold) {
    topicToHold = hold;
    holdTrigger = button;
    node("hold-form").reset();
    node("hold-topic").textContent = topics[hold].title;
    node("hold-dialog").showModal();
    node("hold-reason").focus();
  }
  if (reopen) {
    holds.delete(reopen);
    const recommend = reopen === "bohol" && node("scenario").value === "normal";
    if (recommend) node("field").value = "all";
    show(recommend ? "recommendations" : "review", "다시 검토할 수 있습니다.");
  }
});

node("cancel-hold").addEventListener("click", () => node("hold-dialog").close());
node("hold-dialog").addEventListener("close", () => {
  if (holdTrigger?.isConnected) holdTrigger.focus();
  holdTrigger = null;
  topicToHold = null;
});
node("hold-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!topicToHold) return;
  holds.set(topicToHold, { reason: node("hold-reason").value, date: node("hold-date").value });
  holdTrigger = null;
  node("hold-dialog").close();
  show("review", "보류 사유를 저장했습니다.");
});

render();
