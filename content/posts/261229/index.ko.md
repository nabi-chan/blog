---
title: "Hermes Agent에서 Orca 봇으로 전환하는 이유"
seoTitle: "Hermes Agent에서 Orca 봇으로 전환하는 이유: 에이전트 종속, Slack의 한계, MCP"
description: "Hermes Agent로 만든 AI 비서를 왜 Orca의 봇으로 옮겼을까요? Hermes Agent를 쓰며 아쉬웠던 점과, 옮긴 뒤 좋아진 점과 남은 걱정을 공유합니다."
date: "2026-12-29 12:00"
categories: ["ai", "hermes-agent"]
series:
  key: personal-assistant
  order: 2
keywords: ["Hermes Agent 단점", "Hermes Agent 대안", "Orca 봇", "Orca AI 에이전트", "AI 에이전트 오케스트레이션", "AI 개인 비서", "Slack AI 비서", "MCP", "Claude Code 봇"]
draft: false
---

## Hermes Agent?

Hermes Agent는 Nous Research가 만든 오픈소스 :term[AI 에이전트]{key="ai-agent"}입니다. 컴퓨터에 설치해두면 Slack 같은 메신저로 대화하며 일을 시킬 수 있습니다. 저는 2026년 4월부터 [Hermes Agent로 만든 개인 비서](/261021-hermes-agent-personal-assistant) 이로하를 쓰면서 할 일 정리와 통화 요약, 메일 확인을 맡겼습니다.

이제 그 비서를 뒤에 소개할 Orca의 봇으로 옮겼습니다. 이 글은 Hermes Agent를 쓰며 아쉬웠던 점과, Orca로 옮긴 뒤 좋았던 점을 공유하려고 썼습니다. 다 읽으면 비서를 옮길 때 무엇을 그대로 가져가고 무엇이 다시 묶이는지 알게 됩니다.

