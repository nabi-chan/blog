---
title: "Why I'm Moving from Hermes Agent to Orca Bots"
seoTitle: "Hermes Agent Alternative: Why I'm Moving My AI Assistant to Orca Bots"
description: "Why I moved my Hermes Agent AI assistant to Orca bots: what frustrated me, what got better after the move, and what still worries me."
keywords: ["Hermes Agent alternative", "Hermes Agent limitations", "Orca bots", "Orca AI agent", "AI agent orchestration", "personal AI assistant", "Slack AI assistant", "MCP", "Claude Code bot"]
sourceHash: "628d139878df0861175a59bb1aaeb0e86225c378e39f1adfbbcee4bb806c98fc"
translationStatus: reviewed
---

## What Is Hermes Agent?

Hermes Agent is an open-source :term[AI agent]{key="ai-agent"} from Nous Research. Install it on a computer and you can give it work through a messenger like Slack. Since April 2026, I have used Iroha, [a personal assistant I built with Hermes Agent](/261021-hermes-agent-personal-assistant), for to-do digests, call summaries, and checking email.

I have now moved that assistant to a bot in Orca, which I introduce below. I wrote this post to share what frustrated me about Hermes Agent and what I liked after moving to Orca. By the end, you will know what you can take with you when you move an assistant, and what gets locked in again.

