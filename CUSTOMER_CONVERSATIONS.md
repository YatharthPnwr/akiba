# Customer conversations

Three people who build with LLMs answered the same ten questions on 24 December. A.S. and P.S. also ran their own project through Akiba.

I had planned calls. In the end they answered in writing, so I couldn't ask follow-up questions. Quotes are their exact words, and the full answers are in [USER_INTERVIEWS.md](USER_INTERVIEWS.md).

## 1. A.S.

| | |
| --- | --- |
| **Role** | Developer and final-year computer science student, building AI projects alone and with others |
| **Company stage** | Academic project, no paying users: a gym chatbot that recommends memberships and writes workout and diet plans |
| **Monthly LLM spend** | $0 on this project, which uses a free model through OpenRouter. Also pays for AI subscriptions, amount not given |

> "I don't actively track my monthly API requests or token consumption because my usage varies depending on the projects I am working on."

> "It did not recognize my existing model and substituted it with GPT-6.2 Sol, estimating a monthly cost of $0.90 despite my actual model being free."

> "Its recommendation to switch to Gemini Helium appeared inconsistent with its conclusion that switching was not worthwhile."

> "I appreciated that it displayed its assumptions before presenting pricing estimates and did not exaggerate potential savings."

**Most surprising:** Akiba made up a bill for someone who pays nothing. I had assumed that anyone with a workload has a price.

**What it changed:**

- When a bill is already fine, the receipt and the cards now keep today's model and say how little a change would save. Before, they crossed it out.
- When we don't price a model, the review step now says that a free or self-hosted one has nothing to save.
- The intake prompt now tells the AI that a chatbot isn't code generation, and that chat history sent again with each call is repeated input.

## 2. P.S.

| | |
| --- | --- |
| **Role** | Freelance developer, working alone |
| **Company stage** | Portfolio project, no paying users yet: it tests whether AI browser agents do real web tasks correctly and safely |
| **Monthly LLM spend** | About ₹2,200 across Gemini and Meta's API. This project is about $1 of that |

> "The number I trust least is the batch saving (-$0.73). It assumes that 100% of my workload can be delayed by 24 hours simply because the tests run nightly."

> "I manually entered 6,000 input tokens and 250 output tokens, but the tool labelled both figures as "our estimate" rather than distinguishing user-provided values from its own estimates."

> "Reliability is more important to me than saving a few rupees on API costs. Gemini has experienced high-demand errors that interrupted 10 of my 24 test attempts."

**Most surprising:** 10 of their 24 test runs were stopped by errors at the provider. Akiba compares price and quality, and says nothing about whether the model will answer at all.

**What it changed:**

- The engine no longer gives agents a batch saving, because each step waits for the one before it.
- Token counts that someone types are no longer marked as our estimates.
- The intake prompt now counts a long system prompt as repeated input.
- If the bill is fine but the model is rated below the quality bar, the card now says that "fine" is about the price only. P.S. saw both on one page and called it contradictory.

**Asked for, not built:** uptime and rate limits next to the price, Meta's models, rupee prices.

## 3. R.G.

| | |
| --- | --- |
| **Role** | Co-founder and CEO, in a team of two |
| **Company stage** | Beta pilot at two companies: a private knowledge base made from a company's documents and its people's experience, with an AI assistant on top. Nearly ten companies were on the waitlist in early November |
| **Monthly LLM spend** | ₹0. The product runs open-weight models locally through Ollama |

> "₹0 on AI APIs, because the product runs on local models."

> "We picked local models because company knowledge shouldn't go to a cloud provider without consent."

> "A new model has to handle structured output, contradiction checks and citations reliably, and keep data local."

**Most surprising:** price wasn't part of the choice. What decided it was who is allowed to see the data, so no saving would move this team to a cloud API. Akiba would have told them to switch to one.

**What it changed:**

- The review note that A.S. prompted covers this team as well: a model on your own machines has no bill to cut. Before, the note only said "pick the closest one", which would have priced a bill they don't have.
- It showed me who Akiba isn't for. If the data can't leave the building, a cheaper cloud model isn't an option.

R.G. answered eight of the ten questions and not the two about Akiba, so I don't know what they think of the tool itself.

**Not built:** a "my data can't leave my machines" choice.

## What I heard more than once

- **Both people who tried it caught the same two faults:** the page contradicted itself about a bill that was already fine, and it showed 0% repeated input after they had described some. I worked on both the same evening.
- **Nobody would switch for price alone.** A.S. would first test for unsafe weight-loss goals, P.S. wants proof that an agent finishes its tasks, and R.G. needs the data to stay local.
- **Nobody had a full usage number ready.** All three would look it up in a dashboard or a log.
- **A.S. and P.S. both asked for** usage import, rupee prices and more models.

## My guesses, after three answers

| Guess | What I heard |
| --- | --- |
| People can describe their usage but don't know their token counts | Mostly held. P.S. did know the counts for one project |
| The fear is worse answers, not the work of switching | Held for all three. A side-by-side answer check is what I'd build next |
| A very large saving makes people suspicious | Not tested. None of the three has a large bill |
| The person who opens the report can change the model | Not tested. These three choose their own models, and I haven't asked a bigger team |

## What these three can't tell me

I know all three, so they may have been kinder than strangers. Only P.S. pays an API bill every month, and none of them spends the $1,000 a month that would interest Meterline. They taught me a lot about trust, and nothing about whether a large team would book a call.

## Who didn't answer

I also reached out to the CEO of NetWeb: a first message on 18 December, then written questions on the 20th. No reply came before the deadline, so nothing here is from them. I asked only two people on the first day and should have asked ten.
