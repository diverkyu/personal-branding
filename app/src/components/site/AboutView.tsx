import { Fragment, type ReactNode } from "react";
import { ContactSection } from "@/components/site/ContactSection";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import type { ContactProps } from "@/settings/social";
import pages from "@/app/pages.module.css";
import { profile } from "@/config/profile";
import { AboutPortrait } from "./AboutPortrait";
import styles from "./AboutView.module.css";

/** 헤드라인의 줄바꿈(최대 2줄)을 화면의 줄바꿈으로 */
function Headline({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 ? <br /> : null}
          {line}
        </Fragment>
      ))}
    </>
  );
}

export interface AboutViewProps {
  headline: string;
  signature: string;
  photo: { url: string; alt: string; width: number; height: number } | null;
  /** 본문 (공개 화면·미리보기가 같은 모양으로 그린다) */
  children: ReactNode;
  /** 하단 Contact 영역의 이메일·안내문·SNS (사이트 설정). 홈·/contact 와 같은 값을 쓴다 */
  contact: ContactProps;
  editorial?: boolean;
}

/** ABOUT 화면 본체 (SCREEN-SPEC §5.2). 공개 /about 과 어드민 미리보기가 함께 쓴다 */
export function AboutView({ headline, signature, photo, children, contact, editorial = false }: AboutViewProps) {
  return (
    <>
      <Section tone="light" sub labelledBy="about-title">
        <div className={styles.grid} data-about-editorial={editorial || undefined}>
          <div className={styles.copy}>
            <SectionHeader as="h1" size="h1" titleId="about-title" title={<Headline text={headline} />} surface="light" />
            <div className={pages.after}>
              <div className={pages.prose}>
                {children}
                <section aria-labelledby="about-credentials">
                  <h2 id="about-credentials">프리다이빙 강사로서</h2>
                  <p>{profile.teachingSince}년부터 프리다이빙을 가르치고 있습니다.</p>
                  <ul>{profile.credentials.map((credential) => <li key={credential}>{credential}</li>)}</ul>
                </section>
                {signature ? (
                  <p className={pages.signature} style={{ color: "var(--kyu-navy)" }}>
                    {signature}
                  </p>
                ) : null}
              </div>
              <div className={`${pages.chips} ${styles.actions}`}>
                <Button href="/story" variant="outline" surface="light" size="S">
                  Story 보기
                </Button>
                <Button href="/freediving" variant="outline" surface="light" size="S">
                  Freediving 보기
                </Button>
                {editorial ? <Button href="/films" variant="outline" surface="light" size="S">Films 보기</Button> : null}
              </div>
            </div>
          </div>
          {!editorial || photo ? <figure className={styles.visual}>
            <div className={styles.image}>
              <AboutPortrait key={photo?.url ?? "default"} photo={photo} editorial={editorial} />
            </div>
            {!photo ? <figcaption>바다와 상상 사이, KYU</figcaption> : null}
          </figure> : null}
        </div>
      </Section>
      <ContactSection {...contact} />
    </>
  );
}
