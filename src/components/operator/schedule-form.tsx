"use client";

import { useState } from "react";
import { CalendarClock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { scheduleOperatorPickup } from "@/lib/api";
import { getErrorMessage } from "@/lib/api/http";
import { todayDateInput } from "@/lib/format";
import { TIME_SLOTS, TIME_SLOT_LABELS, type TimeSlot } from "@/types/api";

export function ScheduleForm({ requestId, onDone }: { requestId: string; onDone: () => Promise<void> }) {
  const [date, setDate] = useState(todayDateInput());
  const [slot, setSlot] = useState<TimeSlot>("MORNING");
  const [error, setError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setDateError(null);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayDateInput()) {
      setDateError("Choose today or a future date.");
      return;
    }
    setSaving(true);
    try {
      await scheduleOperatorPickup(requestId, { confirmedDate: date, confirmedTimeSlot: slot });
      toast.success("Pickup schedule confirmed");
      await onDone();
    } catch (err) {
      const message = getErrorMessage(err, "Could not confirm the pickup schedule.");
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Confirm the date and time window when you will collect this pickup. The customer is notified and the request
        moves to <span className="font-mono text-xs text-carbon">SCHEDULED</span>.
      </p>
      {error && (
        <p role="alert" className="rounded-lg border border-error/25 bg-error-soft px-3 py-2 text-sm text-error">
          {error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="schedule-date" className="flex items-center gap-1.5">
            <CalendarClock className="size-3.5" aria-hidden="true" />
            Confirmed collection date
          </Label>
          <Input
            id="schedule-date"
            type="date"
            min={todayDateInput()}
            value={date}
            onChange={(event) => setDate(event.target.value)}
            aria-invalid={Boolean(dateError)}
            className="h-10 border-input bg-white"
          />
          {dateError && <p className="text-sm text-error">{dateError}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="schedule-slot">Confirmed time slot</Label>
          <Select value={slot} onValueChange={(value) => setSlot(value as TimeSlot)}>
            <SelectTrigger id="schedule-slot" className="h-10 w-full border-input bg-white">
              <SelectValue placeholder="Select a time slot" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              {TIME_SLOTS.map((option) => (
                <SelectItem key={option} value={option}>
                  {TIME_SLOT_LABELS[option]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button type="submit" disabled={saving} className="w-full bg-forest text-limestone hover:bg-[#1e4a3f] sm:w-auto">
        {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <CalendarClock className="size-4" aria-hidden="true" />}
        {saving ? "Confirming…" : "Confirm pickup schedule"}
      </Button>
    </form>
  );
}
