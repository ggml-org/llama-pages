<!-- markdownlint-disable MD033 -->

# MoE cache (RAM + disk)

**llama.cpp can run a Mixture-of-Experts (MoE) model that does not fit in your RAM.** The experts that do not fit stay on the disk and are streamed in only when the router picks them, while a small cache on the GPU keeps the most used ones close. This landed recently and is easy to miss, because there is no flag for the disk part: turn on the MoE cache, and llama.cpp switches to disk streaming by itself when the model is too big for the memory.

## Why it works for MoE models

For each token, the router of an MoE model picks a few experts out of many, so only a small part of the weights is used at each step. The same experts also tend to come back from one token to the next. So a small cache of the "hot" experts serves most of the requests, and the rest can live in slower memory.

## The three tiers

The expert weights are spread over three tiers, from the fastest to the slowest. An expert moves up only when the router picks it and it is not already in a faster tier:

<figure class="not-prose my-8">
<div class="mx-auto max-w-2xl rounded-xl border border-border p-4 text-sm sm:p-5">
<div class="rounded-lg border border-sky-500/50 bg-sky-500/10 p-3 sm:p-4">
<div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
<div class="font-semibold text-foreground">VRAM <span class="font-normal text-muted-foreground">· MoE cache</span></div>
<div class="font-mono text-[0.7rem] text-muted-foreground">--moe-cache-mib N</div>
</div>
<div class="mt-1.5 text-muted-foreground">The experts used recently and often. The GPU runs the expert matmuls from here.</div>
<div class="mt-2.5 flex flex-wrap gap-1.5 text-xs">
<span class="rounded-md border border-sky-500/40 bg-background/60 px-2 py-0.5 text-foreground">hit: no transfer</span>
<span class="rounded-md border border-border bg-background/60 px-2 py-0.5 text-muted-foreground">full: a less used expert is evicted</span>
</div>
</div>
<div class="flex items-center gap-3 py-2 pl-6 text-xs text-muted-foreground">
<svg class="h-8 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" viewBox="0 0 16 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 30V3M3 8l5-5 5 5"/></svg>
<span><span class="font-medium text-foreground">miss: upload over PCIe</span>, full speed if the expert is pinned</span>
</div>
<div class="rounded-lg border border-emerald-500/50 bg-emerald-500/10 p-3 sm:p-4">
<div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
<div class="font-semibold text-foreground">RAM <span class="font-normal text-muted-foreground">· host experts</span></div>
<div class="font-mono text-[0.7rem] text-muted-foreground">-cmoe, -ncmoe N</div>
</div>
<div class="mt-1.5 text-muted-foreground">The experts kept on the host, memory-mapped from the model file, or pinned for fast uploads.</div>
<div class="mt-2.5 flex flex-wrap gap-1.5 text-xs">
<span class="rounded-md border border-border bg-background/60 px-2 py-0.5 text-muted-foreground">or the CPU computes the miss: <span class="font-mono text-[0.7rem] whitespace-nowrap">--moe-cache-cpu-share</span></span>
</div>
</div>
<div class="flex items-center gap-3 py-2 pl-6 text-xs text-muted-foreground">
<svg class="h-8 w-4 shrink-0 text-amber-600 dark:text-amber-400" viewBox="0 0 16 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 30V3M3 8l5-5 5 5"/></svg>
<span><span class="font-medium text-foreground">miss, not in RAM: direct I/O</span>, 8 threads into pinned buffers, uploaded as each read lands</span>
</div>
<div class="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 sm:p-4">
<div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
<div class="font-semibold text-foreground">Disk <span class="font-normal text-muted-foreground">· GGUF model file</span></div>
<div class="font-mono text-[0.7rem] text-muted-foreground">automatic</div>
</div>
<div class="mt-1.5 text-muted-foreground">The experts that do not fit in RAM. Streamed when the host experts are more than 1.2× the available memory.</div>
</div>
</div>
<figcaption class="mt-3 text-center text-sm text-muted-foreground">The non-expert weights (attention, shared layers, embeddings) are not part of this: they load as usual and stay on the GPU when they fit.</figcaption>
</figure>

For each MoE layer, once the router has picked the experts:

