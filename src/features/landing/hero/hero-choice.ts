/** What the hero's form asks, in the finder's own query values. */
export type HeroChoice = { feel: string; game: string; budget: string };

export const heroBudgets = ["", "3000", "6000", "10000"] as const;

export const defaultHeroChoice: HeroChoice = {
  feel: "control",
  game: "valorant",
  budget: "6000",
};

export function heroChoiceKey({ feel, game, budget }: HeroChoice) {
  return `${feel}|${game}|${budget}`;
}
