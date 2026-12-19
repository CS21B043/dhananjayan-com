---
title: "I benchmarked Anthropic's new verified language against C, Rust and Java, for $0"
date: 2026-12-19
summary: "Rattle proves your program memory-safe before it runs. Safe Rattle matched Rust within 1–6% on optimized matrix multiplication, and its overflow checks cost up to 11× on one loop. The machine code shows why."
medium: "https://dhananjayansudhakar.medium.com/i-benchmarked-anthropics-new-verified-language-against-c-rust-and-java-for-0-93c820c56191"
---

On December 17, Anthropic released **Rattle**, a Rust-like systems language built around proofs. Its README promises "end-to-end verification of general-purpose programs, all the way down to their executable's bytes running on the target processor". Memory safety comes by default, and contracts let you prove that a function does what its specification says.

It also comes with a wall. There is no binary to download. "Bootstrapping the compiler takes four to six hours on 12 cores with 32 GiB of memory", on x86-64 Linux only. I wanted to see whether it could be done for $0.

So I built it on GitHub's free runners, checked that the build is reproducible, and benchmarked it against C, Rust, Java and Python on two classic kernels. Everything below is public and anyone can repeat it: [github.com/CS21B043/rattle-bench](https://github.com/CS21B043/rattle-bench).

> Personal project. Not affiliated with Anthropic. Rattle's README describes it as a "research preview. Not maintained and not accepting contributions."

## Building a 4–6 hour compiler on a free runner

Public GitHub repositories get free Actions runners: 4 vCPUs, 16 GB of memory, and up to 6 hours per job. I wrote a workflow that runs Rattle's own bootstrap steps and saves its progress between jobs, so the build could continue across up to six chained runs if it needed to.

It needed only one. The compiler built in **239 minutes** on a 4-vCPU Intel Xeon with 15 GiB of memory, plus 24 GiB of swap as a safety net. The bootstrap builds the compiler five times, and its last two builds must match byte for byte. They did.

## The binary is reproducible

A prebuilt compiler is only worth something if you can check that it came from the source. In Rattle's issue tracker, people asked exactly that: if unrelated people bootstrap the same commit and get the same SHA-256, a community binary can be trusted.

