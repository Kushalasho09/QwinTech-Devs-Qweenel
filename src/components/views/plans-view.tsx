"use client";

import * as React from "react";
import {
  CheckCircle2,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Switch,
} from "@/components/ui/primitives";
import type { SubscriptionPlan } from "@/lib/db";

interface PlansViewProps {
  plans: SubscriptionPlan[];
  onSavePlans: (plans: SubscriptionPlan[]) => Promise<void> | void;
  onResetPlans: () => Promise<void> | void;
}

export function PlansView({
  plans,
  onSavePlans,
  onResetPlans,
}: PlansViewProps) {
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<SubscriptionPlan | null>(null);
  const [saving, setSaving] = React.useState(false);

  const startEdit = (plan: SubscriptionPlan) => {
    setEditingId(plan.id);
    setDraft({ ...plan, features: [...plan.features] });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
  };

  const handleSaveDraft = async () => {
    if (!draft) return;
    setSaving(true);
    const cleaned: SubscriptionPlan = {
      ...draft,
      name: draft.name.trim() || "Plan",
      tagline: draft.tagline.trim(),
      billingNote: draft.billingNote.trim(),
      badge: draft.badge?.trim() || undefined,
      priceMonthly: Number(draft.priceMonthly) || 0,
      features: draft.features.map((f) => f.trim()).filter(Boolean),
    };
    const updated = plans.map((p) => (p.id === cleaned.id ? cleaned : p));
    await onSavePlans(updated);
    setSaving(false);
    setEditingId(null);
    setDraft(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[34px]">
            Subscription Plans
          </h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            Customize Starter, Pro, and Multi-PG pricing &amp; features anytime.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onResetPlans}
          className="w-full justify-center sm:w-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Default Plans
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {plans.map((plan) => {
          const isEditing = editingId === plan.id && draft;

          if (isEditing && draft) {
            return (
              <Card
                key={plan.id}
                className="min-w-0 ring-2 ring-[var(--fy-mark)]/40"
              >
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                  <CardTitle className="text-base">
                    Edit {plan.name}
                  </CardTitle>
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                      Plan Name
                      <Input
                        value={draft.name}
                        onChange={(e) =>
                          setDraft({ ...draft, name: e.target.value })
                        }
                      />
                    </label>
                    <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                      Monthly Price (₹)
                      <Input
                        type="number"
                        min={0}
                        value={draft.priceMonthly}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            priceMonthly: Number(e.target.value) || 0,
                          })
                        }
                        className="font-mono"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                      Badge Label
                      <Input
                        value={draft.badge || ""}
                        onChange={(e) =>
                          setDraft({ ...draft, badge: e.target.value })
                        }
                        placeholder="Most Popular"
                      />
                    </label>
                    <div className="flex items-end justify-between rounded-xl bg-muted/50 px-3 py-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        Highlight
                      </span>
                      <Switch
                        checked={Boolean(draft.highlighted)}
                        onCheckedChange={(val) =>
                          setDraft({ ...draft, highlighted: val })
                        }
                      />
                    </div>
                  </div>

                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    Tagline
                    <Input
                      value={draft.tagline}
                      onChange={(e) =>
                        setDraft({ ...draft, tagline: e.target.value })
                      }
                    />
                  </label>

                  <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                    Billing Note
                    <Input
                      value={draft.billingNote}
                      onChange={(e) =>
                        setDraft({ ...draft, billingNote: e.target.value })
                      }
                    />
                  </label>

                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">
                        Features ({draft.features.length})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            features: [...draft.features, ""],
                          })
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-[var(--fy-mark)]"
                      >
                        <Plus className="h-3 w-3" />
                        Add Point
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {draft.features.map((feat, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <Input
                            value={feat}
                            onChange={(e) => {
                              const next = [...draft.features];
                              next[idx] = e.target.value;
                              setDraft({ ...draft, features: next });
                            }}
                            placeholder={`Feature #${idx + 1}`}
                            className="h-9 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                features: draft.features.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-red-500/10 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={cancelEdit}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={saving}
                      onClick={handleSaveDraft}
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? "Saving..." : "Save Plan"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          }

          return (
            <Card
              key={plan.id}
              className={`flex min-w-0 flex-col justify-between ${
                plan.highlighted
                  ? "ring-2 ring-[var(--fy-mark)]/50"
                  : ""
              }`}
            >
              <div>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      {plan.highlighted && (
                        <Sparkles className="h-4 w-4 text-[var(--fy-mark)]" />
                      )}
                      {plan.name}
                    </CardTitle>
                    {plan.badge && (
                      <Badge
                        variant={plan.highlighted ? "emerald" : "secondary"}
                      >
                        {plan.badge}
                      </Badge>
                    )}
                  </div>
                  <CardDescription>{plan.tagline}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="rounded-2xl bg-muted/50 p-4">
                    <div className="flex items-baseline gap-1">
                      <span className="font-mono text-3xl font-bold tracking-tight text-foreground">
                        ₹{plan.priceMonthly.toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs font-medium text-muted-foreground">
                        /month
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] font-medium text-[var(--fy-mark)]">
                      {plan.billingNote}
                    </p>
                  </div>

                  <ul className="space-y-2.5">
                    {plan.features.map((feat, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-xs leading-relaxed text-foreground"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--fy-mark)]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </div>

              <div className="mt-5 border-t border-border/60 pt-4">
                <Button
                  type="button"
                  variant={plan.highlighted ? "primary" : "outline"}
                  size="sm"
                  onClick={() => startEdit(plan)}
                  className="w-full justify-center"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit {plan.name} Plan
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
