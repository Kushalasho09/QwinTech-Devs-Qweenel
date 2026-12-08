"use client";

import * as React from "react";
import { Check, Clock, Play, Plus, Send, X } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Input,
  Switch,
} from "@/components/ui/primitives";
import {
  WaSimulateModal,
  type WaSimulatePayload,
} from "@/components/ui/wa-simulate-modal";
import { renderMenuIntro } from "@/lib/message-templates";
import type { DayMenu, MealType } from "@/lib/mock-data";

export interface MealScheduleConfig {
  enabled: boolean;
  time: string;
}

interface MenuViewProps {
  weeklyMenu: DayMenu[];
  quickDishes: Record<MealType, string[]>;
  mealTimings: Record<MealType, MealScheduleConfig>;
  pgName?: string;
  dinnerCutoff?: string;
  menuMessageTemplate?: string;
  ownerPhone?: string;
  onUpdateMenu: (day: string, meal: MealType, value: string) => void;
  onAddQuickDish: (meal: MealType, dish: string) => void;
  onRemoveQuickDish: (meal: MealType, dish: string) => void;
  onUpdateMealTiming: (meal: MealType, enabled: boolean, time: string) => void;
}

export function MenuView({
  weeklyMenu,
  quickDishes,
  mealTimings,
  pgName = "Qweenel PG",
  dinnerCutoff = "18:00",
  menuMessageTemplate,
  ownerPhone,
  onUpdateMenu,
  onAddQuickDish,
  onRemoveQuickDish,
  onUpdateMealTiming,
}: MenuViewProps) {
  const [selectedDay, setSelectedDay] = React.useState(weeklyMenu[0].day);
  const [newDishText, setNewDishText] = React.useState<Record<MealType, string>>(
    {
      Breakfast: "",
      Lunch: "",
      Dinner: "",
    }
  );
  const [savedNotice, setSavedNotice] = React.useState(false);
  const [simulatePayload, setSimulatePayload] =
    React.useState<WaSimulatePayload | null>(null);

  const currentDayMenu =
    weeklyMenu.find((m) => m.day === selectedDay) ?? weeklyMenu[0];

  const handleToggleDishChip = (meal: MealType, dish: string) => {
    const key = meal.toLowerCase() as "breakfast" | "lunch" | "dinner";
    const existing = currentDayMenu[key]
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (existing.includes(dish)) {
      const updated = existing.filter((item) => item !== dish).join(", ");
      onUpdateMenu(selectedDay, meal, updated);
    } else {
      const updated = [...existing, dish].join(", ");
      onUpdateMenu(selectedDay, meal, updated);
    }
  };

  const handleCreateDish = (meal: MealType) => {
    const dish = newDishText[meal].trim();
    if (!dish) return;
    onAddQuickDish(meal, dish);
    // Also select it into today's menu right away
    const key = meal.toLowerCase() as "breakfast" | "lunch" | "dinner";
    const existing = currentDayMenu[key]
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!existing.includes(dish)) {
      onUpdateMenu(selectedDay, meal, [...existing, dish].join(", "));
    }
    setNewDishText((prev) => ({ ...prev, [meal]: "" }));
  };

  const handleSave = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Day Selector (Single-row 7 columns on mobile, inline pill on desktop) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid w-full grid-cols-7 gap-1 rounded-full bg-card p-1 shadow-[var(--fy-shadow)] sm:inline-flex sm:w-auto sm:gap-1.5">
          {weeklyMenu.map((item) => (
            <button
              key={item.day}
              type="button"
              onClick={() => setSelectedDay(item.day)}
              className={`cursor-pointer rounded-full py-1.5 text-center text-[11px] font-semibold transition-all sm:px-3.5 sm:text-xs ${
                selectedDay === item.day
                  ? "fy-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span className="sm:hidden">{item.day.slice(0, 2)}</span>
              <span className="hidden sm:inline">{item.day.slice(0, 3)}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const intro = renderMenuIntro(menuMessageTemplate, {
                pgName,
                day: selectedDay,
                cutoff: dinnerCutoff,
                breakfast: currentDayMenu.breakfast,
                lunch: currentDayMenu.lunch,
                dinner: currentDayMenu.dinner,
              });
              setSimulatePayload({
                mode: "menu",
                title: `Simulate ${selectedDay} Menu Poll`,
                message: intro,
                pollTitle: `${pgName} · ${selectedDay} Meals`,
                pollOptions: [
                  `☀️ Breakfast — ${currentDayMenu.breakfast || "Yes"}`,
                  `🍛 Lunch — ${currentDayMenu.lunch || "Yes"}`,
                  `🌙 Dinner — ${currentDayMenu.dinner || "Yes"}`,
                  "❌ Skipping All Meals",
                ],
                defaultPhone: ownerPhone,
              });
            }}
            className="flex-1 sm:flex-none"
          >
            <Play className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
            Simulate Menu Poll
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            className="flex-1 sm:flex-none"
          >
          {savedNotice ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Menu Synced to Bot
            </>
          ) : (
            <>
              <Send className="h-3.5 w-3.5" />
              Save &amp; Sync Weekly Menu
            </>
          )}
        </Button>
        </div>
      </div>

      {/* 3 Meal Editors */}
      <div className="grid gap-5 lg:grid-cols-3">
        {(["Breakfast", "Lunch", "Dinner"] as MealType[]).map((meal) => {
          const key = meal.toLowerCase() as "breakfast" | "lunch" | "dinner";
          const currentValue = currentDayMenu[key];
          const activeDishes = currentValue
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

          const timing = mealTimings[meal] || { enabled: true, time: "08:00" };
          const dishList = quickDishes[meal] || [];

          return (
            <Card key={meal} className="flex flex-col">
              <CardHeader className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <CardTitle>{meal}</CardTitle>
                  <Switch
                    checked={timing.enabled}
                    onCheckedChange={(val) =>
                      onUpdateMealTiming(meal, val, timing.time)
                    }
                    label={`Auto send ${meal}`}
                  />
                </div>

                {/* Editable Auto-Ping Timing */}
                <div className="flex items-center justify-between gap-2 rounded-xl bg-muted px-3 py-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-[var(--fy-mark)]" />
                    Auto-ping time
                  </span>
                  <input
                    type="time"
                    value={timing.time}
                    disabled={!timing.enabled}
                    onChange={(e) =>
                      onUpdateMealTiming(meal, timing.enabled, e.target.value)
                    }
                    className="rounded-lg border border-border bg-card px-2 py-1 font-mono text-xs font-medium text-foreground outline-none focus-visible:border-[var(--fy-600)] disabled:opacity-50"
                  />
                </div>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <div className="space-y-3.5">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                      Menu Text (sent on WhatsApp)
                    </label>
                    <Input
                      value={currentValue}
                      onChange={(e) =>
                        onUpdateMenu(selectedDay, meal, e.target.value)
                      }
                      placeholder="Type dishes separated by comma..."
                    />
                  </div>

                  <div>
                    <span className="mb-2 block text-xs font-medium text-muted-foreground">
                      Quick Select Dishes
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {dishList.map((dish) => {
                        const isSelected = activeDishes.includes(dish);
                        return (
                          <div
                            key={dish}
                            className={`group inline-flex items-center rounded-full border text-xs transition-colors ${
                              isSelected
                                ? "border-[var(--fy-600)]/40 bg-[var(--fy-soft)] font-medium text-[var(--fy-text)]"
                                : "border-border bg-muted/50 text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleDishChip(meal, dish)}
                              className="inline-flex cursor-pointer items-center gap-1 py-1 pl-2.5 pr-1.5"
                            >
                              {isSelected ? (
                                <Check className="h-3 w-3" />
                              ) : (
                                <Plus className="h-3 w-3" />
                              )}
                              {dish}
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveQuickDish(meal, dish)}
                              aria-label={`Remove ${dish}`}
                              className="cursor-pointer pr-2 pl-0.5 text-muted-foreground/60 opacity-70 hover:text-[var(--fy-rose)] hover:opacity-100"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add New Dish Inline */}
                    <div className="mt-2.5 flex items-center gap-2">
                      <Input
                        value={newDishText[meal]}
                        onChange={(e) =>
                          setNewDishText((prev) => ({
                            ...prev,
                            [meal]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleCreateDish(meal);
                          }
                        }}
                        placeholder={`Add new ${meal.toLowerCase()} item...`}
                        className="h-10 rounded-full px-4 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleCreateDish(meal)}
                        className="h-10 shrink-0 px-4"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-muted/40 p-2.5 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Preview: </span>
                  {currentValue || "No dishes selected"}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Full Week Matrix (Cards on mobile, Table on md+) */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Full Week Overview</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Tap any day to edit its menu above
              </p>
            </div>
            <Badge variant="emerald" className="shrink-0 whitespace-nowrap">
              Auto-Repeat On
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {/* Mobile Stacked Cards */}
          <div className="space-y-2.5 md:hidden">
            {weeklyMenu.map((row) => (
              <button
                key={row.day}
                type="button"
                onClick={() => setSelectedDay(row.day)}
                className={`w-full cursor-pointer rounded-2xl border p-3.5 text-left transition-colors ${
                  row.day === selectedDay
                    ? "border-[var(--fy-600)]/40 bg-[var(--fy-soft)]/60"
                    : "border-border bg-muted/35 hover:bg-muted/60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">
                    {row.day}
                  </span>
                  {row.day === selectedDay && (
                    <Badge variant="emerald">Editing</Badge>
                  )}
                </div>
                <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                  <p>
                    <span className="font-medium text-foreground">B: </span>
                    {row.breakfast || "—"}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">L: </span>
                    {row.lunch || "—"}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">D: </span>
                    {row.dinner || "—"}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="pb-2.5 pr-4 font-medium">Day</th>
                  <th className="px-3 pb-2.5 font-medium">Breakfast</th>
                  <th className="px-3 pb-2.5 font-medium">Lunch</th>
                  <th className="pl-3 pb-2.5 font-medium">Dinner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {weeklyMenu.map((row) => (
                  <tr
                    key={row.day}
                    onClick={() => setSelectedDay(row.day)}
                    className={`cursor-pointer transition-colors hover:bg-muted/50 ${
                      row.day === selectedDay ? "bg-[var(--fy-soft)]/50" : ""
                    }`}
                  >
                    <td className="py-2.5 pr-4 font-medium text-foreground">
                      {row.day}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      {row.breakfast || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      {row.lunch || "—"}
                    </td>
                    <td className="py-2.5 pl-3 text-xs text-muted-foreground">
                      {row.dinner || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <WaSimulateModal
        open={Boolean(simulatePayload)}
        onClose={() => setSimulatePayload(null)}
        payload={simulatePayload}
      />
    </div>
  );
}
