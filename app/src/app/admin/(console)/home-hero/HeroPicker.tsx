"use client";

import { useRef, useState } from "react";
import { ArrowUp, ArrowDown, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import type { PickerMedia, HeroLibraryPage } from "@/data/admin/media";
import { HERO_MAX_CANDIDATES, type HeroSelection } from "@/home/heroImage";
import { searchHeroMediaAction, type HeroSearchResult } from "../../heroActions";
import styles from "../../admin.module.css";
import picker from "./HeroPicker.module.css";

export function HeroPicker({ images, initial, noImageLabel = "기본 일러스트 사용", searchAction = searchHeroMediaAction }: { images: PickerMedia[]; initial: HeroSelection; noImageLabel?: string; searchAction?: (query: string, page: number) => Promise<HeroSearchResult> }) {
  const [selection, setSelection] = useState(initial);
  const [known, setKnown] = useState(() => new Map(images.map((m) => [m.id, m])));
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [library, setLibrary] = useState<HeroLibraryPage | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);
  async function search(text: string, page = 1) {
    const id = ++requestId.current;
    setPending(true); setError("");
    try {
      const result = await searchAction(text, page);
      if (requestId.current !== id) return;
      if (result.ok) { setLibrary(result.result); setAppliedQuery(text); }
      else setError(result.error);
    } catch { if (requestId.current === id) setError("목록을 불러오지 못했습니다. 다시 시도해 주세요."); }
    finally { if (requestId.current === id) setPending(false); }
  }
  function add(media: PickerMedia) {
    if (selection.candidates.length >= HERO_MAX_CANDIDATES || selection.candidates.includes(media.id)) return;
    setKnown((current) => new Map(current).set(media.id, media));
    setSelection((current) => ({ ...current, mediaId: current.mediaId ?? media.id, candidates: [...current.candidates, media.id] }));
  }
  function remove(id: string) {
    setSelection((current) => {
      const candidates = current.candidates.filter((item) => item !== id);
      return { candidates, mediaId: current.mediaId === id ? (candidates[0] ?? null) : current.mediaId, rotate: current.rotate && candidates.length > 1 };
    });
  }
  function move(index: number, delta: number) {
    setSelection((current) => { const candidates = [...current.candidates]; const other = index + delta; if (other < 0 || other >= candidates.length) return current; [candidates[index], candidates[other]] = [candidates[other]!, candidates[index]!]; return { ...current, candidates }; });
  }
  return (
    <fieldset className={styles.fieldset} style={{ display: "grid", gap: 16, minWidth: 0 }}>
      <legend className={styles.fieldLabel}>홈에 사용할 후보 · {selection.candidates.length}/{HERO_MAX_CANDIDATES}장</legend>
      <input type="hidden" name="media" value={selection.mediaId ?? ""} />
      <input type="hidden" name="curated" value="1" />
      {selection.candidates.map((id) => <input key={id} type="hidden" name="candidate" value={id} />)}
      <p className={styles.note}>후보만 이곳에 모읍니다. 대표 한 장을 선택하거나 자동 전환을 켜세요. 후보 제거는 원본 이미지를 삭제하지 않습니다.</p>
      <button type="button" className={styles.smallButton} aria-pressed={selection.mediaId === null} onClick={() => setSelection((current) => ({ ...current, mediaId: null, rotate: false }))}>{noImageLabel}</button>
      {selection.candidates.length === 0 ? <p className={styles.note}>아직 후보가 없습니다. 아래에서 이미지를 추가해 주세요.</p> : null}
      <ol className={picker.grid} aria-label="히어로 후보">
        {selection.candidates.map((id, index) => {
          const media = known.get(id); const selected = id === selection.mediaId;
          return <li key={id} className={picker.card}>
            <button type="button" className={picker.choose} aria-pressed={selected} aria-label={`${index + 1}번 후보 대표로 선택`} onClick={() => setSelection((current) => ({ ...current, mediaId: id }))}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {media ? <img src={media.url} alt="" width={128} height={160} className={picker.thumb} loading="lazy" /> : <span className={picker.missing}>삭제된 이미지</span>}
              <span>{selected ? "대표 이미지" : "대표로 선택"}</span>
            </button>
            <p className={picker.caption}>{media?.alt || "대체 텍스트 없음 · 미디어에서 입력"}</p>
            <div className={picker.controls}>
              <button type="button" className={styles.smallButton} aria-label={`${index + 1}번 후보 위로`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={16} aria-hidden="true" /></button>
              <button type="button" className={styles.smallButton} aria-label={`${index + 1}번 후보 아래로`} disabled={index === selection.candidates.length - 1} onClick={() => move(index, 1)}><ArrowDown size={16} aria-hidden="true" /></button>
              <button type="button" className={styles.smallButton} aria-label={`${index + 1}번 후보 제거`} onClick={() => remove(id)}><Minus size={16} aria-hidden="true" /></button>
            </div>
          </li>;
        })}
      </ol>
      <div><label className={picker.option}><input id="hero-rotate" type="checkbox" name="rotate" checked={selection.rotate} disabled={!selection.mediaId || selection.candidates.length < 2} aria-describedby="hero-rotate-hint" onChange={(event) => setSelection((current) => ({ ...current, rotate: event.target.checked }))} />후보 이미지를 6초마다 자동 전환</label><p id="hero-rotate-hint" className={styles.note}>대표 이미지부터 순서대로 표시합니다. 방문자는 일시정지하거나 직접 넘길 수 있습니다. 동작 줄이기 설정에서는 자동 재생하지 않습니다.</p></div>
      <Button type="button" variant="outline" surface="light" size="S" aria-expanded={open} aria-controls="hero-library" onClick={() => { setOpen(!open); if (!open && !library) void search(""); }}><Plus size={16} aria-hidden="true" /> 미디어에서 후보 추가</Button>
      {open ? <div id="hero-library" className={picker.library}>
        <h3 className={styles.h2}>이미지 찾기</h3>
        <p className={styles.note}><a href="/admin/media" target="_blank" rel="noopener noreferrer">새 이미지 업로드·대체 텍스트 수정 (새 탭)</a></p>
        <TextField id="hero-query" label="이미지 설명 검색" value={query} maxLength={80} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void search(query); } }} surface="light" />
        <Button type="button" variant="dark" surface="light" size="S" busy={pending} onClick={() => void search(query)}>검색</Button>
        {error ? <p role="alert" className={styles.alert}>{error}</p> : null}
        {pending ? <p role="status">이미지를 불러오는 중입니다.</p> : null}
        {!pending && !error && library ? <>
          <p role="status" className={styles.note}>{library.total}개 · {library.page} / {Math.max(1, Math.ceil(library.total / library.pageSize))}페이지</p>
          {library.items.length === 0 ? <p>검색 결과가 없습니다. 다른 설명으로 검색하거나 새 이미지를 올려 주세요.</p> : null}
          <ul className={picker.grid} aria-label="미디어 검색 결과">{library.items.map((media) => { const added = selection.candidates.includes(media.id); return <li key={media.id}>
            <button type="button" className={picker.choose} disabled={added || selection.candidates.length >= HERO_MAX_CANDIDATES} aria-label={`${media.alt || "대체 텍스트 없는 이미지"} 후보 추가`} onClick={() => add(media)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={media.url} alt="" width={128} height={160} className={picker.thumb} loading="lazy" />
              <span className={picker.caption}>{media.alt || "대체 텍스트 없음"}</span><span>{added ? "추가됨" : "후보 추가"}</span>
            </button>
          </li>; })}</ul>
          <div className={picker.controls} aria-label="미디어 페이지">
            <Button type="button" variant="outline" surface="light" size="S" disabled={library.page <= 1} onClick={() => void search(appliedQuery, library.page - 1)}>이전</Button>
            <Button type="button" variant="outline" surface="light" size="S" disabled={library.page * library.pageSize >= library.total} onClick={() => void search(appliedQuery, library.page + 1)}>다음</Button>
          </div>
        </> : null}
      </div> : null}
    </fieldset>
  );
}
