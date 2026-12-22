---
title: "My first open-source contribution, step by step: how I got a pull request merged in a project I'd never touched"
date: 2026-12-22
summary: "A real walkthrough for anyone who wants to start contributing to open source: picking the change, learning how a project says yes and no, running the project for real, and writing a pull request a maintainer can merge. My first one was merged the next day."
medium: "https://dhananjayansudhakar.medium.com/my-first-open-source-contribution-step-by-step-how-i-got-a-pull-request-merged-in-a-project-id-3fed67e7b8fc"
---

"Start contributing to open source" is common advice. What to actually do on day one is less clear. This is the exact path I took for my first contribution: a new on-device speech model for [OpenWhispr](https://github.com/OpenWhispr/openwhispr)'s iPhone app. A maintainer merged it the day after I opened it.

Every step below is something I did, with the commands I used. You can follow the same steps on almost any project on GitHub.

> Personal contribution. Not affiliated with OpenWhispr.

## 1. Start with a project you already use

OpenWhispr is an open-source dictation app: press a key, speak, and the text appears where you are typing. I use it on my Mac, so I already knew what it does and what good looks like.

That matters more than the project's size or fame. When you use something, you notice what's missing, and you can tell whether your change actually works.

## 2. Pick a gap that is small, useful and checkable

The iPhone app offers on-device models, so your audio never leaves the phone. All of the fast ones were big:

| Model | Size on the phone | Languages |
|---|---|---|
| OpenWhispr Ribbon 1 | ~635 MB | English + 24 European |
| Parakeet v3 | ~461 MB | 25 European |
| Parakeet v2 | ~443 MB | English |
| Whisper base | ~142 MB | ~99 |

NVIDIA publishes a smaller one, [Parakeet TDT-CTC 110M](https://huggingface.co/nvidia/parakeet-tdt_ctc-110m) (CC-BY-4.0). A Core ML build of it is about **217 MB**, and the speech library the app uses, [FluidAudio](https://github.com/FluidInference/FluidAudio), already supported it.

That made it a good first change: one clear gap, a clear "done" (the model downloads and transcribes), and no need to redesign anything.

Before going further, check nobody else is on it:

```
gh search issues --repo OpenWhispr/openwhispr "110m"
gh search prs --repo OpenWhispr/openwhispr "parakeet small"
```

Nothing came up.

## 3. Learn how the project says yes, and how it says no

The contribution guide tells you the rules. The project's history tells you what actually gets merged. I looked at the last thousand or so pull requests from people outside the core team:

- 82 came from people who had opened exactly one pull request. **24 of those were merged.**
- 13 of the 24 linked no issue at all. Most of the rest opened an issue minutes before the pull request. **Nobody waited for permission.**

The closed ones taught me more. One newcomer had added a model hosted on a personal Hugging Face account. The maintainer closed it: the app only downloads models from publishers it has verified, and lists them in a file. The model I wanted came from FluidInference, the same publisher as the app's existing Parakeet models. Without that check, I could have spent days on a pull request that was never going to be accepted.

To do this yourself, read a few recent merged and closed pull requests from first-time contributors:

```
gh pr list --repo OWNER/REPO --state closed --limit 100
```

## 4. Measure before you build

Before writing any code, I checked that the model was worth adding. FluidAudio has a command-line benchmark, so I ran it on my M4 Mac over the full LibriSpeech test sets:

| | test-clean WER | test-other WER | Size |
|---|---|---|---|
| Parakeet TDT-CTC 110M | 2.68% | 5.48% | 217 MB |
| Kirinki-110M (a fine-tune) | 2.81% | 5.77% | 73 MB |

A post about Kirinki-110M is what got me looking. On this test, the base model was a little more accurate, and it came from a publisher the app already trusts, so that's what I contributed. These numbers also went straight into the issue, so the maintainers didn't have to take my word for it.

## 5. Copy the last change that looks like yours

You don't have to understand the whole codebase. Find the last time someone made a similar change, and follow it. The most recent model added to the app was Ribbon 1, so I read its pull request, then searched for every place an existing model's name appeared:

```
git grep -n "parakeet-v2"
```

That gave me the full list: the model catalog, the download screen, the routing that picks a model for your language, the keyboard extension, the license screen and the tests. My model was different in one real way (its encoder is fused into another file), so the loaders needed a new path. Everything else was following the pattern: 21 files, about 200 lines.

## 6. Run their checks exactly as CI does

The project's CI workflow file lists what it runs. I ran the same commands locally: type checking, linting, formatting, the test suite and the Swift tests for the keyboard.

Four tests failed. Before panicking, I ran them on the unchanged code. They failed there too (one needed files my partial checkout skipped; the others expected US date formatting). Knowing that, I could say so plainly in the pull request instead of leaving the maintainer to wonder.

## 7. Run the actual thing

This is the step that mattered most. Getting the app running took a few detours, which is normal for a first contribution: the newest Ruby broke CocoaPods, and an unsigned simulator build couldn't save anything. Each one took a search and a retry.

The model downloaded and loaded. Then the first transcription failed:

```
MultiArray shape (2 x 1 x 640) does not match the shape (1 x 1 x 640)
specified in the model description
```

The decoder keeps a small state with one slice per internal layer. The larger models have two layers, this one has one, and the app always created two. **More than 6,000 tests had passed**, because none of them ran the model. Sizing the state from the model fixed it. The app then transcribed three LibriSpeech recordings: two word for word, the third with "There's" for "there is".

![The on-device model list in OpenWhispr's iPhone app, with Parakeet 110M downloaded and Automatic using it](/blog/openwhispr-parakeet-110m/model-list.png)

If I had opened the pull request after step 6, it would have shipped a model that couldn't transcribe a sentence.

## 8. Write it so a maintainer can say yes quickly

Maintainers review a lot of pull requests. Make yours easy to trust. I opened an [issue](https://github.com/OpenWhispr/openwhispr/issues/3924) and a [pull request](https://github.com/OpenWhispr/openwhispr/pull/3925) that followed the project's template, with:

- **The problem**, in the user's terms: no small model for phones short on storage.
- **The evidence:** benchmark numbers, the exact commands I ran, and the transcriptions from the simulator.
- **What I could not test:** keyboard dictation on a physical iPhone, which needs a paid developer account to sign. Saying this plainly is better than letting a maintainer find out.
- **A screenshot**, because the template asks for one on UI changes.

## 9. Expect your pull request to be improved

A maintainer approved and merged it the next day, and pushed a commit of their own on top. It fixed things I had missed. The biggest: the app checks every model's download state in one combined call. On an older build that doesn't know the new model, that single check fails and takes the whole call with it, so every on-device model would have looked missing.

That isn't a failure. It's the most useful feedback you'll get, from someone who knows the codebase far better than you. Read their commit line by line.

Keyboard dictation with the new model hasn't been run on a physical iPhone. The maintainer noted one number to check there before it ships.

## The short version

1. Pick a project you use.
2. Pick one small, useful, checkable gap, and search that nobody has it.
3. Read merged *and* closed pull requests from newcomers.
4. Measure the value before you build.
5. Copy the last similar change; `git grep` an existing name to find every place to touch.
6. Run CI's commands locally, and check failures against the unchanged code.
7. Run the real thing. Tests passing is not the same as it working.
8. Write the pull request with evidence, and say what you didn't test.
9. Learn from the maintainer's changes.