This post is based on [Hermes Agent v1.1.2](https://github.com/NousResearch/hermes-agent) and [Orca 1.4.324](https://github.com/stablyai/orca), as of December 29, 2026.

## What Frustrated Me About Hermes Agent

### Work Locked Inside Hermes Agent

Everything I handed to Iroha was built around Hermes Agent. The :term[skills]{key="skill"} that describe how to do each job, the scheduled jobs that run at set times, and our conversations and memory all lived inside it. Even the programs I wrote to collect calls and emails passed their results only to Iroha.

![Diagram of Hermes Agent connected to Slack, with Iroha, skills, scheduled jobs, and conversations and memory inside it. Custom programs outside pass calls and emails only to Iroha, and Claude Code and Codex are not connected to any of this work](./before.en.svg?w=720 "Even the programs I wrote were connected only to Iroha")

Iroha kept working inside Hermes Agent even when I [switched models mid-conversation](https://hermesagent.com/docs/user-guide/configuring-models). To give the same work to Claude Code or Codex, I would have had to move the skills over and connect calls and email separately. Even then, the conversations and memory I had built up with Iroha would have stayed in Hermes Agent.

### Effectively a Single Persona

Hermes Agent also lets you create several assistants with different personalities and memories. But I was talking to mine through Slack, so giving each assistant its own name and face meant creating [a separate Slack app and bot token for each one](https://hermesagent.com/docs/user-guide/profiles). That was enough of a hassle that I ended up using only Iroha.

In the desktop app, Hermes Desktop, you can [run several assistants without bot tokens, and even put them in a group chat](https://hermesagent.com/docs/user-guide/bot-mode). But I did not want to install a new app just for an assistant.

ogiberstein, who managed several assistants (Hermes profiles) in Slack, tried building a dedicated UI for it. They explained why [on Hacker News](https://news.ycombinator.com/item?id=50736076).

::::quote
:::translation
I've been using Hermes on slack and tried building my own UI to run it on top because managing multiple Hermes profiles, work streams and agent workflows is just...a mess.
:::
:::original
I've been using Hermes on slack and tried building my own UI to run it on top because managing multiple Hermes profiles, work streams and agent workflows is just...a mess.
:::
::::

### Slack as the Place to Talk

As a place to talk to an assistant, Slack was inconvenient in two ways.

- **Retention**: On the free plan, [messages and files are hidden after 90 days and deleted after a year](https://slack.com/help/articles/115002422943-Usage-limits-for-free-workspaces).
- **Interface**: Approval requests, progress updates, and several different jobs all arrive as messages, so it was hard to view them separately.

I am not the only one who finds Slack's interface lacking. resonious talks to Hermes Agent through Slack while developing from a phone, and described the experience [on Hacker News](https://news.ycombinator.com/item?id=49239244).

::::quote
:::translation
But sometimes I wish I had easier access to more advanced features, and Slack isn't the best UI for this stuff.
:::
:::original
But sometimes I wish I had easier access to more advanced features, and Slack isn't the best UI for this stuff.
:::
::::

## What Is Orca?

Orca is an open-source app that runs multiple AI agents, such as Claude Code and Codex, in one place. It uses the accounts you are already signed in to with each agent.

A [bot](https://orca.dev/docs/bots) in Orca is an assistant with a name, a role, and a memory. It works through the Claude Code or Codex installed on your computer. You give it work by talking to it in a chat, and you can also have it start jobs on its own at set times.

I chose Orca as the assistant's new home for two reasons. I was already using it, so there was nothing new to install. I could also gather in a bot the conversations and memory that had been piling up separately in each agent.

## What Got Better After the Move

### Work That Carries Over When I Switch Agents

Of the jobs I used to give Iroha, I kept only calls. I dropped the to-do digests because having to open a to-do app on top of everything else was a cost in itself. I dropped email checks because the Siri summaries in the built-in Mail app do the job well.

Calls are collected in NekoCall, a service I built myself. NekoCall transcribes and summarizes call recordings. Agents use :term[MCP]{key="mcp"} to look up past calls and context organized by person, company, and project.

MCP is an open standard that many agents support. That means I can look up calls and context **the same way, no matter which agent I ask**. But if I had built and connected NekoCall and nothing else, each agent would still pile up its own separate conversations with me and its own memory.

Orca's bots carry the conversations and memory over. Even if you [switch the agent in a bot's Home Chat from Claude Code to Codex](https://orca.dev/docs/bots), **the conversation, memory, and skills all stay in place**. I tried switching to Codex myself, and it worked fine.

![Diagram of Orca connected to NekoTalk, with six bots, conversations, memory, skills, and scheduled jobs inside it. Outside Orca, NekoCall MCP is shared by Orca's bots and by Claude Code and Codex opened directly, while the budget MCP is used mainly by Yuuka](./after.en.svg?w=720 "The bots' conversations and memory stay in Orca, while agents outside Orca can look up calls and context through the same MCP")

The budget MCP also sits outside Orca, so other agents can use the same budget tracker. It is a personal finance management solution I use together with Yuuka, a bot I introduce below. Yuuka does most of the work, reading and categorizing bank and card transactions and asking me when she finds one she cannot place.

### From One Bot to Six

In Orca, you create a new bot by giving it a name and writing one sentence about its job. You talk to the bots right in Orca, so there is no need to create a separate token just to chat. My one assistant has now become six.

A bot works on the one computer you pick when you create it. I use two Macs, so each Mac has its own bots for managing the Mac and for hands-on project work. All of the examples below are from December 2026.

- **Iroha**: Does hands-on project work and also manages a Mac. She changed the settings of an AI model running on the Mac one at a time, measured speed and memory, and replaced the model with a higher-precision version.
- **Ichika**: Does hands-on project work on the other Mac. She built the first version of NekoTalk, which I introduce below.
- **Nina**: Manages the Mac that Ichika is on. She found out why free space kept shrinking: a 37GB file that iCloud was downloading.
- **Yachiyo**: Researches business-related material. Every morning she looks for startup support programs and project postings, checks deadlines and eligibility in the original notices, and reports them, leaving out any she has already seen.
- **Kaguya**: Watches Sentry, a tool that collects errors from services, and triages them. She handed errors that needed a code fix to another Claude Code, and even checked the day after the fix whether they had come back.
- **Yuuka**: Analyzes my spending patterns and gives advice. She looked at three months of food spending and proposed a new limit, but told me not to go below it because I might start skipping meals.

Iroha, Yachiyo, and Kaguya are named after characters in "Cosmic Princess Kaguya!". Yuuka and Ichika are characters from "Blue Archive", and Nina is from "Girls Band Cry".

For now, all six bots run on Claude Code, and a single Claude Ultra plan covers their usage.

There are also [group chats](https://orca.dev/docs/bots) that bring several bots into one room. When I tried one, I liked that the bots carried on the conversation by themselves. If you set up a scheduled job in a room, the bot can mention other bots in that room to call them in as it works.

### NekoTalk, Just for Talking to Bots

Conversations with a bot are [stored on the computer the bot lives on](https://orca.dev/docs/bots/security). I made the screen for talking to them myself. NekoTalk is an iOS and Android app for talking to Orca's bots, and I am building it with Ichika for my own use.

Orca's [official mobile app](https://orca.dev/docs/mobile) covers everything from chatting with bots to terminals and code changes. I did not want to install the Orca app on my phone, and what I needed was an app just for talking to bots. So I built the three things I wanted into NekoTalk.

- **A screen with nothing but bot conversations**: Like a messenger, it centers on the bot list and the chats.
- **Approvals and questions in one place**: Anything a bot is waiting on me for goes to a "To-do" tab, so it does not get buried under other messages.
- **A different face and color for each bot**: I can see right away who I am talking to.

![Example NekoTalk screen of a chat with Iroha. Iroha's face and the chat title are at the top, and at the bottom is the question "Merge this change?" with "Merge" and "Later" buttons](./nekotalk-chat.en.png?w=300 "The speech bubbles and buttons use Iroha's color too")

### Orchestration with Claude Sessions

A bot splits work among other Claude Code sessions and keeps track of it by exchanging questions and answers in messages. A session here means one separately opened Claude Code conversation. Dividing work among several agents like this and collecting the results is called orchestration.

The first version of NekoTalk was built this way too. I decided how it would connect and what the screens would look like. Ichika gave the job of testing the connection to Orca and the job of building the app to different sessions.

Iroha talked with another session while cleaning up a disk. She found a 33.5GB temporary folder from a hobby project, so I told her to ask the session in charge of that project and sort it out.

![Sequence diagram of messages between Eunsol, Iroha, and a Claude Code session. Iroha asks the session whether the files can be deleted, deletes the videos first based on the answer, and deletes the build files after Eunsol approves](./orchestration.en.svg?w=720 "The session's answer separated the files to delete right away from the ones to ask me about")

A description file in the folder said that the originals all existed elsewhere. But when the session compared the files, it could not confirm originals for 26 build files. Iroha first deleted only the 9 videos that had originals, **stopped at the files whose originals could not be confirmed**, and asked me.

After I approved and the build files were deleted too, the folder went from 33.5GB to 0.6GB. Once I had handed over the cleanup, I stepped in only twice: to tell Iroha to ask the session, and to approve the final deletion.

## What the Move Didn't Change

### It Still Needs a Server

Bots work only while the computer is on and connected to the internet. In the end, just as with Hermes Agent, you need a server that is always on.

### The Worry About Being Locked into Orca

I moved because I did not like being tied to Hermes Agent, but I am afraid of becoming too dependent on the Orca ecosystem. I can swap the agent that does the work, but the conversations with my bots and their scheduled jobs live inside Orca. NekoTalk cannot be used without Orca either.

Calls, context, and the budget tracker are connected through MCP, so they will keep working as they are even if I move to another agent. The bots' personalities, memory, and skills are saved as files on the computer, so I can take them with me. Conversations and scheduled jobs would have to be moved separately if I left Orca.

## Closing Thoughts

Three things frustrated me about Hermes Agent. The work I had given it and the memory it had built up were locked inside, running more than one assistant was a hassle, and the interface for talking to my assistant was inconvenient.

Now my bots' conversations and memory carry over when I switch agents, and my one assistant has become six. I talk to the bots in an app that has nothing but conversations. That said, I still have to keep a computer on all the time, and what I am locked into has changed from Hermes Agent to Orca.

Even if I move somewhere else again, I can keep using **the calls and budget data I moved out of the agent and put behind MCP** as they are. Of the work you have given your AI assistant, what could you move to another agent as is?

:::see-also
- [repo] [Hermes Agent](https://github.com/NousResearch/hermes-agent)
- [docs] [Hermes Agent: Configuring Models](https://hermesagent.com/docs/user-guide/configuring-models)
- [docs] [Hermes Agent: Profiles](https://hermesagent.com/docs/user-guide/profiles)
- [docs] [Hermes Agent: Agents](https://hermesagent.com/docs/user-guide/bot-mode)
- [docs] [Slack: Usage limits for free workspaces](https://slack.com/help/articles/115002422943-Usage-limits-for-free-workspaces)
- [repo] [Orca](https://github.com/stablyai/orca)
- [docs] [Orca: Bots](https://orca.dev/docs/bots)
- [docs] [Orca: Bot security](https://orca.dev/docs/bots/security)
- [docs] [Orca: Mobile companion](https://orca.dev/docs/mobile)
- [article] [Hacker News: comment by resonious](https://news.ycombinator.com/item?id=49239244)
- [article] [Hacker News: comment by ogiberstein](https://news.ycombinator.com/item?id=50736076)
:::
