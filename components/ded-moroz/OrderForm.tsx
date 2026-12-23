"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, ChevronRight, CircleCheck } from "lucide-react";
import { childLabel, counts, newChild, newDraft, orderCodePattern, orderRequestKeyPattern, photoSlots, readSecondVideoReference, validateDraft, type Child, type Draft } from "@/shared/ded-moroz";
import { trackVideoGreetingSubmission } from "@/shared/ded-moroz-conversion";
import { secondVideoPrice, videoGreetingPrice } from "@/shared/ded-moroz-pricing.js";
import { RsvpTurnstile } from "@/components/rsvp/RsvpTurnstile";
import { whatsappLink } from "@/lib/whatsapp";
import { appendGreetingAttribution } from "./GreetingAttribution";
import { draftKey, loadText, persistPhoto, storedPhotos, type Photo, type Photos } from "./draft";
import { newOrderKey } from "./orderKey";
import { apiIssue, isLocalPreview, PhotoSlot } from "./Photos";
import { checkPreparedPhoto } from "./preparePhoto";
import { submitPhotos } from "./uploadPhotos";
import { ChildrenFields, FamilyFields, TextField } from "./QuizFields";
import s from "./quiz.module.css";

type Receipt = { order_id: string; repeat_of?: string; requestKey?: string };
type FormProps = { staff?: { endpoint: string; onCreated: (id: string) => void; onCancel: () => void } };
const steps = ["Участники", "Дети", "Семья", "Фотографии", "Контакты"];
const titles = ["Сколько планируется детей поздравить?", "Расскажите о каждом ребёнке", "Расскажите о вашей семье", "Добавьте фотографии для ролика", "Куда прислать поздравление?"];
const anchors = ["kolichestvo", "deti", "semya", "foto", "kontakty"];
const receiptKey = draftKey + "-receipt";