[Decryptu](https://github.com/Decryptu/rattle-prebuilt) had published an independent build of the same commit a few hours before mine. I extracted their compiler and compared it with mine. **Byte-identical**: the same 111,869,920 bytes. After I posted the hash in [Rattle's issue tracker](https://github.com/anthropics/rattle/issues/13), more independent bootstraps reported the same one.

```
f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0  rattle
```

If you bootstrap commit 3237c1496 yourself, you should get that hash. The compiler is in the repository's release, with every upstream license and notice file.

## How I benchmarked it

Benchmarks are easy to get wrong, so these are the rules:

- **Same input, same answer.** Every language generates its input with the same simple random-number generator and prints a checksum. The run fails if any language disagrees.
- **Same machine.** All languages run in one job on one GitHub runner. The numbers below come from one run on an Intel Xeon Platinum 8573C with 4 vCPUs.
- **Warm up, then repeat.** Each program runs its work for at least a second untimed, then several timed runs. Three separate processes run each configuration, and I report the median of their best times.
- **Levels of effort.** Each language gets a naive version, a better loop order, and an "optimized" version that may use anything in its standard toolchain (intrinsics, threads, NumPy for Python), on one core and on all cores.

The Rattle programs use its **Rust dialect**: you write ordinary Rust-style code and Rattle proves it memory-safe without hand-written proofs. Like Rust, the dialect checks indices at run time. Unlike Rust's release builds, it also checks every addition, subtraction and multiplication for overflow. They were proved and compiled with upstream's own build rule at `-O3`, in about 10 minutes, standard library included.

## Results: Rattle vs Rust

Each configuration ran in three separate processes. Each cell gives the median of their best times, with the range in brackets, and the ratio compares those medians. Rust is its faster build. Levenshtein compares every pair of random DNA strings, each 100 to 500 letters long: 200 strings make 19,900 pairs.

| Kernel | Rattle | Rust | Rattle's time vs Rust's |
|---|---|---|---|
| Matrix multiplication, optimized, 1024×1024, 1 core | 49.3 ms (48.6–49.4) | 47.0 ms (46.6–47.5) | 1.05× |
| Matrix multiplication, optimized, 2048×2048, 4 vCPUs | 187 ms (186–192) | 185 ms (184–186) | 1.01× |
| Levenshtein, bit-parallel, 19,900 pairs, 1 core | 72.8 ms (72.8–72.8) | 62.8 ms (62.6–62.9) | 1.16× |
| Levenshtein, bit-parallel, 499,500 pairs, 4 vCPUs | 781 ms (778–782) | 647 ms (646–650) | 1.21× |
| Levenshtein, naive DP, 19,900 pairs, 1 core | 5.28 s (5.25–5.28) | 4.95 s (4.95–4.96) | 1.07× |
| Levenshtein, two-row DP, 19,900 pairs, 1 core | 4.68 s (4.68–4.70) | 2.02 s (2.02–2.02) | 2.32× |
| Matrix multiplication, naive, 256×256, 1 core | 17.5 ms (17.5–17.5) | 13.9 ms (13.9–14.0) | 1.25× |
| Matrix multiplication, reordered, 256×256, 1 core | 19.4 ms (19.4–19.5) | 2.32 ms (2.32–2.36) | 8.4× |

The optimized matrix multiplication is safe Rattle, with no `unsafe`: B packed into strips of 16 columns, a 4×16 block of the result held in eight 8-lane vectors (`Simd<i32, 8>`), and the rows split over threads with `thread::join`. It ran within 1–6% of Rust's hand-written AVX2 intrinsics at every size from 256 to 2048, on one core or four.

It didn't start there. My first version took 2.4–3× Rust's time. A profile showed why: I had kept the eight vectors in an array, and the compiler kept that array in memory, so every step loaded and stored all eight. Eight separate variables kept them in registers. Rattle's prover also rejected my first threaded version, a loop that hands each thread its slice of the matrix ("no proof can be generated yet for a use of a value after one of its lifetimes has ended"), so I split the rows recursively with `thread::join`, as upstream's own example does.

## The 8.4× loss is overflow checks

The reordered matrix multiplication is the one big loss, so I measured it from both sides. Rattle's `-wrapping` variant is the same loop with wrapping arithmetic, as in Rust's release builds. The Rust build with `-C overflow-checks=on` goes the other way, so this table uses Rust's default build, whose times can differ slightly from the faster build in the table above. One core:

| Kernel | Rattle | Rattle, wrapping | Rust (default) | Rust, overflow checks on |
|---|---|---|---|---|
| Reordered, 256×256 | 19.4 ms | 1.75 ms | 2.88 ms | 13.3 ms |
| Reordered, 1024×1024 | 1,233 ms | 127 ms | 205 ms | 826 ms |

Without its overflow checks, Rattle's loop ran 10–11× faster, and faster than either Rust build. With the same checks turned on, Rust's ran 4–4.6× slower. The machine code shows why. With its checks, Rattle's inner loop handles one number at a time:

```
imul   esi, ebx           ; multiply
jo     <overflow panic>
add    esi, [rdi+rax*4]   ; add to C
jo     <overflow panic>
```

With wrapping arithmetic, the same loop handles 32 numbers per pass, in AVX2 vector instructions (`vpmulld`, `vpaddd`). Rust with overflow checks turns into the same scalar pattern as Rattle's, so this isn't a Rattle quirk: a check that has to panic at the exact element that overflows keeps the loop from being vectorized. Wrapping Rattle beat Rust's default build because Rattle targets AVX2 while default Rust targets the SSE2 baseline.

In the textbook Levenshtein the checks cost Rattle 1.6–1.7×. Without them its naive version beat Rust's, but its two-row version still took 1.33× Rust's time:

| Kernel | Rattle | Rattle, wrapping | Rust (default) | Rust, overflow checks on |
|---|---|---|---|---|
| Two-row DP, 19,900 pairs | 4.68 s | 2.70 s | 2.03 s | 2.37 s |
| Naive DP, 19,900 pairs | 5.28 s | 3.30 s | 4.95 s | 4.91 s |

In plain Rattle, as opposed to the Rust dialect, overflow is something you prove at compile time, not a run-time check, according to upstream's guide. These benchmarks don't measure that.

## Rattle's speed varied by CPU

An earlier run landed on an AMD EPYC 9V74. The same Levenshtein program, built from the same source with the same compiler, took 1.12× Rust's time there for the two-row version, and 2.32× on the Intel runner above. Rust's own times were steady. The checked reordered loop also changed with code layout: in an earlier, smaller build of the program, its index checks sat outside the inner loop, and it ran in about half the time. Another Rattle user reports layout effects at `-O3` in [issue #112](https://github.com/anthropics/rattle/issues/112).

## What each level of effort buys

![Line chart of matrix multiplication speed for C, Rust, Java, NumPy, Python and Rattle across four levels of optimization, on a log scale](/blog/rattle-benchmarks/matmul-levels.png)

Billions of multiply-adds per second, 256×256 matrices:

| Language | Naive | Reordered | Optimized, 1 core | Optimized, 4 vCPUs |
|---|---|---|---|---|
| C | 1.13 | 13.6 | 25.5 | 41.3 |
| Rust | 1.20 | 7.2 | 25.3 | 40.8 |
| Rattle | 0.96 | 0.87 | 24.0 | 39.5 |
| Java | 1.04 | 2.5 | 18.2 | 33.5 |
| NumPy | 1.14 | – | 21.1 | 23.9 |

Three things stood out:

- **Optimized C, Rust and Rattle are close.** C and Rust are within 1%, and safe Rattle with portable SIMD is within 6% of them at this size.
- **Rust's bounds checks are cheap until they aren't.** In the reordered loop they cost nothing measurable in a default build, but 1.7× with CPU-specific flags. Proving indices safe ahead of time, which is what Rattle is built for, is exactly what would remove that cost.
- **The loop order mattered more than the language.** In C, going from the naive loop order to the cache-friendly one was a 12× speedup from swapping two loops.

## The race

<video src="/blog/rattle-benchmarks/levenshtein-race.mp4" poster="/blog/rattle-benchmarks/levenshtein-race-poster.jpg" controls muted playsinline preload="metadata" width="1080" height="1350" aria-label="Animated race of Levenshtein distance: Rattle against C, Rust, Java and Python, in three acts"></video>

The video races a smaller Levenshtein workload: every pair of 20 DNA strings, 190 pairs, again 100 to 500 letters each. It's smaller because textbook CPython takes 2.3 seconds even on this set, and at the 19,900-pair set it would take about four and a half minutes per run, extrapolating by the number of table cells to fill (116 times as many, since the strings differ in length).

It has three acts. With the textbook algorithm on one core, C finishes in 13.8 ms, Rust in 17.2 ms, Java in 30.9 ms and Rattle in 40.0 ms (2.3× Rust's time, on this Intel CPU). With the bit-parallel algorithm on one core, Rust takes 0.54 ms, C 0.55 ms, Rattle 0.63 ms (within 16%) and Java 0.91 ms. On all four vCPUs, C takes 0.32 ms, Rust 0.33 ms, Rattle 0.40 ms (within 21%) and Java 0.49 ms.

CPython is in the data too: a better algorithm made it 68× faster on one core, though it still finished last. These numbers are for CPython, the standard interpreter.

## What this does and doesn't show

- It's **one run on one machine type**: a 4-vCPU GitHub runner with an Intel Xeon. Rattle's scalar code varied a lot by CPU, so other machines will give other numbers. The method and code are the point. Run them on yours.
- Rattle is a **research preview**, released on 17 December. These are first measurements, not a verdict.
- The Rattle programs are in the **Rust dialect, with run-time checks on**. Plain Rattle can prove those checks unnecessary, which these programs don't use.

## Repeat it

Fork [rattle-bench](https://github.com/CS21B043/rattle-bench) and run the **Benchmark all** workflow from the Actions tab. It downloads the compiler, proves and builds the Rattle programs, and runs every language on one free runner, in about two and a half hours. The **Build Rattle** workflow rebuilds the compiler itself, if you'd rather not trust my binary. If you get a different hash or different numbers, open an issue: that's the most useful thing you can do with it.

To build your own Rattle programs in CI, [setup-rattle](https://github.com/CS21B043/setup-rattle) installs the same compiler after checking its hash.
