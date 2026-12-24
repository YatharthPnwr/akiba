/**
 * Landing page copy. LANDING_COPY.md is the written version of this file, and
 * a test keeps the two in step.
 */
export const REPO_URL = "https://github.com/YatharthPnwr/akiba";

export const HERO = {
  /** The highlighted word is drawn with the marker. */
  headline: { before: "What", marked: "should", after: "your LLM bill be?" },
  subheadline:
    "Describe how you use AI models. We price it from the providers' own pages and cross out what you're overpaying.",
  cta: "Check my bill",
} as const;

export const HERO_TEXT = `${HERO.headline.before} ${HERO.headline.marked} ${HERO.headline.after}`;

export const FAQ = [
  {
    q: "How accurate is this?",
    a: "Today's cost is your numbers multiplied by the provider's public list price, so it is as accurate as the numbers you enter. The savings are estimates. They assume list prices, steady traffic and our model ratings, so try a cheaper model on your own prompts before you switch.",
  },
  {
    q: "Is my data stored?",
    a: "Your workload stays in this browser until you save a report or leave your email. If you describe your usage in words, that text goes to Groq to be read and we don't keep it. A saved report holds your line names and numbers, never your email or company, and anyone with the link can open it.",
  },
  {
    q: "Does AI work out the savings?",
    a: "No. AI only turns your description into form fields, and you check them before anything is priced. The maths is ordinary, tested code, and the same workload always gives the same answer.",
  },
  {
    q: "What if my bill is already fine?",
    a: "Then we say so. If we find less than $50 a month to save, we tell you to leave it alone and offer to let you know when a price change makes a difference.",
  },
  {
    q: "What does Meterline get out of it?",
    a: "Meterline sells committed-volume discounts on LLM usage. If your savings are large, we offer you a call. The 20% commit discount is always its own line on the receipt, so you can see your bill with and without it.",
  },
] as const;
