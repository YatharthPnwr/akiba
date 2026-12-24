# User interviews

The full answers behind [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md).

**Status: three people answered in writing on 24 December 2026.** Their words are copied as they sent them. Square brackets are mine: they replace names of people and products. I also cut two stray drafting notes from R.G.'s text.

## Outreach

| Date | What happened |
| --- | --- |
| 2026-12-18 | Asked two people who pay for LLM APIs for a conversation. One was the CEO of NetWeb |
| 2026-12-20 | Sent the NetWeb CEO my questions by text |
| 2026-12-23 | Still waiting for those answers |
| 2026-12-24 | No reply from NetWeb. Asked three developers I know, and all three answered. A.S. and P.S. also tried Akiba |

## The questions

1. What do you build? What's your role, how big is the team, and do you have paying users?
2. Which AI models does your product use, and for what?
3. Roughly how much do you pay for AI APIs a month?
4. How did you pick that model? Have you compared others since?
5. When did your AI bill last surprise you? What did you do?
6. Have you tried to cut it, with a cheaper model, caching or batch? What happened?
7. Without looking, how many requests or tokens do you use a month? Where would you check?
8. What would stop you switching to a cheaper model tomorrow?
9. (After trying Akiba on their own usage) What's confusing? Which number don't you believe?
10. What's missing before you'd use it? Who would you send the report to?

## A.S.

**1.** I'm a final-year BTech Computer Science and Engineering student working on multiple AI/ML projects, both independently and collaboratively. One of my recent projects is an AI-powered gym onboarding chatbot that recommends memberships and generates personalized workout and diet plans. Currently, it is an academic project and does not have any paying users.

**2.** I use NVIDIA Nemotron 3 Ultra through OpenRouter for my gym onboarding chatbot. It handles user interactions, membership recommendations, and personalized fitness plans. I also regularly use Claude and Gemini for software development, research, debugging, and architectural planning.

**3.** My gym chatbot currently incurs no API costs because it uses a free model through OpenRouter. However, I do spend money on AI subscriptions and use API-based services for experimentation and development across different projects.

**4.** My primary considerations were cost, response quality, ease of integration, and compatibility with LangChain. NVIDIA Nemotron was a suitable choice because of its free availability through OpenRouter. While I have experimented with different LLMs, I haven't conducted a systematic comparative benchmark specifically for this chatbot.

**5.** I haven't encountered an unexpectedly high API bill for this chatbot. However, I have faced rate-limit issues, particularly while using Gemini for my sepsis research project. To address this, I created detailed implementation plans and progress-tracking files that allowed another model to continue the development process without losing context.

**6.** Since my chatbot uses a free model, direct cost optimization hasn't been a priority. My focus has primarily been on reducing unnecessary requests and maintaining development continuity. Techniques such as prompt caching, batch processing, context compression, and model routing would be worth exploring when scaling to production.

**7.** I don't actively track my monthly API requests or token consumption because my usage varies depending on the projects I am working on. I would typically refer to OpenRouter's activity dashboard to obtain accurate usage statistics. Having a centralized platform that automatically consolidates these metrics would be useful.

**8.** I would consider switching if another model offered comparable accuracy, reliability, response speed, and reasoning capabilities at a significantly lower cost. My biggest concern would be compromising output quality and safety. For example, my fitness chatbot must identify potentially unsafe weight-loss goals. I would evaluate the alternative model against such critical test cases before switching.

**9.** Based on the analysis of my gym chatbot using Akiba, I found the concept useful, particularly its transparent presentation of estimated usage and potential savings. However, I identified several areas for improvement:

- It did not recognize my existing model and substituted it with GPT-6.2 Sol, estimating a monthly cost of $0.90 despite my actual model being free.
- It incorrectly categorized my chatbot as a code-generation application.
- It assumed 0% repeated input, even though my chatbot resends conversation history with each request.
- Its recommendation to switch to Gemini Helium appeared inconsistent with its conclusion that switching was not worthwhile.
- I appreciated that it displayed its assumptions before presenting pricing estimates and did not exaggerate potential savings.

Overall, the platform has potential, but the accuracy of model identification, workload classification, and usage estimation needs improvement for its recommendations to be reliable.

**10.** I would like Akiba to include broader model coverage, particularly free and paid models available through OpenRouter, automatic usage imports from API providers, pricing in Indian rupees, and more accurate workload classification. I would also appreciate recommendations that consider response quality, latency, context-window limitations, and rate limits alongside cost.

I would consider sharing it with my project teammates, mentors, and other developers working on LLM-based applications, particularly those managing recurring API expenses or planning to scale their applications into production.

## P.S.

**1.** I'm [name], a freelance developer working solo. My main project is [project], which tests whether AI browser agents can perform real-world web tasks correctly and safely. It runs an agent on a mock online store with 26 tasks, including broken pages and prompt-injection attacks. Instead of trusting the agent's "Done!" message, it verifies the actual results against the database. It's currently a portfolio project, so I don't have paying users yet.

**2.** I primarily use Google's Gemini 3.5 Flash-Lite for the browser agent in my nightly tests. I also use Meta's API and pay for access to its models for other AI development and experimentation. Both are paid API services that contribute to my monthly AI expenses.

