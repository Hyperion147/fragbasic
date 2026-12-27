"use client";

import { ArrowRight } from "lucide-react";
import Form from "next/form";
import Link from "@/components/link";
import { useMemo, useState } from "react";
import { FormSelect } from "@/components/form-select";
import { Button } from "@/components/ui/button";
import { defaultHeroChoice, heroBudgets, heroChoiceKey } from "./hero-choice";
import type { HeroMatch, PadHeroData } from "./pad-hero-data";
import { labelPosition, PadStacks } from "./pad-stacks";
import { placeStacks } from "./stack-geometry";
import styles from "./pad-hero.module.css";

const formatInr = (value: number) => `₹${value.toLocaleString("en-IN")}`;

const budgetOptions = heroBudgets.map((value) => ({
  value,
  label: value ? `Up to ${formatInr(Number(value))}` : "Any budget",
}));

export function PadHero({ data }: { data: PadHeroData }) {
  const [choice, setChoice] = useState(defaultHeroChoice);
  const stacks = useMemo(() => placeStacks(data.stacks), [data.stacks]);
  const found = data.answers[heroChoiceKey(choice)] ?? [];
  const match = found.length ? data.matches[found[0]] : undefined;
  const home = data.stacks.find((stack) => stack.pads.some((pad) => pad.slug === match?.slug));
  const matchCount = `${found.length} ${found.length === 1 ? "match" : "matches"}`;

  return (
    <section className={styles.hero}>
      <div className={styles.layout}>
        <div className={styles.copy}>
          <h1>
            FPS gear research without the <span>rabbit hole.</span>
          </h1>
          <p>
            {data.total} mousepads, sorted by how they feel. Tell us how you play and we’ll pull yours from the stack.
          </p>
          <Form action="/mousepads/finder#matches" className={styles.form}>
            <fieldset>
              <legend>How should it feel?</legend>
              <div className={styles.feels}>
                {data.feels.map(({ value, label }) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name="feel"
                      value={value}
                      checked={choice.feel === value}
                      onChange={() => setChoice({ ...choice, feel: value })}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className={styles.selects}>
              <FormSelect
                label="Main game"
                name="game"
                options={[{ value: "", label: "Any game" }, ...data.games]}
                defaultValue={choice.game}
                onValueChange={(game) => setChoice({ ...choice, game })}
                selectClassName={styles.select}
              />
              <FormSelect
                label="Budget"
                name="budget"
                options={budgetOptions}
                defaultValue={choice.budget}
                onValueChange={(budget) => setChoice({ ...choice, budget })}
                selectClassName={styles.select}
              />
            </div>
            <Button type="submit" className={styles.submit}>
              {found.length > 1 ? `See all ${matchCount}` : found.length ? "See the match" : "Open the pad finder"}
              <ArrowRight aria-hidden="true" />
            </Button>
          </Form>
          <p className={styles.proof}>
            No sponsored rankings. <Link href="/editorial-policy">See how we rate</Link>
          </p>
        </div>

        <div className={styles.stage}>
          {home ? (
            <p className={styles.count}>
              <strong>{home.pads.length}</strong> {home.label.join(" ").toLowerCase()} pads
            </p>
          ) : null}
          <div className={styles.scene}>
            <PadStacks stacks={stacks} found={found} match={match} />
            {match ? (
              <div className={styles.partLabels}>
                <p style={labelPosition("skates")}>
                  <strong>Mouse skates</strong>
                  <Link href="/accessories/mouse-skates">Find a pair</Link>
                </p>
                <p style={labelPosition("surface")}>
                  <strong>Surface</strong>
                  <span>{match.surface}</span>
                </p>
                <p style={labelPosition("base")}>
                  <strong>Base</strong>
                  <span>{match.base}</span>
                </p>
              </div>
            ) : null}
          </div>
          {match ? (
            <MatchCard match={match} />
          ) : (
            <div className={styles.card}>
              <p>No listed pad fits this budget. Try a higher one.</p>
            </div>
          )}
          <p role="status" className="sr-only">
            {match ? `${matchCount}. Top match: ${match.name}.` : "No matches for this budget."}
          </p>
        </div>
      </div>
    </section>
  );
}

function MatchCard({ match }: { match: HeroMatch }) {
  const facts = [
    match.price ? formatInr(match.price) : "Price not listed",
    match.thickness ? `${match.thickness} mm` : "",
    match.surface,
  ].filter(Boolean);
  const ratings = [
    ["Stopping power", match.stoppingPower],
    ["Aim control", match.control],
    ["Glide speed", match.speed],
  ] as const;

  return (
    <div className={styles.card}>
      <div className={styles.identity}>
        <p className={styles.eyebrow}>Top match</p>
        <h2>{match.name}</h2>
        <p>{facts.join(" · ")}</p>
      </div>
      <dl>
        {ratings.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <i aria-hidden="true">
                <b style={{ transform: `scaleX(${value / 10})` }} />
              </i>
              {value.toFixed(1)}
              <span className="sr-only"> out of 10</span>
            </dd>
          </div>
        ))}
      </dl>
      <Link href={`/mousepads/${match.slug}`}>
        <span>
          View pad<span className="sr-only">: {match.name}</span>
        </span>
        <ArrowRight aria-hidden="true" />
      </Link>
    </div>
  );
}
