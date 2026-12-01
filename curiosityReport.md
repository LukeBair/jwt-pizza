# Formal Verification In The Age of AI

## Why I Chose This

Formal verification is like the ultimate form of testing. Instead of testing specific, discrete inputs you use mathematics to test for every possible input to verify that given code meets its spec for any input. The catch is that the proof is only as good as the spec: if the spec is wrong, the proof still passes. Lean [1] is probably the most well-known example of a formal verification language, but there are others like Dafny [2], TLA+ [3], and SPARK [4]. Each are used in different fields: Lean is most often used in mathematics, Dafny for code, TLA+ for system design and concurrency, and SPARK for safety-critical Ada. I’ve been intrigued by the idea of using formal verification to prove code works as intended for about a year now. AI is arguably one of the biggest inventions in computer science, rivaling the compiler. But it has a weakness: we can’t easily know that what the AI wrote is actually what we want, or that it works. That isn’t because AI is non-deterministic. Humans aren’t deterministic either, and outside of the most extreme environments (aerospace, for example with SPARK) we’ve trusted human code with normal testing and code review. The difference is scale. AI writes code faster than anyone can carefully review it, and its code usually looks right even when it isn’t, so a quick skim won’t catch the bugs. Formal verification offers a way out: instead of reading every line, a human only has to read the spec, and the verifier checks that the code matches it. For this project I tried three of them on JWT Pizza’s backend. I started with Dafny, for two reasons: its syntax is reminiscent of TypeScript, and more importantly it compiles to JavaScript. I then proved the same logic in Lean to compare the two main styles of proving, and finally used TLA+ to check the order flow as a whole system, which neither of the others could do.

## State of the Art

Being able to compile to javascript solves one of the three biggest issues with formal verification of code. First: drift between the proof and the code. In most projects the proof and the production code are two separate things, so you can prove a model and still ship code that does something else. That happens because proofs are expensive, and most proof languages aren’t languages you’d actually ship. For example, the seL4 microkernel was proved in Isabelle/HOL, and it needed 20 lines of proof for every line of C and about 25 person-years of work [5][6]. That amount of work doesn’t pay off for all but the most extreme cases, so most teams prove a simplified model on the side instead. Dafny attacks both causes. It’s a real programming language like C, C++, or Java, and its familiar syntax means you can read and write it without a big time investment. And because it compiles to javascript [7], the code you run is the code you proved. The gap doesn’t fully go away though: the glue code between the Dafny output and the rest of the app is still regular, unproved javascript, and that’s where the problems I ran into showed up.

The second issue has still not been solved by anyone: being able to confirm that AI-written proofs do exactly what you want them to. Languages like Bend2 [8] are attempting to fix this by separating out human-readable rules and the AI-written proof, but it’s still a language in its infancy and its javascript compilation isn’t very mature yet, so I did not end up using it for now.

The final issue only pertains to software applications. I couldn’t find a practical way to prove that a UI does what you want it to do, only the logic behind it. This is a huge gap in software system proofs, and UI is a prime target for a new proof language/system. There are many devices throughout the world, and ways to use those devices. Most frontend-related bugs come from someone interacting with an application in a way that the developers didn’t expect. Being able to prove UI is where it is supposed to be, and acts expectedly under all conditions would be extremely useful to many people.

## How I Researched It

My research for this was a little unusual, because a lot of it happened before I knew I’d be writing about it. Lean has been in the news a lot recently, I came across Bend2 on X, and for about a month I’ve been talking with my dad, who’s a software engineer, about the idea of using proofs as code. I also work as a software engineer with AI every day, so I see both the problems with trusting AI-written code and the opportunities proof languages could open up.

Most of the new information came from using Claude as a research assistant. It pulled together sources and distilled them down for me, and I read a few of them directly: mostly the home pages and docs for each language, plus an arXiv paper benchmarking how well AI writes verified code [15]. Most of what I needed wasn’t very technical. It was more about the broad ideas, how each tool is used, and where it fits, so I didn’t need to learn the internals of something like Lean. The biggest technical thing I had to understand was the difference between Lean-style and Dafny-style proof languages.

The rest I learned by doing: having Claude put together a short Dafny walkthrough, then working with Claude to port JWT Pizza’s backend to Dafny, Lean, and TLA+, and seeing where each one worked and where it didn’t.

## Experiments