**3.** I spend approximately ₹2,200 per month across Gemini and Meta's API. [Project] accounts for only a small portion of that expenditure, with its nightly runs estimated to cost around $1 per month at standard paid API rates.

**4.** I primarily selected Gemini based on its cost, availability, and suitability for browser-agent workflows. I wanted a model that could handle multi-step instructions without making the API costs too high. I also use Meta's models for other development tasks. However, I haven't conducted a comprehensive side-by-side benchmark comparing all the available models.

**5.** The surprise was actually the opposite of an unexpectedly high bill. My dashboard showed an estimated cost for every run, but Google's billing dashboard showed no corresponding charge. I investigated the API logs and Google's pricing documentation and realised that my dashboard was calculating costs using standard paid API rates, even though the actual billing was different.

**6.** Yes. I've implemented a hard cap of 30 requests per day to prevent unexpected API usage and keep costs under control. I also monitor token consumption and API usage through logs. I haven't experimented much with caching yet. Batch processing also isn't particularly suitable for [project] because browser-agent tasks involve sequential decisions, where each step depends on the previous one.

**7.** For [project], I estimate approximately 500 API requests and 3 million tokens per month. I would first check my own execution logs to understand usage, followed by Google AI Studio for Gemini-specific consumption. I don't have an exact consolidated usage figure across all my AI tools and providers.

**8.** Reliability is more important to me than saving a few rupees on API costs. Gemini has experienced high-demand errors that interrupted 10 of my 24 test attempts. I wouldn't switch simply because another model is cheaper. I'd need evidence that it can reliably complete multi-step browser tasks, handle prompt-injection attempts, and correctly ask for confirmation before performing sensitive actions such as placing an order.

**9.** Akiba understood my project description quite well, and its estimated monthly cost of $1.46 seemed reasonable. The "Already efficient" assessment also felt honest. However, I noticed a few inconsistencies:

- The number I trust least is the batch saving (-$0.73). It assumes that 100% of my workload can be delayed by 24 hours simply because the tests run nightly. However, individual browser-agent steps must execute sequentially, so batch processing isn't a practical optimisation for this workload.
- I manually entered 6,000 input tokens and 250 output tokens, but the tool labelled both figures as "our estimate" rather than distinguishing user-provided values from its own estimates.
- I mentioned having a long system prompt, but the tool assumed 0% repeated input, meaning it didn't account for potential prompt-caching savings.
- It labelled my model "unsuitable" for the task, while the final recommendation simultaneously described it as "Already efficient" with a tick. These assessments seem contradictory.

**10.** A few things would make Akiba considerably more useful:

- **Usage imports:** The ability to import actual API usage from execution logs or billing exports instead of manually entering token estimates.
- **Free and paid tier comparisons:** Show actual free-tier availability alongside paid pricing.
- **Reliability metrics:** Include API uptime, rate limits, latency, and error rates alongside pricing. For agentic workflows, reliability can matter more than the cheapest token price.
- **More providers:** Include Meta's API and its models, since I actively pay for and use them.
- **INR pricing:** Provide Indian rupee pricing alongside USD so developers in India can understand their actual expenses more easily.

I'd recommend it to independent developers, AI engineers, and small teams who regularly use multiple LLM APIs and want better visibility into their AI spending.

## R.G.

**1.** [Product] turns a company's documents and its people's experience into a private knowledge base with an AI assistant on top. I'm co-founder and CEO, and [name] is co-founder and CTO, so we're a team of two. App is working on beta pilot at 2 companies. We had a waitlist of nearly 10 companies in early November and are working toward a bet..

**2.** Local open-weight models through Ollama (Llama 3.1, Mistral or Qwen2.5) classify knowledge, detect contradictions, run interviews and write cited answers. faster-whisper is for transcription, and MiniLM or nomic-embed-text for embeddings.

**3.** ₹0 on AI APIs, because the product runs on local models.

**4.** We picked local models because company knowledge shouldn't go to a cloud provider without consent.

**5.** It hasn't, since we don't pay per call.

**6.** We haven't needed API caching or batch. We run jobs like ingestion in the background so slower hardware is acceptable.

**7.** I don't know offhand. I'd check our interaction logs 300Million on building [product].

**8.** Quality and privacy. A new model has to handle structured output, contradiction checks and citations reliably, and keep data local.

**9 and 10.** Not answered.

*My notes: R.G. named three possible models and didn't say which one is in use. "300Million" came without a unit, so I haven't used it anywhere.*

## The earlier list, sent on 20 December

These are the questions the NetWeb CEO received. None of them mention Akiba, because explaining it first would steer the answers.

1. What is your role, and roughly how big is the team?
2. What does your company use AI for?
3. Do you pay per use through an API, or through subscriptions like ChatGPT Plus? Roughly how much a month?
4. How do you decide which AI model or tool to use for a project?
5. Has the AI bill ever surprised you or felt too high? What happened?
6. Have you tried anything to bring the cost down, like a cheaper model or fewer calls?
7. If a free tool said you could save 40% by changing the model or its settings, would you trust it? What would make you trust it, or not?
8. What is the hardest or most annoying part of using AI in your business right now?
9. Can I quote your answers using your initials and your role?