1. **Hit:** the expert is in the VRAM cache, the GPU uses it as is. No transfer.
2. **Miss, expert in pinned RAM:** it is uploaded to the cache right away, at the full speed of the PCIe link.
3. **Miss, expert on the disk:** it is read with direct I/O, then uploaded. A less used expert is evicted to make room.

The cache keeps the experts that are used both recently and often, so an expert that keeps coming back is not evicted by one that was used once.

## Turning on the MoE cache

Add `--moe-cache-fit`. For example, with Qwen 4:

```sh
llama serve -hf ggml-org/Qwen4-35B-A3B-GGUF:Q4_K_M --moe-cache-fit
```

This flag needs llama.cpp `b13435` or newer. On an older build, [set the cache by hand](#setting-the-cache-by-hand).

When the model loads, llama.cpp looks at the free memory and picks the settings for you:

- **The model fits in VRAM:** nothing to do, all the experts stay on the GPU and the cache is not used.
- **It does not fit:** the experts stay on the host, and the cache takes the VRAM that is left after the rest of the model, the context and a safety margin.

It also picks the batch sizes, since larger ones make prompt processing faster, and the load mode. Any argument that you give yourself is kept.

The log shows each choice and the reason for it, then a `same as:` line with the equivalent arguments. Copy them if you want to start from there and tune by hand.

### Setting the cache by hand

Keep the experts on the host with `-cmoe` (or `-ncmoe N` for the first N layers only), and give the cache a size in MiB:

```sh
llama serve -hf ggml-org/Qwen4-35B-A3B-GGUF:Q4_K_M -cmoe --moe-cache-mib 3000
```

| Flag                      | Default | What it does                                                                                             |
| ------------------------- | ------- | -------------------------------------------------------------------------------------------------------- |
| `--moe-cache-fit`         | off     | Pick the arguments that are not given, see above                                                         |
| `--moe-cache-mib N`       | `0`     | VRAM cache size in MiB (`0` = disabled). With several GPUs, it is split among them like the layers       |
| `--moe-cache-cpu-share F` | `0`     | Share (0 to 1) of the cache misses that the CPU computes from the host experts instead of uploading them |

A bigger cache gives a higher hit rate, so give it the VRAM that you can spare.

`--moe-cache-cpu-share` helps when the CPU reads the host experts faster than the GPU can upload them, for example with fast RAM, a PCIe 4 link, or experts that are not pinned. With pinned experts, the upload already runs at the full speed of the link, so the CPU share often does not help. `--moe-cache-fit` leaves it at 0, because the best value depends on the machine: see [Tuning the CPU share](#tuning-the-cpu-share).

For benchmarks on different machines, see the [MoE cache PR](https://github.com/ggml-org/llama.cpp/pull/29887) and its comments.

## Running a model larger than RAM

This is the disk tier. Nothing extra to set: start the model with the MoE cache as above. When the memory-mapped experts are **more than 1.2 times the available memory** (free RAM, or the container memory limit if lower), llama.cpp reads the missing experts straight from the disk with direct I/O and skips the OS page cache.

Why not let mmap do it? Through mmap, an expert that is not in RAM is read one page fault at a time, far below the speed of the disk, and faults from several threads wait on the same page cache lock. With direct I/O, 8 threads read the experts in 2 MiB pieces into a ring of 32 pinned buffers per GPU, and each buffer is uploaded as soon as its read is done. The disk and the upload run at the same time, instead of one after the other:

<figure class="not-prose my-8">
<div class="rounded-xl border border-border p-4 sm:p-5">
<div class="overflow-x-auto">
<div class="min-w-[38rem] space-y-6 font-mono text-[0.7rem] leading-none whitespace-nowrap">
<div>
<div class="mb-2 font-sans text-xs font-semibold text-muted-foreground">Read everything, then upload</div>
<div class="grid grid-cols-[6.5rem_repeat(7,minmax(0,1fr))] gap-x-1 gap-y-1.5">
<div class="self-center font-sans text-xs text-muted-foreground">Disk read</div>
<div class="rounded-md border border-amber-500/50 bg-amber-500/15 px-1.5 py-2 text-center" style="grid-column: 2 / 3">read e1</div>
<div class="rounded-md border border-amber-500/50 bg-amber-500/15 px-1.5 py-2 text-center" style="grid-column: 3 / 4">read e2</div>
<div class="rounded-md border border-amber-500/50 bg-amber-500/15 px-1.5 py-2 text-center" style="grid-column: 4 / 5">read e3</div>
<div class="self-center font-sans text-xs text-muted-foreground" style="grid-column: 1 / 2">Upload (H2D)</div>
<div class="rounded-md border border-sky-500/50 bg-sky-500/15 px-1.5 py-2 text-center" style="grid-column: 5 / 6">H2D e1</div>
<div class="rounded-md border border-sky-500/50 bg-sky-500/15 px-1.5 py-2 text-center" style="grid-column: 6 / 7">H2D e2</div>
<div class="rounded-md border border-sky-500/50 bg-sky-500/15 px-1.5 py-2 text-center" style="grid-column: 7 / 8">H2D e3</div>
<div class="self-center font-sans text-xs text-muted-foreground" style="grid-column: 1 / 2">GPU</div>
<div class="rounded-md border border-foreground/30 bg-foreground/10 px-1.5 py-2 text-center" style="grid-column: 8 / 9">matmul</div>
</div>
</div>
<div>
<div class="mb-2 font-sans text-xs font-semibold text-foreground">Pipelined (llama.cpp)</div>
<div class="grid grid-cols-[6.5rem_repeat(7,minmax(0,1fr))] gap-x-1 gap-y-1.5">
<div class="self-center font-sans text-xs text-muted-foreground">Disk read</div>
<div class="rounded-md border border-amber-500/50 bg-amber-500/15 px-1.5 py-2 text-center" style="grid-column: 2 / 3">read e1</div>
<div class="rounded-md border border-amber-500/50 bg-amber-500/15 px-1.5 py-2 text-center" style="grid-column: 3 / 4">read e2</div>
<div class="rounded-md border border-amber-500/50 bg-amber-500/15 px-1.5 py-2 text-center" style="grid-column: 4 / 5">read e3</div>
<div class="self-center font-sans text-xs text-muted-foreground" style="grid-column: 1 / 2">Upload (H2D)</div>
<div class="rounded-md border border-emerald-500/50 bg-emerald-500/15 px-1.5 py-2 text-center" style="grid-column: 2 / 3">H2D e4</div>
<div class="rounded-md border border-sky-500/50 bg-sky-500/15 px-1.5 py-2 text-center" style="grid-column: 3 / 4">H2D e1</div>
<div class="rounded-md border border-sky-500/50 bg-sky-500/15 px-1.5 py-2 text-center" style="grid-column: 4 / 5">H2D e2</div>
<div class="rounded-md border border-sky-500/50 bg-sky-500/15 px-1.5 py-2 text-center" style="grid-column: 5 / 6">H2D e3</div>
<div class="self-center font-sans text-xs text-muted-foreground" style="grid-column: 1 / 2">GPU</div>
<div class="rounded-md border border-foreground/30 bg-foreground/10 px-1.5 py-2 text-center" style="grid-column: 6 / 7">matmul</div>
<div class="self-center px-1.5 font-sans text-xs text-emerald-600 dark:text-emerald-400" style="grid-column: 7 / 9">saved time</div>
</div>
</div>
</div>
</div>
<div class="mt-6 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-4 font-sans text-xs text-muted-foreground">
<span class="flex items-center gap-1.5"><span class="inline-block size-3 rounded-sm border border-amber-500/50 bg-amber-500/15"></span>read from disk (direct I/O)</span>
<span class="flex items-center gap-1.5"><span class="inline-block size-3 rounded-sm border border-sky-500/50 bg-sky-500/15"></span>upload of a disk read</span>
<span class="flex items-center gap-1.5"><span class="inline-block size-3 rounded-sm border border-emerald-500/50 bg-emerald-500/15"></span>upload of a pinned RAM expert</span>
<span class="flex items-center gap-1.5"><span class="inline-block size-3 rounded-sm border border-foreground/30 bg-foreground/10"></span>expert matmul</span>
</div>
</div>
<figcaption class="mt-3 text-sm text-muted-foreground">The misses of one MoE layer, e1 to e3 on the disk and e4 in pinned RAM. Each upload starts as soon as its read lands, and experts already in pinned RAM are sent to the GPU before the disk reads start. VRAM cache hits do not show up here: they need no transfer at all. Simplified: in practice the 8 read threads also overlap with each other.</figcaption>
</figure>

For example, Qwen 4 at Q8_0 is a 49 GB file. On a machine with 32 GB of RAM, its experts do not fit in memory, so the same command streams them from the disk:

```sh
llama serve -hf ggml-org/Qwen4-35B-A3B-GGUF:Q8_0 --moe-cache-fit
```

The output is the same as with mmap. The direct I/O path covers the cache misses during generation and the experts uploaded for prompt processing. For measurements, see the [direct I/O PR](https://github.com/ggml-org/llama.cpp/pull/33698) and its comments.

To check that it is on, look for these lines in the log at load time (the sizes depend on your model and machine):

```
... 41.00 GiB of mmap'd host experts, 26.00 GiB of memory available, direct I/O on
... reading the uploaded experts with direct I/O, 8 threads, 32 pinned slots of 2 MiB per device
```

A few things to know:

- **Works on Linux, Windows and macOS.**
- **Integrated GPUs need the arguments by hand.** On a GPU that llama.cpp reports as integrated (DGX Spark for example, but not Apple Silicon), `--moe-cache-fit` changes nothing when the model is larger than RAM. Use `-cmoe --moe-cache-mib N -lm mmap` there.
- **Use a fast local NVMe SSD.** The disk speed sets the speed of every miss. A network disk is much slower.
- **Close to the limit, mmap is faster.** When the model is only a bit larger than RAM, the page cache still holds most of the experts that generation uses. That is why direct I/O only kicks in above 1.2 times the available memory.
- **Force it on or off** with `LLAMA_MOE_CACHE_DIRECT_IO=1` or `LLAMA_MOE_CACHE_DIRECT_IO=0`.
- If a direct I/O read fails, llama.cpp logs a warning and goes back to mmap for the rest of the run.

## Prefill and decode with the cache

The cache serves small batches, up to 32 tokens: generation and speculative decoding. Prompt processing runs large batches, so it uploads the experts each batch needs instead of going through the cache (reading them with direct I/O when the model does not fit in RAM). See [Prefill vs Decode](prefill-vs-decode) for why the two phases behave differently.

The cache must hold at least the experts that one batch selects in one layer. If it is too small, llama.cpp stops with `the MoE cache is too small for the experts selected in layer N`. Give it more MiB.

## Pinned memory

The GPU uploads pinned (page-locked) memory much faster than regular memory, so where the experts sit in RAM matters:

- `-lm none`, `-lm mlock`, `-lm dio`: the host experts are pinned, unless `--no-host` is set.
- `-lm auto` (default): the host experts are memory-mapped. With CUDA on Windows, the cache pins them in place without a second copy, up to half of the RAM minus 4 GiB (divided among the GPUs in use).
- `-lm mmap`, `--no-host` or `GGML_CUDA_REGISTER_HOST=0`: the experts stay pageable.

Pinned experts are uploaded straight from RAM and never go through direct I/O. Only the rest (the unpinned memory-mapped experts) counts toward the 1.2 times limit above.

## Tuning the CPU share

`--moe-cache-fit` does not measure the speed of your machine. The llama.cpp repository has a script that does, and recommends `--moe-cache-cpu-share` along with `--moe-cache-mib`. It is worth a try when the cache holds less than half of the experts (the log of `--moe-cache-fit` tells you). Put it in front of your usual server command:

```sh
python3 scripts/moe-cache-tune.py -- llama-server -m model.gguf -cmoe -t 8 -c 32768
```

It starts the server 6 times (two cache sizes, three CPU shares), times the generation, and prints the predicted speeds and the recommended arguments. Takes a few minutes, mostly model loading. Keep your own arguments in the command, since the speeds depend on them.

For all the details, see the [MoE cache documentation](https://github.com/ggml-org/llama.cpp/blob/master/docs/moe-cache.md) in the llama.cpp repository.