JWT Pizza ended up being about 5 lines of Dafny for every line of javascript it replaced, or about 7 if you count the javascript adapter [10]. Only about 1 in 5 of those Dafny lines are actual specs; the rest is regular code. It passes all 92 tests, including every test written before the migration, and the site still works when I click through it. The only code targeted was the backend code, so UI interactions stayed the same. The Lean version [13] proves the same rules, and the table below compares the two.

| | Lean4 | Dafny |
|---|---|---|
| # of Proofs | 37 | 29 |
| Verify Time | ~2 seconds | ~3 seconds |
| Unproved Glue Lines | 173 | 73 |
| Shipped Size | 106 MB binary | 48 KB JS |
| Call Speed | ~13–30 µs | ~0.1–16 µs |

Lean4 and Dafny represent the two main ideologies when it comes to proof writing. Dafny is an auto-active verifier that hands its proofs to an SMT solver (Z3) [9], and Lean4 is an interactive theorem prover. In a nutshell: in Dafny you write the spec and a few hints like loop invariants, and the solver figures out the rest of the proof, while in Lean you write the proof yourself, step by step. Before the age of AI, this made SMT solvers really appetizing, because you mostly write normal-looking code plus specs, and the solver does the math for you. The downside is that the proof is a black box. Dafny tells you which line it couldn’t prove, but not why, so you end up adding hints or rewording your spec until the solver gets it. Proofs can also be unstable: a proof that passed can start timing out after an unrelated change [11]. And you’re trusting the whole chain (Dafny, Boogie, and Z3) to be correct, there’s a higher chance something goes wrong [12]. Lean takes a different approach: you hand-write most of the proof, and use built-in automation (tactics like simp and omega) for the small, tedious steps. This helps the writer to identify bugs in the proofs, at the expense of being much harder to learn and write. Every Lean proof is also re-checked by a small trusted kernel [14], so you only have to trust that kernel, not a whole solver. In the age of AI that tradeoff flips: if an AI writes the proof, Lean being hard to write matters less, and having a proof a small kernel can check matters more.

Both versions caught real bugs: anyone could delete a franchise, without a login or admin check. The proof’s spec said that only admins can delete, but the model showed everyone was allowed. You could log in without a password (the frontend blocked it but not the backend). These bugs were pretty simple, and a good negative test would have caught them. But the original tests didn’t, because they only checked who was allowed. Writing a spec forced me to say who wasn’t. In total, all five Dafny models of the current code were rejected, and 7 of the 24 new regression tests I wrote fail on main but pass on the Dafny branch [10]. JWT Pizza just isn’t complicated enough to really need formal proofs.

However, TLA+ found a less obvious kind of bug. TLA+ works a little differently than the others. It models the big picture, not just the individual pieces. Specifically, it’s meant to check that a system behaves correctly across every possible order of events, which is huge because parallel systems can face a ton of different, obscure problems that singular ones don’t. Its model checker, TLC [3], tries every possible run of a small version of the system instead of writing a proof. It found three state and ordering bugs: an order that failed at the factory still showed up in the diner’s history, half-saved orders were visible before all their pizzas were added, and orders were visible before the factory had even accepted them. I confirmed the first one in the real app: after the factory rejected an order, the diner’s order count still went from 0 to 1. A fixed version of the model, where the order only saves if the factory accepts it, passed every check.

## Reproducing My Results

All of my code is public on two branches of https://github.com/LukeBair/jwt-pizza-service. I ran everything on macOS with Homebrew.

**1. Get the code**

```bash
git clone https://github.com/LukeBair/jwt-pizza-service.git
cd jwt-pizza-service
git checkout dafny-verified-core
npm ci
```

**2. Install Dafny and Z3**

```bash
brew install dotnet z3
dotnet tool install --global dafny --version 4.11.0
```

**3. Run the proofs** (no database needed)

```bash
./scripts/dafny-build.sh
```

Expected: `29 verified, 0 errors`, then `fails as expected` for each of the 5 buggy models, and the rebuilt `src/verified/core.js` is identical to the committed one.

**4. Break a proof yourself**

In `dafny/src/Permissions.dfy`, change the body of `CanDeleteFranchise` from `{ IsAdmin(u) }` to `{ true }` and run step 3 again. Dafny reports `a postcondition could not be proved`. Undo it with `git checkout dafny/src`.

**5. TLA+** (needs Java 11+)

