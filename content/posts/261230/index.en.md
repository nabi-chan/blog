---
title: "Getting the Most Out of Muse Glimmer 30B on a 64GB M1 Mac"
seoTitle: "Run Muse Glimmer 30B Locally on a 64GB Mac: oMLX Memory Guard, Quantization, Speed"
description: "What uses the memory when a 64GB Mac runs Muse Glimmer 30B for an agent? I break down a request oMLX rejected and list what to check, in order."
keywords: ["Muse Glimmer 1.5", "run Muse Glimmer 30B locally", "oMLX", "oMLX memory guard", "Prefill would require", "M1 Max 64GB local LLM", "local LLM memory usage Mac", "local LLM coding agent"]
sourceHash: "ba6b8e9332a6b0988c43b23a05b4e3702407866f1ecc0019106b54449e5ca9d9"
translationStatus: reviewed
---

## A Conversation That Stopped 0.14GB Short

Before dawn on December 29, 2026, a conversation with Muse Glimmer 1.5 30B running on my Mac Studio stopped partway through. The earlier conversation was still in the cache, so there were only 242 new tokens to read, but the model server, oMLX, rejected the request for lack of memory. The 29.79GB already in use plus this request's share came to 30.01GB, and the limit was 29.87GB, so it was 0.14GB short.

```text
Prefill would require ~30.01 GB peak
(current 29.79 GB + KV+SDPA 228.82 MB)
but the prefill limit is 29.87 GB
(dynamic ceiling 35.07 GB - hot cache 2.60 GB - safety margin 2.60 GB).
Close other apps to free RAM
(macOS and other apps leave oMLX 35.07 GB of the 58.88 GB static cap,
and oMLX itself uses 32.39 GB of that),
raise memory_guard_tier (safe → balanced → aggressive),
lower hot_cache_max_size, or reduce context length.
```

That day I raised `memory_guard_tier` from balanced to aggressive, sent the same conversation again, and it finished. Glimmer and a text-to-speech (TTS) model had been taking up 28.6GB since before the conversation started. What was added after that came to about 3GB, including the cache holding the conversation already read.

