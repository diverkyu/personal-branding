import { adminDb } from "@/data/admin/dbServer";
import { listStoredSettings } from "@/data/admin/settings";
import { requireAdmin } from "@/lib/auth/session";
import styles from "../../admin.module.css";
import { SettingsPanels } from "./SettingsPanels";

export const metadata = { title: "사이트 설정 · KYU 어드민" };

export default async function SettingsPage() {
  const admin = await requireAdmin();
  const stored = await listStoredSettings(adminDb(), admin);
  return (
    <>
      <h1 className={styles.h1}>사이트 설정</h1>
      <p className={styles.note}>공개 사이트의 공통 문구와 연락처를 고칩니다. 레이아웃·색·글꼴은 여기서 바꾸지 않습니다. 페이지 탭을 선택한 뒤 각 묶음의 저장 버튼을 누르세요. 탭을 오가도 입력은 유지되며, 문구를 저장하면 공개 화면에 몇 초 안에 반영됩니다.</p>
      <SettingsPanels stored={stored} />
      <p className={styles.note}>
        동의 문구와 개인정보 처리방침은 <a href="/admin/legal">동의·방침</a>에서 버전으로 관리합니다.
      </p>
    </>
  );
}
