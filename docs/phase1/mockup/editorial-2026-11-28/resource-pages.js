/* Layout examples only. No real equipment recommendation or testimonial is fabricated. */
(() => {
  const items = [
    { id: 'mask', name: '프리다이빙 마스크', category: '마스크', note: '제품명과 직접 사용한 경험을 소개하는 카드입니다.' },
    { id: 'fins', name: '프리다이빙 롱핀', category: '핀', note: '선택한 제품의 특징과 추천 이유를 함께 보여줍니다.' },
    { id: 'bag', name: '다이빙 장비 가방', category: '액세서리', note: '사용 사진과 준비할 때 참고할 내용을 담습니다.' },
  ];
  function illustration(id) {
    const drawings = {
      mask: '<path d="M124 166Q90 150 90 198Q90 240 126 224M356 166Q390 150 390 198Q390 240 354 224"/><path d="M134 152H346Q367 152 361 179L346 225Q340 246 316 246H278L240 218L202 246H162Q140 246 135 225L120 179Q113 152 134 152Z"/><path d="M147 174H217V214L192 226H158ZM263 174H334L322 226H289L263 214Z"/>',
      fins: '<path d="M146 92H200L221 254Q199 278 166 270L130 254Z"/><path d="M269 92H322L345 254Q316 278 286 270L252 254Z"/><path d="M155 115H190L198 157H149ZM278 115H313L321 157H272ZM171 175L178 249M296 175L304 249"/>',
      bag: '<rect x="137" y="132" width="206" height="145" rx="20"/><path d="M187 132V115Q187 91 211 91H269Q293 91 293 115V132M166 162H313M174 192H307V246H174ZM155 132V276M325 132V276"/>',
    };
    return `<svg viewBox="0 0 480 340" aria-hidden="true" focusable="false"><circle cx="240" cy="180" r="124" fill="var(--lime)" opacity=".38"/><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${drawings[id]}</g></svg>`;
  }
  function navigation(active) {
    return `<nav class="resource-nav" aria-label="Freediving 하위 메뉴">${[
      ['freediving', '소개'], ['tours', '투어'], ['equipment', '장비'], ['reviews', '수강 후기'],
    ].map(([id, label]) => `<a href="#${id}"${id === active ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;
  }
  function heading(label, title, description, active) {
    const parent = active ? '<a href="#freediving">Freediving</a><span>/</span>' : '';
    return `<section class="wrap resource-heading"><nav class="breadcrumb" aria-label="현재 위치"><a href="#home">Home</a><span>/</span>${parent}<span>${label}</span></nav>${active ? navigation(active) : ''}<div class="resource-title"><div><p class="eyebrow">${label}</p><h1>${title}</h1></div><p>${description}</p></div></section>`;
  }
  function states(route, empty) {
    return `<aside class="wrap preview-controls" aria-label="시안 상태 선택"><span>시안 확인 · 실제 콘텐츠가 아닌 배치 예시입니다.</span><div><a href="#${route}"${!empty ? ' aria-current="page"' : ''}>콘텐츠가 있을 때</a><a href="#${route}?state=empty"${empty ? ' aria-current="page"' : ''}>비어 있을 때</a></div></aside>`;
  }
  const empty = (title, body) => `<section class="wrap resource-empty"><p class="eyebrow">Coming soon</p><h2>${title}</h2><p>${body}</p><a class="button button-ink" href="#contact?type=freediving">프리다이빙 문의하기</a></section>`;
  function renderEquipment(id, params) {
    if (id) {
      const item = items.find(x => x.id === id);
      if (!item) return `${heading('Equipment', '장비를 찾지 못했어요.', '다른 장비를 둘러보세요.', 'equipment')}<div class="wrap resource-empty"><a class="text-link" href="#equipment">장비 목록으로</a></div>`;
      return `${heading('Equipment', item.name, '제품 사진과 사용 경험을 함께 읽는 장비 상세 화면.', 'equipment')}
        <p class="wrap preview-label">시안용 장비 · 실제 제품·추천·구매 정보가 아닙니다.</p>
        <section class="wrap resource-detail"><figure class="equipment-art">${illustration(id)}<figcaption>실제 발행 시 규강이 선택한 제품 사진으로 표시됩니다.</figcaption></figure>
          <div class="equipment-detail-copy"><span class="tag">${item.category}</span><h2>어떤 장비인지,<br>왜 선택했는지.</h2><p>제품의 기본 정보와 직접 사용한 경험을 담는 영역입니다. 실제 브랜드·모델·추천 이유는 등록한 내용으로 표시합니다.</p><dl><div><dt>제품 정보</dt><dd>등록한 브랜드와 모델명</dd></div><div><dt>사용 경험</dt><dd>규강이 직접 작성한 소개</dd></div><div><dt>가격·구매처</dt><dd>등록한 정보가 있을 때만 표시</dd></div></dl><a class="button button-ink" href="#contact?type=freediving">장비 문의하기</a></div>
        </section><section class="wrap equipment-story"><h2>선택에 참고할 이야기</h2><p>실제 사용 환경과 경험, 함께 참고할 사진을 담습니다. 제휴·광고에 해당하는 구매 링크가 있으면 같은 영역에 안내합니다.</p><a class="text-link" href="#equipment">장비 목록으로 돌아가기</a></section>`;
    }
    const isEmpty = params.get('state') === 'empty';
    return `${heading('Equipment', '바다에 가져가는 것들.', '직접 고른 장비와 그 장비를 사용하는 이야기를 모읍니다.', 'equipment')}${states('equipment', isEmpty)}${isEmpty
      ? empty('장비 이야기를 준비하고 있어요.', '사용하는 장비와 선택한 이유를 차근차근 소개하겠습니다.')
      : `<section class="wrap resource-list" aria-label="장비 목록"><div class="resource-filter" role="group" aria-label="장비 카테고리">${['전체', '마스크', '핀', '액세서리'].map((x, i) => `<button data-equipment-filter="${x}" aria-pressed="${i === 0}">${x}</button>`).join('')}</div><p class="resource-result" role="status" data-equipment-count>배치 예시 3개</p><div class="equipment-grid">${items.map(item => `<article class="equipment-card" data-equipment-category="${item.category}"><a class="equipment-art" href="#equipment/${item.id}" aria-label="${item.name} 상세 시안">${illustration(item.id)}</a><div><span class="eyebrow">${item.category} · 시안용 샘플</span><h2><a href="#equipment/${item.id}">${item.name}</a></h2><p>${item.note}</p><a class="text-link" href="#equipment/${item.id}">자세히 보기</a></div></article>`).join('')}</div></section>`}`;
  }
  function renderReviews(params) {
    const isEmpty = params.get('state') === 'empty';
    return `${heading('Reviews', '함께 물에 들어간 사람들.', '각자의 속도로 만난 바다. 수강생이 남긴 이야기를 전합니다.', 'reviews')}${states('reviews', isEmpty)}${isEmpty
      ? empty('첫 이야기를 기다리고 있어요.', '공개에 동의한 수강생의 후기가 등록되면 이곳에서 만나볼 수 있습니다.')
      : `<section class="wrap resource-list" aria-label="수강 후기 배치 예시"><div class="review-feature"><p class="eyebrow">대표 후기 · 배치 예시</p><blockquote>이곳에는 수강생이 남긴 후기 원문이 들어갑니다.</blockquote><p>실제 경험이나 평가를 대신 작성한 문장이 아닙니다. 긴 후기와 짧은 후기가 어떻게 보이는지 확인하기 위한 시안입니다.</p><span class="review-byline">작성자 표기 · 작성일 · 연결된 수업 또는 투어</span></div><div class="review-grid">${['짧은 후기', '긴 후기'].map((label, i) => `<figure><span class="eyebrow">${label} · 배치 예시</span><blockquote>${i ? '원문이 길어져도 읽기 편한 줄 길이와 행간을 유지합니다. 수강생이 남긴 이야기는 임의로 요약하거나 과장하지 않고, 공개에 동의한 원문 그대로 보여줍니다.' : '공개 동의를 받은 후기 원문이 표시되는 자리입니다.'}</blockquote><figcaption>샘플 작성자 ${i ? 'B' : 'A'} · 시안 데이터</figcaption></figure>`).join('')}</div><div class="resource-invitation"><h2>나의 첫 바다가 궁금하다면.</h2><p>경험과 궁금한 점을 편하게 들려주세요.</p><a class="button button-ink" href="#contact?type=freediving">강습 문의하기</a></div></section>`}`;
  }
  function renderTravel() {
    return `${heading('Travel', '바다를 만나러 가는 길.', '여행에 필요한 정보와 직접 다녀온 장소의 기록.')}${empty('여행 추천을 준비하고 있어요.', '확인한 정보를 담은 글이 공개되면 이곳에 모입니다. 지금은 Story에서 바다 여행의 기록을 읽어보세요.')}<div class="wrap resource-bottom-link"><a class="text-link" href="#story">Story 여행 기록 보기</a></div>`;
  }
  function init(root) {
    root.querySelectorAll('[data-equipment-filter]').forEach(button => button.addEventListener('click', () => {
      const category = button.dataset.equipmentFilter;
      root.querySelectorAll('[data-equipment-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      let count = 0;
      root.querySelectorAll('[data-equipment-category]').forEach(card => {card.hidden = category !== '전체' && card.dataset.equipmentCategory !== category;if (!card.hidden) count++;});
      root.querySelector('[data-equipment-count]').textContent = `배치 예시 ${count}개`;
    }));
  }
  window.KyuResourcePages = { navigation, renderEquipment, renderReviews, renderTravel, init };
})();
