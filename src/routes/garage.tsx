import { createFileRoute, Link } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { commit } from "@/components/car-actions";
import { Field } from "@/components/field";
import { EmptyState, PageHead } from "@/components/page-head";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useSession } from "@/hooks/use-session";
import { fa, faDate, jalaliToIso, num, parseNumber } from "@/lib/format";
import { reminderState, type ReminderState } from "@/lib/garage";
import { pageHead } from "@/lib/head";
import { newId, useUserState, type GarageCar } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/garage")({
  head: () => pageHead("گاراژ من", "پروفایل خودروهای خودتان، کارکرد و یادآور سرویس، بیمه و معاینهٔ فنی."),
  component: Garage,
});

const TONE: Record<ReminderState, [string, string]> = {
  overdue: ["گذشته", "text-rise"],
  soon: ["نزدیک", "text-warning"],
  later: ["در راه", "text-muted-foreground"],
  done: ["انجام شد", "text-fall"],
};
const IDEAS = ["تعویض روغن", "بیمهٔ شخص ثالث", "معاینهٔ فنی", "تسمه تایم", "لنت ترمز"];
const get = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

function CarDialog({ car, onClose }: { car: GarageCar | "new"; onClose: () => void }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const old = car === "new" ? null : car;
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const mileage = parseNumber(get(f, "mileage"));
    const err: Record<string, string> = {};
    if (get(f, "title").length < 2) err["title"] = "نام خودرو را بنویسید.";
    if (mileage === null || mileage < 0 || mileage > 3e6) err["mileage"] = "کارکرد را به کیلومتر بنویسید.";
    setErrors(err);
    if (Object.keys(err).length || mileage === null) return;
    const next: GarageCar = {
      id: old?.id ?? newId(),
      title: get(f, "title"),
      year: get(f, "year"),
      plate: get(f, "plate"),
      mileage,
      updatedAt: new Date().toISOString(),
    };
    commit((s) => ({ ...s, garage: old ? s.garage.map((c) => (c.id === old.id ? next : c)) : [...s.garage, next] }));
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="rounded-xl bg-popover sm:max-w-md">
        <DialogTitle className="text-xl font-bold">{old ? "ویرایش خودرو" : "خودروی تازه"}</DialogTitle>
        <DialogDescription>این اطلاعات فقط برای خود شماست.</DialogDescription>
        <form noValidate onSubmit={save} className="space-y-4">
          <Field label="نام خودرو" error={errors["title"]}>
            {(p) => <Input {...p} name="title" defaultValue={old?.title} placeholder="مثلاً ۲۰۷ سفید" className="h-11" />}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="سال ساخت">{(p) => <Input {...p} name="year" inputMode="numeric" defaultValue={old?.year} placeholder="۱۴۰۱" className="h-11" />}</Field>
            <Field label="کارکرد (کیلومتر)" error={errors["mileage"]}>
              {(p) => <Input {...p} name="mileage" inputMode="numeric" defaultValue={old ? num(old.mileage) : ""} placeholder="۴۵٬۰۰۰" className="h-11" />}
            </Field>
          </div>
          <Field label="پلاک (اختیاری)">{(p) => <Input {...p} name="plate" defaultValue={old?.plate} className="h-11" />}</Field>
          <Button type="submit" className="w-full">ذخیره</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReminderDialog({ car, onClose }: { car: GarageCar; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const rawDate = get(f, "date");
    const rawKm = get(f, "km");
    const dueDate = rawDate ? jalaliToIso(rawDate) : null;
    const dueKm = rawKm ? parseNumber(rawKm) : null;
    const err: Record<string, string> = {};
    if (title.trim().length < 2) err["title"] = "عنوان یادآور را بنویسید.";
    if (rawDate && !dueDate) err["date"] = "تاریخ را مثل ۱۴۰۵/۱۱/۰۳ بنویسید.";
    if (rawKm && (dueKm === null || dueKm <= 0)) err["km"] = "عدد کیلومتر معتبر نیست.";
    if (!rawDate && !rawKm) err["date"] = "تاریخ یا کیلومتر، یکی لازم است.";
    setErrors(err);
    if (Object.keys(err).length) return;
    commit((s) => ({
      ...s,
      reminders: [...s.reminders, { id: newId(), carId: car.id, title: title.trim(), dueDate, dueKm, done: false }],
    }));
    toast.success("یادآور اضافه شد");
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="rounded-xl bg-popover sm:max-w-md">
        <DialogTitle className="text-xl font-bold">یادآور برای {car.title}</DialogTitle>
        <DialogDescription>وضعیت یادآورها با باز کردن همین صفحه دیده می‌شود؛ پیامک یا اعلان فرستاده نمی‌شود.</DialogDescription>
        <form noValidate onSubmit={save} className="space-y-4">
          <Field label="عنوان" error={errors["title"]}>
            {(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} className="h-11" />}
          </Field>
          <div className="flex flex-wrap gap-2">
            {IDEAS.map((i) => <Button key={i} type="button" variant="secondary" size="sm" onClick={() => setTitle(i)}>{i}</Button>)}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="تاریخ (شمسی)" error={errors["date"]}>{(p) => <Input {...p} name="date" dir="ltr" placeholder="۱۴۰۵/۱۱/۰۳" className="h-11 text-right" />}</Field>
            <Field label="یا در کیلومتر" error={errors["km"]}>{(p) => <Input {...p} name="km" inputMode="numeric" placeholder={num(car.mileage + 5000)} className="h-11" />}</Field>
          </div>
          <Button type="submit" className="w-full">افزودن یادآور</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Garage() {
  const garage = useUserState((s) => s.garage);
  const reminders = useUserState((s) => s.reminders);
  const { user, ready } = useSession();
  const [editing, setEditing] = useState<GarageCar | "new" | null>(null);
  const [remind, setRemind] = useState<GarageCar | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const rank: ReminderState[] = ["overdue", "soon", "later", "done"];
  const remove = (car: GarageCar) => {
    const lost = reminders.filter((r) => r.carId === car.id);
    commit((s) => ({ ...s, garage: s.garage.filter((c) => c.id !== car.id), reminders: s.reminders.filter((r) => r.carId !== car.id) }));
    toast(`${car.title} حذف شد`, {
      action: { label: "برگردان", onClick: () => commit((s) => ({ ...s, garage: [...s.garage, car], reminders: [...s.reminders, ...lost] })) },
    });
  };
  return (
    <>
      <PageHead title="گاراژ من" lead="کارکرد خودرویتان را به‌روز نگه دارید تا سرویس و بیمه از یاد نرود.">
        {garage.length > 0 && <Button size="lg" onClick={() => setEditing("new")}><Plus /> خودروی تازه</Button>}
      </PageHead>
      <div className="wrap">
        {ready && !user && garage.length > 0 && (
          <p className="mb-8 text-sm text-muted-foreground">
            این اطلاعات فقط در همین مرورگر است.{" "}
            <Link to="/auth" className="text-primary underline underline-offset-4">با ورود به حساب</Link> در همهٔ دستگاه‌ها می‌ماند.
          </p>
        )}
        {!garage.length ? (
          <EmptyState title="گاراژ شما خالی است" text="خودروی خودتان را اضافه کنید و برای روغن، بیمه یا معاینهٔ فنی بر اساس تاریخ یا کیلومتر یادآور بگذارید.">
            <Button onClick={() => setEditing("new")}><Plus /> افزودن خودرو</Button>
          </EmptyState>
        ) : (
          <div className="space-y-14">
            {garage.map((car) => {
              const mine = reminders
                .filter((r) => r.carId === car.id)
                .map((r) => ({ r, st: reminderState(r, car, today) }))
                .sort((a, b) => rank.indexOf(a.st) - rank.indexOf(b.st));
              return (
                <section key={car.id} aria-label={car.title} className="grid gap-8 border-t pt-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-16">
                  <div>
                    <h2 className="text-2xl font-bold">{car.title}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{[car.year && fa(car.year), car.plate].filter(Boolean).join(" · ")}</p>
                    <p className="mt-5 text-4xl font-extrabold">{num(car.mileage)}<span className="ms-2 text-sm font-normal text-silver">کیلومتر</span></p>
                    <p className="text-xs text-muted-foreground">به‌روز {faDate(car.updatedAt)}</p>
                    <div className="mt-5 flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setEditing(car)}><Pencil /> ویرایش و کارکرد</Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`حذف ${car.title}`} onClick={() => remove(car)}><Trash2 /></Button>
                    </div>
                  </div>
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-lg font-bold">یادآورها</h3>
                      <Button variant="secondary" size="sm" onClick={() => setRemind(car)}><Plus /> یادآور</Button>
                    </div>
                    {!mine.length && <p className="text-sm text-muted-foreground">یادآوری برای این خودرو ندارید.</p>}
                    <ul>
                      {mine.map(({ r, st }) => (
                        <li key={r.id} className="flex items-center gap-4 border-b py-3">
                          <Checkbox
                            checked={r.done}
                            aria-label={`انجام شد: ${r.title}`}
                            className="size-5"
                            onCheckedChange={(v) => commit((s) => ({ ...s, reminders: s.reminders.map((x) => (x.id === r.id ? { ...x, done: v === true } : x)) }))}
                          />
                          <span className="min-w-0 flex-1">
                            <span className={cn("block font-semibold", r.done && "text-muted-foreground line-through")}>{r.title}</span>
                            <span className="text-xs text-muted-foreground">
                              {[r.dueDate && faDate(`${r.dueDate}T12:00:00Z`), r.dueKm && `${num(r.dueKm)} کیلومتر`].filter(Boolean).join(" یا ")}
                            </span>
                          </span>
                          <span className={cn("text-sm", TONE[st][1])}>{TONE[st][0]}</span>
                          <Button variant="ghost" size="icon-sm" aria-label={`حذف یادآور ${r.title}`} onClick={() => commit((s) => ({ ...s, reminders: s.reminders.filter((x) => x.id !== r.id) }))}><Trash2 /></Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
      {editing && <CarDialog car={editing} onClose={() => setEditing(null)} />}
      {remind && <ReminderDialog car={remind} onClose={() => setRemind(null)} />}
    </>
  );
}
