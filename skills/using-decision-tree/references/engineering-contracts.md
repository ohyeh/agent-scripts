# Engineering contracts

Use a contract only for a task that asks for it. None is a standing goal for a
repo. Before you decide, fix the shared baseline, the measures that must not
get worse, and the largest trade-off allowed. Over that limit the work fails;
a gain in one measure does not pay for it.

| Task | Write before you decide | It passes only when |
|---|---|---|
| A speed target (for example 100x) | one real path; fixed version, hardware, data size, cold or warm state; a baseline run | Repeat under the same conditions. Report the measured factor and agreed resource trade-off. A missed target is not a pass. If conditions cannot be repeated, report the method and limits without claiming a factor. |
| A large deletion (for example half the codebase) | the denominator, with own code, tests and generated files apart; a map of dependencies and users | each batch can be rolled back; the critical paths and compatibility tests pass before you report the share. Deleted tests do not count |
| A property test for each fixed bug | a bounded list of past bugs; for each, the broken property, the inputs to generate and the smallest counterexample | the counterexample fails before the fix and passes after it. Keep a regression test for a case you cannot generate or judge, and list it as an exception. Reconcile every bug in the bounded list before claiming completion. |
| Hidden invariants, proved or refuted | assumptions from state transitions, data boundaries and dependencies, with each assumption's scope and possible violations | Label each invariant proved, refuted or unproved. Give a checkable proof when proved or a minimal counterexample when refuted. Finite tests establish only the cases run. |
