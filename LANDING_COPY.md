# Landing page copy

The live page reads its copy from [`src/lib/copy.ts`](src/lib/copy.ts), and a test checks that this file matches it.

## Hero

**Headline (6 words):** What should your LLM bill be?

**Subheadline (11 words):** Tell us what you run. We cross out what you're overpaying.

The rest of the hero is pictures: the logos of the companies whose models we compare, and a receipt that prints today's model crossed out next to the cheaper one.

## Primary call to action

**Check my bill**

It sits inside the description box, so the first click is already the product. There's no "Get started" page and no sign-up in between. The secondary action is a plain link, "or fill in the form", for people who know their numbers.

## Social proof

> **Mocked. These are placeholders, not real customers or real quotes.** The brief allows mocked social proof if it's labelled. They aren't on the live page, because a visitor there couldn't tell they were made up.

- "[Placeholder] We were paying frontier prices to tag support tickets. Took a minute to find out." *Founding engineer, seed-stage support startup*
- "[Placeholder] I sent the link to our CEO instead of building a spreadsheet." *Head of engineering, 30-person SaaS company*
- "[Placeholder] It told us we were already efficient. That's why I believed the rest." *CTO, developer tools startup*

What the live page uses instead is proof anyone can check: a receipt with the arithmetic on it, and links to [every price with its source](PRICING_SOURCES.md) and [how each model is rated](MODEL_TIERS.md).

## FAQ

### How accurate is this?

Today's cost is your numbers multiplied by the provider's public list price, so it is as accurate as the numbers you enter. The savings are estimates. They assume list prices, steady traffic and our model ratings, so try a cheaper model on your own prompts before you switch.

### Is my data stored?

Your workload stays in this browser until you save a report or leave your email. If you describe your usage in words, that text goes to Groq to be read and we don't keep it. A saved report holds your line names and numbers, never your email or company, and anyone with the link can open it.

### Does AI work out the savings?

No. AI only turns your description into form fields, and you check them before anything is priced. The maths is ordinary, tested code, and the same workload always gives the same answer.

### What if my bill is already fine?

Then we say so. If we find less than $50 a month to save, we tell you to leave it alone and offer to let you know when a price change makes a difference.

### What does Meterline get out of it?

Meterline sells committed-volume discounts on LLM usage. If your savings are large, we offer you a call. The 20% commit discount is always its own line on the receipt, so you can see your bill with and without it.