```bash
cd tla
curl -fsSL -o tla2tools.jar https://github.com/tlaplus/tlaplus/releases/latest/download/tla2tools.jar
java -cp tla2tools.jar tlc2.TLC -config main-NoPhantomOrders.cfg OrderFlow.tla
java -cp tla2tools.jar tlc2.TLC -config fixed.cfg OrderFlow.tla
```

Expected: the first prints `Invariant NoPhantomOrders is violated` with a 3-step trace, and the second prints `No error has been found`.

**6. Lean**

```bash
git checkout lean-verified-core
brew install elan-init
scripts/lean-build.sh
```

Note: the regression tests that catch the bugs are in the branch's `tests/` folder. Running them against the original code (`git checkout main -- src`, with MySQL and the usual JWT Pizza `src/config.js`) gives 7 failures; on the branch they all pass.

## What I Learned

What I learned is that the space for proof languages isn’t mature enough yet for the age of AI. There are a few problems, but I think the biggest one is the one nobody has really solved (Bend2 [8] is the one working on it): being able to trust that what the AI wrote is actually what you want it to do. It’s very possible that AI just gets good enough that we stop caring, and we trust it the same way we trust our human developers. Then we could keep using the test suites we already have, just as confidently. We might already be there.

But there’s another side to it: AI makes proofs a lot more accessible. And if proofs are easy to use, there’s really no reason not to use them. AI also has a tendency to write new tests for every new feature. Having a proof at the start that covers every input, instead of writing more and more tests, would be pretty useful.

There are also still gaps in what proofs can cover. TLA+ checks a model you write separately, not the code itself, so it isn’t built into the rest of the system. And there’s still no UI side: no way to prove that user interactions work as intended in every scenario.

I also think there’s a world where you combine TLA+ with something like Bend2 or Lean. That would be really useful because you’d get the full scope: the lower-level stuff and the higher-level stuff, all packaged together. Preferably it would also compile to a real language, or be usable as one. The Dafny code here is pretty fast, but probably not something you’d use for high-speed trading or other performance-conscious areas. There you might want to keep the proof separate so you can write full C code, or maybe someone makes a proof language that runs everywhere and is super fast.

So I think this is an area with a lot of room to grow, and as it does, it should get really good for AI-written code, because you’ll be able to write provable code, fast code, and safe code all at once.

## References

[1] Lean. https://lean-lang.org

[2] Dafny. https://dafny.org

[3] Lamport, L. The TLA+ Home Page. https://lamport.azurewebsites.net/tla/tla.html

[4] AdaCore. About SPARK. https://www.adacore.com/about-spark

[5] Klein, G. et al. "seL4: Formal Verification of an OS Kernel." SOSP 2009. https://www.sigops.org/s/conferences/sosp/2009/papers/klein-sosp09.pdf

[6] Trustworthy Systems. "seL4 numbers." https://trustworthy.systems/projects/OLD/l4.verified/numbers

[7] Dafny Reference Manual: JavaScript integration. https://dafny.org/dafny/DafnyRef/integration-js/IntegrationJS

[8] Bend README. https://github.com/bendlang/bend

[9] Dafny Reference Manual. https://dafny.org/dafny/DafnyRef/DafnyRef

[10] My code: jwt-pizza-service, dafny-verified-core branch (Dafny core, buggy models, regression tests, and the TLA+ model in tla/). https://github.com/LukeBair/jwt-pizza-service/tree/dafny-verified-core

[11] Zhou, Y. et al. "Mariposa: Measuring SMT Instability in Automated Program Verification." 2023. https://repositum.tuwien.at/handle/20.500.12708/188825

[12] Donaldson, A. F., Sheth, D., Tristan, J.-B., and Usher, A. "Randomised Testing of the Compiler for a Verification-Aware Programming Language." ICST 2024. https://www.doc.ic.ac.uk/~afd/papers/2024/ICST.pdf

[13] My code: jwt-pizza-service, lean-verified-core branch (Lean 4 port). https://github.com/LukeBair/jwt-pizza-service/tree/lean-verified-core

[14] Lean Language Reference: Elaboration and Compilation (The Kernel). https://lean-lang.org/doc/reference/latest/Elaboration-and-Compilation/

[15] Bursuc, S. et al. "A benchmark for vericoding: formally verified program synthesis." arXiv:2509.22908, 2025. https://arxiv.org/abs/2509.22908