function issuesAt(draft: Draft, photos: Photos, step: number) {
  if (step !== 3) return validateDraft(draft, step);
  const errors: Record<string,string> = {};
  for (const slot of photoSlots(draft.children)) if (!photos[slot.file]) errors["photo-" + slot.file] = "Выберите фотографию.";
  return errors;
}
function reachable(draft: Draft, photos: Photos, step: number) {
  for (let i = 0; i < step; i++) if (Object.keys(issuesAt(draft, photos, i)).length) return i;
  return step;
}
export function OrderForm({ staff }: FormProps) {
  const isStaff = !!staff;
  const [draft, setDraft] = useState<Draft>(newDraft), [photos, setPhotos] = useState<Photos>({});
  const [step, setStep] = useState(0), [key, setKey] = useState("");
  const [errors, setErrors] = useState<Record<string,string>>({}), [issue, setIssue] = useState(""), [storageNote, setStorageNote] = useState("");
  const [busyPhotos, setBusyPhotos] = useState(0), [submitting, setSubmitting] = useState(false);
  const [preview, setPreview] = useState(false), [receipt, setReceipt] = useState<Receipt | null>(null);
  const [repeatKey, setRepeatKey] = useState<string>();
  const [repeatUnavailable, setRepeatUnavailable] = useState(false);
  const [token, setToken] = useState(""), [verification, setVerification] = useState(0);
  const title = useRef<HTMLHeadingElement>(null), sending = useRef(false);
  const Heading = isStaff ? "h2" : "h1";
  const slots = photoSlots(draft.children.map((_, i) => ({ name: childLabel(draft.children, i) })));
  const needsVerification = !isStaff && !preview;

  useEffect(() => {
    let active = true;
    async function restore() {
      setPreview(isLocalPreview());
      if (isStaff) { setKey(newOrderKey()); return; }
      const saved = loadText();
      let restored: Photos = {};
      if (saved.legacy) setStorageNote("Сохранили текст вашей анкеты. Выберите число детей, проверьте ударения и добавьте фотографии.");
      else if (saved.data.children.length) {
        try {
          restored = await storedPhotos(saved.key);
          for (const [file, photo] of Object.entries(restored)) {
            if (!active) return;
            try { await checkPreparedPhoto(photo); }
            catch {
              delete restored[file];
              if (active) setStorageNote("Не все фотографии удалось восстановить целиком. Добавьте недостающие снимки ещё раз.");
            }
          }
        }
        catch { if (active) setStorageNote("Фотографии не удалось восстановить. Добавьте их ещё раз."); }
      }
      if (!active) return;
      const next = reachable(saved.data, restored, saved.step);
      setDraft(saved.data); setPhotos(restored); setStep(next); setKey(saved.key); setRepeatKey(saved.repeatKey);
      try {
        const last = JSON.parse(sessionStorage.getItem(receiptKey) || "null");
        if (last?.order_id) {
          // Receipts saved by the previous form kept the submission key in the final step's history entry.
          const state = window.history.state;
          const previous = state?.greetingStep === 4 && orderRequestKeyPattern.test(state.greetingKey) ? state.greetingKey : undefined;
          setReceipt({ ...last, requestKey: last.requestKey ?? previous });
          return;
        }
        window.history.replaceState({ ...window.history.state, greetingKey: saved.key, greetingStep: next }, "", "#" + anchors[next]);
      } catch { /* The form also works without browser storage. */ }
    }
    void restore().catch(() => {
      if (active) setIssue("Не удалось загрузить анкету.");
    });
    return () => { active = false; };
  }, [isStaff]);
  useEffect(() => {
    if (!isStaff && key && !receipt) {
      try { localStorage.setItem(draftKey, JSON.stringify({ version: 2, data: draft, step, key, repeatKey, savedAt: Date.now() })); }
      catch { /* Keep the draft in memory. */ }
    }
  }, [isStaff, key, draft, step, repeatKey, receipt]);
  useEffect(() => {
    if (isStaff || !key || receipt) return;
    const back = (event: PopStateEvent) => {
      if (event.state?.greetingKey !== key) return;
      const next = reachable(draft, photos, Math.max(0, Math.min(4, Number(event.state.greetingStep) || 0)));
      setErrors({}); setIssue(""); setStep(next);
      requestAnimationFrame(() => title.current?.focus());
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [isStaff, key, draft, photos, receipt]);

  function go(next: number) {
    setErrors({}); setIssue(""); setStep(next);
    if (!isStaff) {
      const state = { ...window.history.state, greetingKey: key, greetingStep: next };
      if (next < step) window.history.replaceState(state, "", "#" + anchors[next]);
      else window.history.pushState(state, "", "#" + anchors[next]);
    }
    requestAnimationFrame(() => { title.current?.focus({ preventScroll: true }); title.current?.scrollIntoView({ block: "start" }); });
  }
  function change(patch: Partial<Draft>) {
    setDraft(old => ({ ...old, ...patch })); setErrors({});
  }
  function changeCount(count: number) {
    if (!key) return;
    const children = Array.from({ length: count }, (_, i) => draft.children[i] || newChild());
    const active = new Set(photoSlots(children).map(slot => slot.file));
    const keep: Photos = {};
    for (const [file, photo] of Object.entries(photos)) {
      if (active.has(file)) keep[file] = photo;
      else if (!isStaff) void persistPhoto(key, file).catch(() => {});
    }
    setPhotos(keep); change({ children_count: count, children }); go(1);
  }
  function changeChild(index: number, patch: Partial<Child>) {
    setDraft(old => ({ ...old, children: old.children.map((c, i) => i === index ? { ...c, ...patch } : c) }));
    setErrors({});
  }
  function addPhoto(file: string, photo: Photo) {
    setPhotos(old => ({ ...old, [file]: photo }));
    setErrors(old => { const next = { ...old }; delete next["photo-" + file]; return next; });
    if (!isStaff) void persistPhoto(key, file, photo).catch(() => setStorageNote("Фото добавлено. Держите эту страницу открытой до отправки."));
  }
  function keepReceipt(next: Receipt) {
    setReceipt(next);
    try { sessionStorage.setItem(receiptKey, JSON.stringify(next)); } catch { /* In-memory mode. */ }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending.current || busyPhotos || !key || !step || (step === 4 && repeatUnavailable)) return;
    setIssue("");
    for (let i = 0; i <= step; i++) {
      const found = issuesAt(draft, photos, i), first = Object.keys(found)[0];
      if (first) {
        if (i !== step) go(i);
        setErrors(found);
        requestAnimationFrame(() => document.getElementById(first)?.focus());
        return;
      }
    }
    if (step < 4) { go(step + 1); return; }
    if (needsVerification && !token) return;
    sending.current = true; setSubmitting(true);
    try {
      const body = new FormData();
      body.set("key", key); body.set("draft", JSON.stringify(draft));
      if (!isStaff) appendGreetingAttribution(body);
      if (repeatKey) body.set("repeatKey", repeatKey);
      if (needsVerification) body.set("turnstileToken", token);
      const res = await submitPhotos(staff?.endpoint ?? "/api/ded-moroz/orders", "POST", body,
        photos, slots.map(slot => slot.file), isLocalPreview());
      if (!res.ok) {
        if (res.status === 409 && repeatKey) setRepeatUnavailable(true);
        throw new Error(await apiIssue(res));
      }
      const result: Receipt = await res.json();
      if (staff) { staff.onCreated(result.order_id); return; }
      keepReceipt({ ...result, requestKey: key });
      trackVideoGreetingSubmission(res.status, result, window.fbq, isLocalPreview());
      try { localStorage.removeItem(draftKey); } catch { /* In-memory mode. */ }
      await persistPhoto(key).catch(() => {});
      window.scrollTo({ top: 0 }); requestAnimationFrame(() => title.current?.focus());
    } catch (e) {
      setIssue(e instanceof Error ? e.message : "Не удалось оформить заказ.");
      if (needsVerification) { setToken(""); setVerification(v => v + 1); }
    } finally { sending.current = false; setSubmitting(false); }
  }
  function restart(offerKey: string) {
    try { sessionStorage.removeItem(receiptKey); } catch { /* In-memory mode. */ }
    const fresh = newOrderKey();
    setKey(fresh); setDraft(newDraft()); setPhotos({}); setStep(0); setReceipt(null); setIssue(""); setErrors({}); setStorageNote(""); setToken(""); setVerification(v => v + 1);
    setRepeatKey(offerKey); setRepeatUnavailable(false);
    if (!isStaff) window.history.replaceState({ ...window.history.state, greetingKey: fresh, greetingStep: 0 }, "", "#" + anchors[0]);
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }));
  }
  if (receipt) return <section className={s.card + " " + s.receipt}>
    <CircleCheck size={36} aria-hidden /><Heading ref={title} tabIndex={-1}>Спасибо, заказ принят!</Heading>
    <p>Номер заказа <strong>{receipt.order_id}</strong></p>
    <p>Срок изготовления — <strong>до 24 часов после оплаты</strong>.</p>
    <p>Реквизиты для оплаты отправим в WhatsApp на номер, который вы указали.</p>
    {!receipt.repeat_of && <button type="button" className={s.secondVideo}
      onClick={() => restart(readSecondVideoReference(receipt.requestKey) ?? receipt.order_id)}>
      <span>Скидка 50% на второй видеоролик</span><ChevronRight size={20} aria-hidden />
    </button>}
  </section>;
  return <section className={s.card} aria-labelledby="quiz-question" data-second-video={!!repeatKey}>
    <div className={s.progress}><span>Шаг {step + 1} из {steps.length}</span><b>{steps[step]}</b></div>
    <div className={s.progressBars} aria-hidden>{steps.map((part, i) => <span key={part} data-complete={i <= step} />)}</div>
    <Heading id="quiz-question" tabIndex={-1} ref={title}>{titles[step]}</Heading>
    {repeatKey && <p className={s.repeatPrice}>Второй ролик со скидкой 50% · <strong>{secondVideoPrice} ₪</strong></p>}
    {storageNote && <p className={s.note} role="status">{storageNote}</p>}
    {step === 0 ? <>
      <div className={s.counts} role="group" aria-label="Количество детей" id="count">{counts.map(n =>
        <button type="button" disabled={!key} key={n} aria-label={n + (n === 1 ? " ребёнок" : " ребёнка")} aria-pressed={draft.children_count === n} onClick={() => changeCount(n)}><strong>{n}</strong><span>{n === 1 ? "ребёнок" : "ребёнка"}</span></button>
      )}</div>
      {!key ? <div className={s.note} role="status">
        {issue || "Загружаем анкету…"}
        <div className={issue ? undefined : s.slowLoad}>
          <p>Если кнопки не работают, откройте ссылку в Safari или Chrome.</p>
          {!isStaff && <a className={s.helpLink} href={whatsappLink("Здравствуйте! Не получается открыть анкету для видеопоздравления.")}>Написать в WhatsApp</a>}
        </div>
      </div> : <p className={s.note}>{draft.children.length > counts.length
        ? "Выберите количество заново. В одном ролике можно поздравить до четырёх детей."
        : "До четырёх детей в одном видеопоздравлении."}</p>}
      {staff && <button type="button" className={s.back} onClick={staff.onCancel}>Отменить</button>}
    </> : <form onSubmit={submit} noValidate>
      {step === 1 && <ChildrenFields childrenData={draft.children} errors={errors} edit={changeChild} />}
      {step === 2 && <FamilyFields draft={draft} errors={errors} change={change} />}
      {step === 3 && <>
        <p className={s.note}>Выберите любые {slots.length} фото. Мы сами подготовим их для ролика.</p>
        <div className={s.photos} data-multiple={draft.children.length > 1}>{slots.map(slot => <PhotoSlot key={slot.file} slot={slot} value={photos[slot.file]} error={errors["photo-" + slot.file]} onChange={p => addPhoto(slot.file, p)} onBusy={delta => setBusyPhotos(n => n + delta)} />)}</div>
      </>}
      {step === 4 && <>
        <p className={s.note}>Видеопоздравление получит родитель в WhatsApp.</p>
        <div className={s.two}>
          <TextField id="parentName" label={isStaff ? "Имя родителя" : "Ваше имя"} value={draft.parentName} max={30} autoComplete="given-name" error={errors.parentName} onChange={parentName => change({ parentName })} />
          <TextField id="whatsapp" type="tel" label="WhatsApp родителя" value={draft.whatsapp} autoComplete="tel" placeholder="050-123-4567"
            hint={repeatKey && orderCodePattern.test(repeatKey) ? "Укажите тот же номер, что и в первом заказе." : undefined}
            error={errors.whatsapp} onChange={whatsapp => change({ whatsapp })} />
        </div>
        <TextField id="email" type="email" label="Электронная почта · по желанию" value={draft.email} autoComplete="email" error={errors.email} onChange={email => change({ email })} />
        <label className="dm-consent"><input id="consent" type="checkbox" checked={draft.consent} onChange={e => change({ consent: e.target.checked })} />{isStaff ? "Родитель дал согласие на обработку данных и фотографий для создания видео." : "Соглашаюсь на обработку данных и фотографий детей для создания видео."}</label>
        {errors.consent && <span role="alert" className="dm-error">{errors.consent}</span>}
        {needsVerification && <RsvpTurnstile locale="ru" action="ded_moroz_order" resetKey={verification} onTokenChange={setToken} />}
      </>}
      {issue && <p role="alert" className="dm-error">{issue}</p>}
      {repeatUnavailable && <button className={s.back} type="button" onClick={() => {
        setRepeatKey(undefined); setRepeatUnavailable(false); setIssue("");
      }}>Продолжить за {videoGreetingPrice} ₪</button>}
      <div className={s.actions}>
        <button type="button" className={s.back} disabled={!!busyPhotos || submitting} onClick={() => go(step - 1)}>Назад</button>
        {staff && <button type="button" className={s.cancel} disabled={!!busyPhotos || submitting} onClick={staff.onCancel}>Отменить</button>}
        <button className={s.primary} type="submit" disabled={!key || !!busyPhotos || submitting || (step === 4 && (repeatUnavailable || needsVerification && !token))}>{submitting ? "Сохраняем…" : step === 4 ? <><Check size={17} aria-hidden />Оформить заказ</> : "Дальше"}</button>
      </div>
    </form>}
  </section>;
}
