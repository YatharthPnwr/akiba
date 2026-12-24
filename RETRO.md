# Retro

## 1. The hardest bug

**Tests that couldn't fail.** On day 4 I added property tests to the cost engine. Each one makes 1,000 random workloads and checks a rule, and the most important rule is that the savings from each step add up exactly to the total. All five passed the first time.

Before trusting them, Claude Code and I broke the engine on purpose, by adding one cent of fake saving to every step, to see the tests catch it. The report still said "5 passed". The only sign of trouble was an "unhandled rejection" further down the output.

That message was the clue. The rule was failing, but only after the test had already been marked as passed, so I suspected the test runner wasn't waiting for the check to finish. That was it: in fast-check 5, `fc.assert` returns a promise, and we were calling it without `await`. We made each test `async`, awaited the check, ran it against the broken engine again, and it failed as it should.

Then we removed the fake cent and one test still failed. This one was a real bug. If every request in a workload was marked easy, routing sent 100% of them to the small model but kept an empty 0% slice on the big one, and told the user to "keep the rest" on a model that got nothing. The cost was right, so nobody would have noticed it by looking at totals. Now the whole line moves to the small model and the message says so.

What I took from it: a test I've never seen fail hasn't proved anything. When a test matters, I break the code once to watch it catch me.

## 2. A decision I reversed

**The cache hit rate.** Prompt caching makes the repeated part of a prompt much cheaper, but only if the next request arrives before the cache expires. On day 2 I assumed a 90% hit rate for everyone and wrote in my build log that I didn't know how to handle people with few requests.

What changed my mind was working out the time between requests. A month has 43,200 minutes. Someone sending 1,000 requests a month sends one every 43 minutes, and Anthropic's cache lasts 5 minutes by default. Almost every request would miss. Anthropic also charges 25% extra to write to the cache, so for that person caching costs more than not caching. My 90% would have promised them a saving that doesn't exist.

A simple cut-off ("if the gap is under 5 minutes, caching works") had its own problem. 8,640 requests a month would get the full saving and 8,600 would get none. So the engine treats requests as arriving at random and uses 1 − e^(−lifetime ÷ gap), capped at 95%. At 1,000 requests a month that gives about 11% on Anthropic. At 50,000 it reaches the cap.

It costs something. There's now a cache lifetime for every provider, and three of the six don't publish one, so I had to assume it and say so in the dev log. But small users now get told "too few requests to keep the cache warm", which is true, and I'd rather show a smaller number I can defend.

## 3. How the intake prompt evolved

The prompt turns a sentence like "we run a support bot, 3,000 chats a day" into form fields. It went through three versions in one afternoon and two more on the last day, all tested on the live site.

**Version 1 gave a correct answer and still failed.** The model worked out 240,000 requests a month and matched the right model, but it listed `easyShare` among the fields it had estimated, and my schema didn't allow that there. Groq rejects the whole answer when one value is off. I allowed the field, and answers Groq rejects now get a second chance through my own validation.

**Version 2 broke on this input:**

> we use gpt4o mini for tagging arnd 10k tickets daily, prompts r short

The model took "short" literally and answered 20 input tokens and 5 output tokens per request. No real prompt is that small, because even a short one carries instructions. Input cost came out about ten times too low, which would have made a real bill look like nothing. Version 3 says that even a "short" prompt is never below 150 input tokens, and the same sentence now gives 200 in and 50 out.

The same round of tests found a second mistake. "500 queries an hour during work hours" became 360,000 a month, because the model multiplied by every hour in the month. The prompt now says to use 176 working hours, and the answer is 88,000.

**The worst one turned up on the last day.** "Every night we also summarise 5,000 sales calls" came back as 30 requests a month, one per night, so a job costing over $1,000 a month was priced at 26 cents. A similar sentence had worked two days earlier. The prompt now says to count every item, and because I no longer trust the prompt alone, the code flags any count that low.

The biggest change wasn't in the prompt. I stopped expecting it to be right every time. The model must leave a field empty if the text doesn't say, everything it estimates is highlighted, and nothing is priced until the visitor has checked it.

## 4. How I used AI tools

I used **Claude Code** for almost everything, and I'd rather say that plainly than play it down. It wrote most of the code and tests with me, one small piece at a time, and I ran it, questioned it and decided what went in. It read the pricing pages, tested the site in a browser and searched X for the go-to-market plan. On the last day it did the redesign and drafted the documents from my build log and dev log, including this one.

**What I didn't trust it with:**

- **Prices from a summary.** Its first read of the pricing pages said the minimum length for caching was "not stated" at Anthropic and OpenAI. The pages said 512 and 1,024 tokens. After that, every number had to come from quoted page text.
- **Keys and passwords.** I put those in Vercel myself.
- **Interviews.** It helped with the questions and sorted the answers into the two interview files. The answers are what people sent me, and it never wrote a quote.

**One time it was wrong and I caught it.** The original plan ran the steps in a fixed order and never routed a workload that had already moved to a cheaper model. On day 3 I asked why it couldn't do both. There was no good reason. Working through it also showed that switching to the cheapest model isn't always the best plan: it can move you to a provider with no suitable small model, and splitting traffic makes each cache colder. Now the engine prices four plans for every line and keeps the cheapest, including "change nothing".

## 5. Self-rating

- **Discipline: 6.** I committed on five days and wrote down every assumption as I made it, but I did no work on 23 December and left the redesign and most of these documents for the last day.
- **Code quality: 8.** The engine is a set of small typed functions checked against thousands of random workloads, and the price and tier documents are generated from the same data the code uses, but the interface has no automated tests.
- **Design sense: 7.** The receipt makes a dense calculation easy to read and worth sharing, but I only got to it on the last day, so there was no time to watch real people use it.
- **Problem-solving: 8.** I was stuck on the cache hit rate on day 2, came back the next day with the time between requests, and it changed the result for every small workload.
- **Product thinking: 7.** I put trust first by marking estimates, showing no price before you've checked them and telling small teams to stay put, but nobody else used it until the last evening, when two people caught the page contradicting itself.