Reducing the context means losing the earlier conversation. So I look at unused models and other apps first, and leave reducing the context for later. The full order is in [What to Check When You Hit the Memory Limit](#what-to-check-when-you-hit-the-memory-limit).

Muse Glimmer 1.5 is a language model with about 29.6 billion parameters, [released by Meta on December 18, 2026](https://research.meta.ai/blog/muse-glimmer-1-5). I use it with the coding agent Pi and in my bot setup, for web research and coding. Some of my work, such as security and reverse engineering, needs an uncensored model, so I use the Uncensored variant, which has the refusals stripped out.

[oMLX](https://github.com/jundot/omlx) is an open-source server that runs language models on Apple silicon Macs. It exposes OpenAI- and Anthropic-compatible APIs, so an agent like Pi can call a model loaded on the Mac instead of a cloud model. I chose it to run models with [MLX](https://github.com/ml-explore/mlx), the machine learning framework Apple built for Apple silicon.

I wrote this post to share how I hit the memory limit while using a 30B model with an agent on a 64GB Mac. You will learn how to read the numbers in the error and in what order to free up memory. I also cover how much memory and time different quantization levels and context lengths take.

## My Setup

The numbers in this post come from the server log and the agent's session logs on December 29, 2026, in the setup below. I got them with the Uncensored variant, not Meta's official weights. Following oMLX's notation, 1GB is 1,024MB.

- **Machine**: Mac Studio (Apple M1 Max, 64GB of memory), macOS 27.4
- **Server**: oMLX 0.8.10.dev1 (a development version)
- **Model**: [Muse Glimmer 1.5 30B Uncensored](https://huggingface.co/OpenUncensored/Muse-Glimmer-1.5-30B-Uncensored), quantized to oQ5e. Quantization saves memory by storing the weights in fewer bits. Uncensored only changes the values of some weights, so its architecture and size are the same as the original.
- **Drafter**: DFlash-2, a model with about 2.8 billion parameters that Meta released alongside Glimmer. This small model drafts several next tokens, and Glimmer accepts only the ones that match, which speeds up generation. The method is called :term[speculative decoding]{key="speculative-decoding"}.
- **Client**: [Pi](https://pi.dev), a coding agent that runs in the terminal. I run it on a laptop, and it calls Glimmer through the oMLX API on the Mac Studio. I set the maximum context to 524,288 tokens.

## How the Request Came to Be Rejected

At the time, two models were pinned in oMLX: Glimmer, with its drafter attached, and a text-to-speech model. Pinning is a setting that keeps a model in memory even while it is not in use. The memory guard is a setting that decides how much memory oMLX may use, and the limit rises from safe to balanced to aggressive.

Pi sends the whole conversation again with every request, and oMLX takes the earlier part from its cache and reads only what was added. The hot cache is the part of this cache kept in memory, and whatever overflows goes to the SSD. What is read from the cache is also loaded into the memory the model uses, so the same conversation takes up memory twice while a request is being processed.

![Diagram of Pi on a laptop sending the conversation to oMLX on a Mac Studio. Inside the 64GB of memory, Glimmer with its drafter, a text-to-speech model, and the hot cache share space with macOS and other apps, and overflowing cache goes to the SSD](./structure.en.svg?w=720 "Two models and the hot cache share oMLX's limit, and that limit drops as other apps use more memory")

::::timeline
:::event{time="03:38" metric="aggressive → balanced"}
Memory guard lowered one tier

When an agent ran a test that had the model read 120,000 tokens, oMLX's memory grew to 38GB, about 8GB of which was the hot cache. I was worried that other apps would run short of memory, so I lowered the memory guard from aggressive to balanced.

I also cut the maximum hot cache size from 8GB to 4GB. That unloaded the models, and the server was restarted too. With both models loaded again, usage was 28.6GB.
:::
:::event{time="05:49" metric="20,786 tokens"}
Research on a web forum begins

I had Glimmer do some research through Pi. This first request had nothing in the cache, so the first token took 135 seconds.
:::
:::event{time="05:52~05:57" metric="45,921 tokens"}
The conversation grows over 15 requests

Three large tool outputs added 15,423 tokens. As the remaining memory shrank, oMLX read the prompt in smaller chunks.
:::
:::event{time="05:57:06" metric="0.14GB short"}
Request rejected

The request was 46,161 tokens long, and 45,919 of them were in the cache.
:::
:::event{time="05:58:31" metric="balanced → aggressive"}
Memory guard raised to aggressive

I undid the change I had made earlier that night.
:::
:::event{time="05:58:34" metric="46,530 tokens"}
Same conversation sent again and completed

I told the agent to try again, and it sent the next request. With 45,919 tokens taken from the cache, the first token took 5 seconds, and Glimmer finished the research with a 441-token answer.
:::
::::

The resent request was 369 tokens longer than the rejected one, yet it went through. The conversation had, if anything, grown, so the reason it went through lies in the limit.

## Breaking Down the Numbers in the Error

The values in the error fall into two groups: the memory required and the limit. :term[Prefill]{key="prefill"} is the step where the model reads the prompt before writing an answer, and oMLX compares the two before starting it.

| Item | Value (GB) | Meaning |
|---|---:|---|
| `current` | 29.79 | Already in use (excluding the hot cache) |
| `KV+SDPA` | 0.22 | What this request would add |
| `dynamic ceiling` | 35.07 | What oMLX can use (dynamic limit) |
| `hot cache` | 2.60 | 2.10 in use + 0.5 of headroom |
| `safety margin` | 2.60 | 8% of what remains after the hot cache |

The memory required is the sum of the first two rows, 30.01GB. The prefill limit, calculated from the last three rows, is 29.87GB. The earlier conversation, read from the hot cache into the model's memory, is already counted in `current`, so only 0.08GB was left for this request.

`KV+SDPA` is the computed results for the new tokens plus [an estimate of the working memory needed briefly while reading](https://github.com/jundot/omlx/blob/v0.8.10.dev1/omlx/scheduler.py). The results for 242 new tokens come to about 12MB at most, so nearly all of the 0.22GB was working memory. That is why this value can be large even when there is little new text to read.

That leaves two things to look at: what is in the 29.79GB already in use, and why the dynamic limit had dropped to 35.07GB on a 64GB Mac.

![Bars showing 64GB split into the 29.87GB prefill limit and the rest, the required 30.01GB split into two models, what was added afterward, and this request's share, and an enlarged view of the end that exceeds the limit by 0.14GB](./memory-budget.en.svg?w=720 "With just the two models loaded, usage was 28.6GB. The 1.2GB added afterward and this request's share pushed it 0.14GB over the limit")

## The 29.79GB Already in Use

Most of the 29.79GB was there before the conversation started. At 3:40 a.m., with only the two models loaded, usage was already 28.6GB, and it grew by 1.2GB after that.

### Weights and Quantization

The largest share is the model weights. oQ is oMLX's quantization method, which gives more bits to sensitive layers. The [oQ documentation](https://github.com/jundot/omlx/blob/v0.8.10.dev1/docs/oQ_Quantization.md) recommends oQ4 as the default and presents oQ5 as a step up in quality.

I had been using oQ4e and switched to oQ5e that day for better quality. The e at the end of the name means the rounding was done more precisely. The conversion took 72 minutes on this Mac, and I did not measure the difference in answer quality between the two levels.

| | oQ4e | oQ5e |
|---|---:|---:|
| Weight size (GB) | 19.1 | 22.1 |
| Memory including the drafter (GB) | 22.4–23.0 | 24.7–26.2 |
| Loading from an external SSD (seconds) | 26–33 | 35–37 |

The oQ5e weights are about 3GB larger. That is far more than the 0.14GB shortfall, so this request would have gone through had I stayed on oQ4e.

The drafter also uses about 3GB of memory. When I loaded oQ4e without the drafter, it took 19.6GB.

### KV Cache

The :term[KV cache]{key="kv-cache"}, which holds the computed results for tokens already read, grows as the conversation gets longer, but with Glimmer it grows by only 13KB per token. That is because, although each of the 52 layers keeps its own KV cache, 39 of them keep only the most recent 2,048 tokens and just 13 keep the whole conversation.

| Context | KV cache |
|---:|---:|
| 32,768 tokens | 0.5GB |
| 131,072 tokens | 1.7GB |
| 524,288 tokens | 6.6GB |

I calculated these from the [model configuration](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/main/config.json), assuming 16 bits per value. The rejected conversation was about 46,000 tokens, so the KV cache accounts for less than 0.7GB of the 1.2GB that was added. I could not tell from the log alone what the remaining 0.5GB or so was.

The conversation also builds up separately in the hot cache, which is not in the table above. The hot cache was 0.03GB at 3:40 a.m. and 2.1GB at the rejection, and the only other requests in between were one of 5,128 tokens and a few short ones. This share is not counted in `current`, but it lowers the limit instead. Counting both the KV cache and the hot cache, this conversation used more than 2GB of memory.

Everything added after the two models were loaded comes to about 3GB: 1.2GB in `current` and 2.1GB in the hot cache. That is about the same as the text-to-speech model alone, which I look at next.

### Pinned Models

The text-to-speech model, which had nothing to do with this conversation, was also taking up about 3GB. When memory runs short, oMLX frees unused buffers and unloads idle models on its own before rejecting a request. However, it [never considers pinned models for unloading](https://github.com/jundot/omlx/blob/v0.8.10.dev1/omlx/engine_pool.py).

The log just before the rejection records that 1.27GB of buffers was freed, along with "no idle model to evict", meaning there was no model to unload. Had the text-to-speech model not been pinned, oMLX would have unloaded it and accepted this request.

## Why the Limit Dropped to 35.07GB

oMLX's memory guard sets aside memory for macOS and other apps and uses the rest as its limit. You choose how much to set aside by picking a tier. The table below applies the values in the [oMLX 0.8.10.dev1 code](https://github.com/jundot/omlx/blob/v0.8.10.dev1/omlx/process_memory_enforcer.py) to a 64GB Mac.

| Tier | Set aside (GB) | From other apps | Static limit (GB) | Safety margin |
|---|---:|---:|---:|---:|
| safe | 12.8 | 0% | 51.2 | 10% |
| balanced (at the rejection) | 5.12 | 25% | 58.88 | 8% |
| aggressive | 1.5 | 50% | 62.5 | 3% |

The static limit (`static cap`) is 64GB minus the memory set aside, so it does not change. The dynamic limit is recalculated every second while a request is being processed, from what oMLX is using and the memory that can be freed, so it drops as other apps use more memory. The "From other apps" column is the portion of other apps' active memory that oMLX assumes can be freed by compression and adds to the limit.

In the custom tier, which is not in the table, you enter the limit directly in GB. In that case, the limit does not drop even if other apps use more memory.

oMLX uses the lower of the static and dynamic limits. At the moment of the rejection, the dynamic limit was nearly 24GB below the static one. That gap is the memory used by macOS and other apps that oMLX judged it could not take. The log does not record which app used how much.

The dynamic limit also moved between 34.8GB and 36.3GB during the conversation. That range is about ten times the 0.14GB shortfall.

One second after the rejection, it had risen to 35.6GB, which puts the prefill limit at 30.36GB, so the request might have gone through if I had simply sent it again without raising the tier. Even so, it would be likely to hit the limit again as the conversation went on.

Changing the tier moves the limit by more than this. Even if I change only the memory set aside and the safety margin to the aggressive values, the prefill limit at that same moment goes from 29.87GB to about 35GB.

> [!NOTE]
> If the error says `metal_cap ceiling` instead of `dynamic ceiling`, you have hit the limit on the memory macOS gives to the GPU. The default on this Mac is 51.8GB, and closing other apps or raising the tier does not increase it. In this case, the error tells you to raise `iogpu.wired_limit_mb`.

## What to Check When You Hit the Memory Limit

The steps below start with the ones that cost you the least. The only one I took right after the rejection was raising the memory guard tier (step 4), and I calculated the effect of the others from the numbers in this one error. If you are in a hurry, start with step 4, which takes effect right away without reloading a model.

The setting for step 2 is on the oMLX admin page (`/admin`) under [Settings] -> [Model Settings], and those for steps 4 and 5 are under "Resource Management" in [Settings] -> [Global Settings]. The error message points only to other apps, the memory guard tier, the hot cache, and the context. It does not tell you about pinned models.

![Bar chart comparing the 0.14GB shortfall with unpinning a model at about 3GB, raising the memory guard at 5GB or more, turning off the hot cache at 2.4GB, clearing the context at 2GB or more, removing the drafter at about 3GB, and lowering quantization at 2 to 3GB](./headroom.en.svg?w=720 "The gray text is what you give up. Every step with a bar creates far more than 0.14GB of headroom, but steps 5 and 6 clear the same hot cache, so their gains cannot be added together")

1. **Work out how much you are short.** Subtract the prefill limit from the memory required. Here it was 0.14GB. Take the steps below one at a time until you have that much headroom.
2. **Unpin models you are not using.** Here, the text-to-speech model alone was about 3GB. After you unpin a model, you have to wait for it to load again the next time you use it.
3. **Close apps that use a lot of memory.** This helps when `dynamic ceiling` is far below the static limit, and here the gap was nearly 24GB. You can find the heavy apps in the Memory tab of Activity Monitor.
4. **Raise the memory guard tier.** By this error's numbers, going from balanced to aggressive raises the limit by at least about 5GB. The trade-off is that more of other apps' memory gets compressed, which can slow those apps down.
5. **Shrink or turn off the hot cache.** The limit rises only if you set it below the `hot cache` value in the error, and here even turning it off completely would have raised the limit by only 2.4GB. Changing the size unloads every loaded model, so you have to load them again, and the more you cut, the more of the earlier conversation comes from the SSD instead of memory.
6. **Reduce the context.** First, have the agent keep only the lines it needs from command output. Here, three large tool outputs made up more than half of the tokens added after the first request. Clearing the whole conversation frees more than 2GB including the hot cache, but the agent loses what came before.
7. **Remove the drafter.** This frees about 3GB, but generation may slow down.
8. **Lower the quantization level.** Going from oQ5e to oQ4e frees 2–3GB. If you do not have a converted model ready, you have to convert one first, and it means giving up the oQ5e I chose for quality, so I put it last.

If the conversation is long, move step 6 up. Filling the context to 524,288 tokens takes 6.6GB for the KV cache alone.

## Prefill and Generation Speed

With a long context, the first read without a cache is also costly. On the evening of December 29, I loaded only oQ5e and the drafter, on a Mac that was also running other work, and measured each prompt length three times. I cut the answers off at 256 tokens, and only the first 149 tokens of each prompt came from the cache.

| Prompt (tokens) | First token (s) | Prefill (tokens/s) | Generation (tokens/s) |
|---:|---:|---:|---:|
| About 180 | 0.4 | - | 29.5–34.1 |
| About 1,130 | 6.5 | About 153 | 34.8–42.6 |
| About 16,500 | 105.7 | About 155 | 24.3–36.5 |
| About 32,870 | 218.4 | About 150 | 23.5–27.0 |

Prefill speed stays at around 150 tokens per second, so the time to first token grows in proportion to the prompt length. For 32,870 tokens, it is 3 minutes 38 seconds. Filling all 524,288 tokens would take nearly an hour just to read, even at the same speed.

In the test before dawn, reading 118,607 new tokens took more than 15 minutes. At about 128 tokens per second, that was slower than in the evening. The memory guard was at aggressive and other heavy work was running, with the Mac using 6.9GB of swap, so I cannot tell whether the length or the load was the cause.

When the cache hits, only the newly added part is read. In the rejected conversation too, every request after the first took 2 to 57 seconds to produce the first token, and the longest, 57 seconds, was a request where 7,703 tokens of tool output were added at once. Keeping only the lines you need from command output, as in step 6, shortens this time too.

![Graph of time to first token by prompt length. Without a cache, it grows in proportion to length, up to 218.4 seconds at 32,870 tokens, while requests served from the cache stay at 57 seconds or less even as they grow to 46,530 tokens](./first-token.en.svg?w=720 "Black dots were measured in the evening. The white and gray dots are from the conversation rejected before dawn. When the earlier part is in the cache, the answer starts sooner even with a longer prompt")

Measured as new tokens divided by time to first token, the first request of the rejected conversation ran at 154 tokens per second, close to what I measured in the evening. After that, requests with more than 1,000 new tokens managed only 99 to 138 tokens per second. The log shows that from then on oMLX was reading the prompt in smaller chunks because memory was short, so I suspect that is the reason.

Generation speed varied from run to run, so I give it as a range. I left two values out of the table because they do not reflect normal speed.

- **3.4 seconds to first token**: This was the first request right after loading the model, with a prompt of about 180 tokens.
- **Generation at 91.4 tokens per second**: This happened once at 1,130 tokens. oMLX found the continuation word for word in earlier text and proposed it, and 237 of the 256 tokens matched.

## What I Changed and What Remains

This request was squeezed between the 28.6GB the two models had already taken and a limit that other apps had pushed down to 35.07GB. Before dawn, I raised the memory guard tier to increase the limit. Later that morning, I unpinned the models so that they free their memory when not in use. Steps 2 and 4 are already done, so if I hit the limit again, other apps and the hot cache are next.

As of December 29, 2026, my settings are as follows.

- **Model**: oQ5e with the DFlash-2 drafter. In my own use, oQ5e gives good answers, so I am keeping it.
- **Maximum context**: 524,288 tokens. I tend to use a lot of context, so I did not lower it.
- **Memory guard**: aggressive. Lowering it to balanced stopped my conversation, so I put it back and have kept it there. The hot cache is capped at 4GB.
- **Pinning**: Both Glimmer and the text-to-speech model are unpinned. A model is unloaded after 15 minutes without a request.

I unpinned them to free up memory for builds on the same Mac. The downside is that the first request after a model has been unloaded waits another 35 to 37 seconds for it to load again.

Two problems remain.

- **Sharing with other apps**: Even at aggressive, the limit drops again when other apps use memory. I also have not measured how much a build slows down when it runs alongside oMLX.
- **Server hang**: At 10:48 that same morning, oMLX stopped responding to requests, and I restarted the server. I did not find the cause.

:::see-also
- [article] [Muse Glimmer 1.5 announcement](https://research.meta.ai/blog/muse-glimmer-1-5)
- [docs] [Muse Glimmer 1.5 30B model card](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B)
- [docs] [Muse Glimmer 1.5 30B model configuration (config.json)](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/main/config.json)
- [docs] [Muse Glimmer 1.5 30B Uncensored model card](https://huggingface.co/OpenUncensored/Muse-Glimmer-1.5-30B-Uncensored)
- [repo] [oMLX](https://github.com/jundot/omlx)
- [repo] [MLX](https://github.com/ml-explore/mlx)
- [docs] [oMLX 0.8.10.dev1 release notes](https://github.com/jundot/omlx/releases/tag/v0.8.10.dev1)
- [docs] [oQ quantization documentation](https://github.com/jundot/omlx/blob/v0.8.10.dev1/docs/oQ_Quantization.md)
- [repo] [oMLX memory guard code (process_memory_enforcer.py)](https://github.com/jundot/omlx/blob/v0.8.10.dev1/omlx/process_memory_enforcer.py)
- [repo] [oMLX scheduler code (scheduler.py)](https://github.com/jundot/omlx/blob/v0.8.10.dev1/omlx/scheduler.py)
- [repo] [oMLX error message code (exceptions.py)](https://github.com/jundot/omlx/blob/v0.8.10.dev1/omlx/exceptions.py)
- [repo] [oMLX model management code (engine_pool.py)](https://github.com/jundot/omlx/blob/v0.8.10.dev1/omlx/engine_pool.py)
- [docs] [Pi](https://pi.dev)
:::
