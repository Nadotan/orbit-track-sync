import { useRef, useState } from "react";
import { ChevronsLeft, ChevronsRight, ClipboardList, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const THUMB = 48;

export function SwipeToggle({
  isOpen,
  disabled,
  saving,
  onChange,
}: {
  isOpen: boolean;
  disabled: boolean;
  saving: boolean;
  onChange: (next: boolean) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const startX = useRef(0);
  const [drag, setDrag] = useState<number | null>(null);

  const max = () => (trackRef.current ? trackRef.current.clientWidth - THUMB - 8 : 0);
  const base = isOpen ? max() : 0;
  const offset = drag ?? (isOpen ? undefined : 0);

  const onDown = (e: React.PointerEvent) => {
    if (disabled) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    startX.current = e.clientX;
    setDrag(base);
  };
  const onMove = (e: React.PointerEvent) => {
    if (drag === null) return;
    setDrag(Math.min(max(), Math.max(0, base + e.clientX - startX.current)));
  };
  const onUp = () => {
    if (drag === null) return;
    const ratio = max() ? drag / max() : 0;
    setDrag(null);
    if (!isOpen && ratio > 0.85) onChange(true);
    else if (isOpen && ratio < 0.15) onChange(false);
  };

  return (
    <div
      ref={trackRef}
      className={cn(
        "relative h-14 w-full select-none overflow-hidden rounded-full border p-1 transition-colors sm:w-72",
        isOpen ? "border-success/40 bg-success/15" : "border-destructive/40 bg-destructive/15",
        disabled && "opacity-60",
      )}
    >
      <span
        className={cn(
          "pointer-events-none absolute inset-0 grid place-items-center text-sm font-semibold",
          isOpen ? "text-success" : "text-destructive",
        )}
      >
        {isOpen ? "‹‹ Swipe to close" : "Swipe to open ››"}
      </span>
      <div
        role="slider"
        aria-label={isOpen ? "Swipe left to close workshop" : "Swipe right to open workshop"}
        aria-valuemin={0}
        aria-valuemax={1}
        aria-valuenow={isOpen ? 1 : 0}
        tabIndex={0}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === "ArrowRight" && !isOpen) onChange(true);
          if (e.key === "ArrowLeft" && isOpen) onChange(false);
        }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        style={{
          width: THUMB,
          height: THUMB,
          touchAction: "none",
          ...(offset === undefined
            ? { left: `calc(100% - ${THUMB + 4}px)` }
            : { left: 4 + offset }),
        }}
        className={cn(
          "absolute top-1 grid cursor-grab place-items-center rounded-full shadow-md active:cursor-grabbing",
          drag === null && "transition-all duration-300",
          isOpen ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground",
        )}
      >
        {saving ? (
          <Loader2 className="size-5 animate-spin" />
        ) : isOpen ? (
          <ChevronsLeft className="size-5" />
        ) : (
          <ChevronsRight className="size-5" />
        )}
      </div>
    </div>
  );
}

const STEPS = [
  "לכבות מחשבים ומכונות",
  "לכבות רובוט ולנתק מצבר",
  "לוודא שאין מצברים מחוברים לחשמל",
  "לכבות מזגן",
  "לכבות אורות",
  "לנעול שירותים, חדר מכונות וסדנה",
];

export function ClosingProcedureButton() {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<boolean[]>(STEPS.map(() => false));
  return (
    <>
      <Button variant="outline" size="sm" className="rounded-full" onClick={() => setOpen(true)}>
        <ClipboardList className="size-4" />
        נוהל סגירת סדנה
      </Button>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setDone(STEPS.map(() => false));
        }}
      >
        <DialogContent dir="rtl" className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-right">נוהל סגירת סדנה</DialogTitle>
          </DialogHeader>
          <ol className="space-y-2">
            {STEPS.map((s, i) => (
              <li key={s}>
                <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-border p-3">
                  <Checkbox
                    checked={done[i] === true}
                    onCheckedChange={(c) =>
                      setDone((d) => d.map((v, j) => (j === i ? c === true : v)))
                    }
                  />
                  <span className={cn("text-sm", done[i] && "text-muted-foreground line-through")}>
                    {i + 1}. {s}
                  </span>
                </label>
              </li>
            ))}
          </ol>
        </DialogContent>
      </Dialog>
    </>
  );
}