이 글은 2026년 12월 29일, [Hermes Agent v1.1.2](https://github.com/NousResearch/hermes-agent)와 [Orca 1.4.324](https://github.com/stablyai/orca)를 기준으로 합니다.

## Hermes Agent에서 아쉬웠던 점

### Hermes Agent 안에 묶인 일

이로하에게 맡긴 일은 모두 Hermes Agent에 맞춰 만들었습니다. 일하는 방법을 적은 :term[스킬]{key="skill"}과 정해진 시각에 도는 예약 작업, 대화와 기억이 그 안에 있었습니다. 통화와 메일을 모으려고 직접 만든 프로그램도 결과를 이로하에게만 넘겼습니다.

![Slack과 이어진 Hermes Agent 안에 이로하와 스킬, 예약 작업, 대화와 기억이 있고, 바깥의 직접 만든 프로그램은 통화와 메일을 이로하에게만 넘기며, Claude Code와 Codex는 이 일들과 이어져 있지 않은 구조도](./before.svg?w=720 "직접 만든 프로그램도 이로하에게만 이어져 있었습니다")

이로하는 [대화 중에 모델을 바꿔도](https://hermesagent.com/docs/user-guide/configuring-models) 여전히 Hermes Agent 안에서 일했습니다. Claude Code나 Codex에 같은 일을 시키려면 스킬을 옮기고 통화와 메일을 따로 연결해야 했습니다. 그렇게 해도 이로하와 쌓은 대화와 기억은 Hermes Agent에 남습니다.

### 사실상 하나뿐인 페르소나

Hermes Agent에서도 성격과 기억이 다른 비서를 여럿 만들 수 있습니다. 그러나 저는 Slack으로 대화해서, 비서마다 이름과 얼굴을 따로 두려면 [Slack 앱과 봇 토큰도 하나씩](https://hermesagent.com/docs/user-guide/profiles) 만들어야 했습니다. 이 과정이 번거로워서 저는 결국 이로하 하나만 썼습니다.

데스크톱 앱인 Hermes Desktop에서는 [봇 토큰 없이도 비서를 여럿 두고 단체 채팅까지](https://hermesagent.com/docs/user-guide/bot-mode) 할 수 있습니다. 그러나 비서 때문에 앱을 새로 설치하고 싶지는 않았습니다.

ogiberstein은 Slack에서 여러 비서(Hermes 프로필)를 관리하다가 전용 화면을 직접 만들어봤습니다. 그 이유를 [Hacker News에 이렇게 적었습니다](https://news.ycombinator.com/item?id=50736076).

::::quote
:::translation
저는 Slack에서 Hermes를 쓰면서, 그 위에 얹을 UI를 직접 만들어보기도 했습니다. 여러 Hermes 프로필과 작업 흐름, 에이전트 워크플로를 관리하는 일이 그야말로... 엉망이기 때문입니다.
:::
:::original
I've been using Hermes on slack and tried building my own UI to run it on top because managing multiple Hermes profiles, work streams and agent workflows is just...a mess.
:::
::::

### Slack이라는 환경

비서와 대화하는 곳으로 쓰기에 Slack은 두 가지가 불편했습니다.

- **보관 기한**: 무료 플랜에서는 [90일이 지난 메시지와 파일이 숨겨지고, 1년이 지나면 삭제됩니다](https://slack.com/help/articles/115002422943-Usage-limits-for-free-workspaces).
- **화면**: 승인 요청, 진행 상황, 여러 작업이 모두 메시지로 올라와서 나눠 보기 어려웠습니다.

Slack의 화면을 아쉬워하는 사람은 또 있습니다. resonious는 휴대폰으로 개발하면서 Hermes Agent와 Slack으로 대화합니다. 그 경험을 [Hacker News에 이렇게 적었습니다](https://news.ycombinator.com/item?id=49239244).

::::quote
:::translation
그래도 가끔은 고급 기능을 더 쉽게 쓸 수 있으면 좋겠고, 이런 일에는 Slack이 가장 좋은 UI도 아닙니다.
:::
:::original
But sometimes I wish I had easier access to more advanced features, and Slack isn't the best UI for this stuff.
:::
::::

## Orca?

Orca는 Claude Code, Codex 같은 여러 AI 에이전트를 한곳에서 돌리는 오픈소스 앱입니다. 각 에이전트에 로그인해둔 계정을 그대로 씁니다.

Orca의 [봇](https://orca.dev/docs/bots)은 이름과 역할, 기억이 있는 비서입니다. 컴퓨터에 설치된 Claude Code나 Codex로 일합니다. 대화창에서 말로 일을 시키고, 정해진 시각에 스스로 일을 시작하게 해둘 수도 있습니다.

비서를 옮길 곳으로 Orca를 고른 이유는 두 가지입니다. 이미 쓰던 앱이라 새로 설치할 것이 없었습니다. 에이전트마다 따로 쌓이던 대화와 기억을 봇에 모아둘 수 있다는 점도 이유였습니다.

## 옮긴 뒤 좋아진 점

### 에이전트를 바꿔도 이어지는 일

이로하에게 맡기던 일은 통화만 남겼습니다. 할 일 정리는 할 일 앱을 또 열어보는 것이 비용이라 없앴습니다. 메일 확인은 기본 메일 앱의 Siri 요약이 잘해줘서 없앴습니다.

통화는 직접 만든 서비스 NekoCall에 모읍니다. NekoCall은 통화 녹음을 글로 옮기고 요약합니다. 에이전트는 :term[MCP]{key="mcp"}로 지난 통화와 사람·회사·프로젝트별 맥락을 찾습니다.

MCP는 여러 에이전트가 함께 지원하는 공개 규약입니다. 그래서 통화와 맥락은 **어느 에이전트에서 물어도 같은 방법으로** 찾을 수 있습니다. 그러나 NekoCall만 만들어 연결하면, 저와 나눈 대화와 기억은 여전히 에이전트마다 따로 쌓입니다.

대화와 기억은 Orca의 봇이 이어줍니다. 봇의 [기본 대화에서 Claude Code를 Codex로 바꿔도](https://orca.dev/docs/bots) **그동안의 대화와 기억, 스킬이 그대로 남습니다**. 저도 Codex로 바꿔봤는데 괜찮았습니다.

![NekoTalk과 이어진 Orca 안에 봇 여섯과 대화, 기억, 스킬, 예약 작업이 있고, Orca 밖의 NekoCall MCP를 Orca의 봇과 직접 연 Claude Code, Codex가 함께 쓰고 가계부 MCP는 유우카가 주로 쓰는 구조도](./after.svg?w=720 "봇의 대화와 기억은 Orca에 남고, 통화와 맥락은 Orca 밖의 에이전트도 같은 MCP로 찾습니다")

가계부 MCP도 Orca 밖에 있어서 다른 에이전트에서도 같은 가계부를 쓸 수 있습니다. 뒤에 소개할 봇 유우카와 함께 쓰는 개인 재무 관리 솔루션입니다. 유우카가 주로 계좌와 카드 내역을 읽고 분류하다가, 용도를 모르는 거래가 나오면 저에게 묻습니다.

### 여섯으로 늘어난 봇

Orca에서는 이름을 짓고 맡길 일을 한 문장으로 적으면 새 봇이 생깁니다. 만든 봇과는 Orca에서 바로 대화하므로, 대화하려고 토큰을 따로 만들지 않아도 됩니다. 하나였던 비서는 이제 여섯입니다.

봇은 만들 때 고른 컴퓨터 한 대에서 일합니다. 저는 Mac을 두 대 쓰고 있어서, Mac 관리와 프로젝트 실무를 맡은 봇이 Mac마다 따로 있습니다. 아래 사례는 모두 2026년 12월에 한 일입니다.

- **이로하**: 프로젝트 실무를 진행하고 Mac도 관리합니다. Mac에서 돌리는 AI 모델의 설정을 하나씩 바꿔가며 속도와 메모리를 재고, 더 정밀한 버전으로 교체했습니다.
- **이치카**: 다른 Mac에서 프로젝트 실무를 진행합니다. 뒤에 소개할 NekoTalk의 첫 버전을 만들었습니다.
- **니나**: 이치카가 있는 Mac을 관리합니다. 여유 공간이 자꾸 줄던 원인이 iCloud가 내려받던 37GB짜리 파일이라는 것을 찾아냈습니다.
- **야치요**: 사업과 관련된 자료를 조사합니다. 매일 아침 창업 관련 지원사업과 프로젝트 공고를 찾아 원문에서 마감과 자격을 확인하고, 이미 본 공고는 빼고 알려줍니다.
- **카구야**: 서비스의 오류를 모아주는 도구 Sentry를 보고 오류를 분류합니다. 코드를 고쳐야 하는 오류는 다른 Claude Code에 넘기고, 고친 다음 날 다시 났는지까지 확인했습니다.
- **유우카**: 소비 패턴을 분석해서 조언합니다. 석 달 치 식비를 보고 새 한도를 제안하면서, 끼니를 거를 수 있으니 그 아래로는 줄이지 말라고 했습니다.

이로하, 야치요, 카구야는 「초(超) 가구야 공주!」의 캐릭터에서 이름을 따왔습니다. 유우카와 이치카는 「블루 아카이브」, 니나는 「걸즈 밴드 크라이」의 캐릭터입니다.

지금은 봇 여섯이 모두 Claude Code로 일하고, 사용량은 Claude Ultra 요금제 하나로 감당하고 있습니다.

여러 봇을 한 방에 모으는 [단체 채팅방](https://orca.dev/docs/bots)도 있습니다. 써보니 봇들이 알아서 대화를 나누는 점이 편했습니다. 방에서 예약 작업을 맡겨두면, 봇이 일하는 중에 같은 방의 다른 봇을 멘션해 부를 수 있습니다.

### 봇과 대화만 하는 NekoTalk

봇과 나눈 대화는 [봇이 있는 컴퓨터에 저장](https://orca.dev/docs/bots/security)됩니다. 대화하는 화면은 직접 만들었습니다. NekoTalk은 Orca의 봇과 대화하는 iOS·Android 앱이고, 혼자 쓰려고 이치카와 함께 만들고 있습니다.

Orca의 [공식 모바일 앱](https://orca.dev/docs/mobile)은 봇과의 대화부터 터미널, 코드 변경 사항까지 다룹니다. 저는 휴대폰에 Orca 앱을 깔고 싶지 않았고, 봇과 이야기만 하는 앱이 필요했습니다. 그래서 NekoTalk을 만들면서 바라던 세 가지를 넣었습니다.

- **봇과의 대화만 있는 화면**: 메신저처럼 봇 목록과 대화가 중심입니다.
- **한곳에 모인 승인과 질문**: 봇이 답을 기다리는 일은 "할 일" 탭에 모여서, 다른 메시지에 묻히지 않습니다.
- **봇마다 다른 얼굴과 색**: 지금 누구와 이야기하는지 바로 보입니다.

![NekoTalk에서 이로하와 대화하는 예시 화면. 위에는 이로하의 얼굴과 대화 제목이, 아래에는 "이 변경을 병합할까?"라는 질문과 "병합하기", "나중에" 단추가 있습니다](./nekotalk-chat.png?w=300 "말풍선과 단추에도 이로하의 색을 썼습니다")

### Claude 세션과의 오케스트레이션

봇은 일을 다른 Claude Code 세션에 나눠 맡기고, 메시지로 묻고 답하며 챙깁니다. 세션은 따로 열어둔 Claude Code 대화 하나를 말합니다. 이렇게 여러 에이전트에게 일을 나눠 맡기고 결과를 모으는 것을 오케스트레이션이라고 부릅니다.

NekoTalk의 첫 버전도 이렇게 만들었습니다. 저는 연결 방식과 화면 시안을 정했습니다. 이치카는 Orca에 연결되는지 시험하는 일과 앱을 구현하는 일을 서로 다른 세션에 맡겼습니다.

이로하는 디스크를 정리하면서 다른 세션과 이야기했습니다. 취미 프로젝트의 임시 폴더 33.5GB가 나와서, 제가 그 프로젝트를 맡은 세션에 물어보고 해결하라고 했습니다.

![은솔, 이로하, Claude Code 세션이 메시지를 주고받는 순서도. 이로하가 세션에 지워도 되는지 묻고, 답을 받아 영상을 먼저 지운 뒤, 빌드 파일은 은솔의 승인을 받고 지웁니다](./orchestration.svg?w=720 "세션의 답에 따라 바로 지울 파일과 저에게 물어볼 파일이 나뉘었습니다")

폴더 설명서에는 원본이 모두 다른 곳에 있다고 적혀 있었습니다. 그러나 세션이 파일을 대조해보니 빌드 파일 26개는 원본을 확인할 수 없었습니다. 이로하는 원본이 있는 영상 9개만 먼저 지우고, **원본을 확인할 수 없는 파일 앞에서 멈추고** 저에게 물었습니다.

제가 승인한 뒤 빌드 파일까지 지우자 폴더는 33.5GB에서 0.6GB로 줄었습니다. 정리를 맡긴 뒤로 저는 세션에 물어보라고 할 때와 마지막 삭제를 승인할 때, 두 번만 끼어들었습니다.

## 옮겨도 남은 점

### 여전히 필요한 서버

봇은 컴퓨터가 켜져 있고 인터넷에 연결되어 있을 때만 일합니다. 결국 Hermes Agent를 쓸 때처럼 늘 켜두는 서버가 필요합니다.

### Orca에 묶일 걱정

Hermes Agent에 묶이는 것이 아쉬워서 옮겼지만, Orca 생태계에 너무 종속되는 것은 아닌지 무섭습니다. 일하는 에이전트는 바꿀 수 있어도, 봇과 나눈 대화와 예약 작업은 Orca 안에 있습니다. NekoTalk도 Orca가 없으면 쓸 수 없습니다.

통화와 맥락, 가계부는 MCP로 연결해두어서 다른 에이전트로 옮겨도 그대로 씁니다. 봇의 성격과 기억, 스킬은 컴퓨터에 파일로 저장되어 있어서 가져갈 수 있습니다. 대화와 예약 작업은 Orca를 떠날 때 따로 옮겨야 합니다.

## 글을 마치며

Hermes Agent에서 아쉬웠던 점은 세 가지였습니다. 맡긴 일과 기억이 그 안에 묶여 있었고, 비서를 여럿 두기 번거로웠고, 비서와 대화하는 화면이 불편했습니다.

이제 봇의 대화와 기억은 에이전트를 바꿔도 이어지고, 하나였던 비서는 여섯이 됐습니다. 봇과는 대화만 있는 앱에서 이야기합니다. 대신 컴퓨터를 늘 켜두는 일은 그대로이고, 묶이는 곳은 Hermes Agent에서 Orca로 바뀌었습니다.

다시 다른 곳으로 옮기더라도, **MCP로 꺼내둔 통화와 가계부**는 그대로 쓸 수 있습니다. 여러분이 AI 비서에게 맡긴 일 중에서, 다른 에이전트로 그대로 옮길 수 있는 것은 무엇인가요?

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
- [article] [Hacker News: resonious의 댓글](https://news.ycombinator.com/item?id=49239244)
- [article] [Hacker News: ogiberstein의 댓글](https://news.ycombinator.com/item?id=50736076)
:::
