import { addDays } from './util.js';

// One card per plan session, keyed by session id: [question, answer].
export const FLASHCARDS = {
  // Week 1 — Networking & RPC
  'w1-mon': [
    'Why does TCP need a three-way handshake instead of a single message?',
    'Both sides must agree on starting sequence numbers. SYN announces the client\'s, SYN-ACK confirms it and announces the server\'s, ACK confirms that — so neither side accepts stale packets and both know the other is really listening.',
  ],
  'w1-tue': [
    'When would you pick gRPC over REST for service-to-service calls?',
    'Internal services that talk often: gRPC sends binary Protobuf over HTTP/2, so payloads are smaller, many calls share one connection, and the contract is typed. REST wins when browsers, humans, or caches sit in the middle.',
  ],
  'w1-thu': [
    'What can an L7 load balancer do that an L4 one cannot?',
    'L4 routes on IP and port without reading the request. L7 parses HTTP, so it can route by path or header, terminate TLS, and safely retry a request that never got a response.',
  ],
  'w1-fri': [
    'A DNS provider goes down for five minutes. Why can the outage be felt for hours after?',
    'Caches expire and clients re-resolve at once, then retry hard when names fail, which overwhelms the recovering DNS and exhausts connection pools. A short blip becomes a cascading outage.',
  ],
  'w1-sun': [
    'A user says the site is "slow". Using Week 1 only, where do you look first?',
    'Follow the request: DNS resolution, then the TCP handshake, then whether the proxy has timeouts and healthy backends. Most "slow" stories are a stuck connection or a dead backend still in rotation.',
  ],

  // Week 2 — Time, Ordering, Consistency
  'w2-mon': [
    'Why can\'t you trust timestamps to order events across machines?',
    'Clocks drift and NTP can step them backward. Two nodes stamp the same moment differently, so "later timestamp" does not reliably mean "happened after". You need logical clocks to capture cause.',
  ],
  'w2-tue': [
    'When do you need a vector clock instead of a Lamport clock?',
    'A Lamport clock only orders two events if one saw the other\'s number. A vector clock keeps a counter per node, so it can tell whether two events are causally ordered or truly happened at the same time.',
  ],
  'w2-wed': [
    'Give a one-line example each of linearizable, sequential, and eventual consistency.',
    'Linearizable: once a write is acknowledged, every read everywhere sees it. Sequential: everyone sees operations in the same order, even if briefly behind. Eventual: replicas may disagree for a while but converge once writes stop.',
  ],
  'w2-fri': [
    'A chat shows replies above the messages they answer. What is happening?',
    'Messages are stamped by each sender\'s own clock. A reply from a fast clock looks earlier than the original, so a timestamp sort puts it first. Fix ordering with a server-assigned sequence or a logical clock.',
  ],
  'w2-sun': [
    'Why do distributed systems need their own notion of time, and what breaks without it?',
    'Because physical clocks disagree. Without logical ordering you cannot tell cause from coincidence: chats reorder, payments double-spend, replicas silently drop updates. Lamport and vector clocks capture happens-before; consistency models say how much staleness readers tolerate.',
  ],

  // Week 3 — Theory, CAP & Scalability
  'w3-mon': [
    'Explain CAP in one sentence with a concrete case.',
    'If a network splits your database into two halves, each half must either refuse writes (consistent) or accept them and risk conflict (available). You cannot do both while the partition lasts.',
  ],
  'w3-tue': [
    'What does PACELC add beyond CAP?',
    'Even when the network is fine (Else), you still choose between Latency and Consistency: wait for all replicas (consistent, slower) or answer after one (fast, possibly stale). Partition tradeoffs are not the whole story.',
  ],
  'w3-wed': [
    'Why does R + W > N guarantee a reader sees the latest write?',
    'Read and write sets of that size must overlap on at least one replica, so every read hits a node that already has the new value. If they do not overlap, a read can miss the write entirely.',
  ],
  'w3-fri': [
    'Why is Dynamo called an AP system, and what does it give up?',
    'It always accepts writes by relaxing consistency: consistent hashing, sloppy quorums, and vector clocks resolve conflicts later. It gives up the guarantee that every read returns the newest value.',
  ],
  'w3-sun': [
    'Explain CAP, PACELC, and quorums as one story.',
    'Partitions force a choice between consistency and availability; without partitions you still trade latency for consistency; quorums are the dial you turn — more overlap means fresher reads at the cost of needing more live replicas.',
  ],

  // Week 4 — Consensus Intro
  'w4-mon': [
    'Why is Paxos hard to get right in practice?',
    'Proposers compete with numbered ballots, and a proposer cannot know whether its value was chosen until a majority answers. Lost messages and overlapping leaders create a thicket of edge cases the core paper leaves implicit.',
  ],
  'w4-tue': [
    'A Raft leader has two jobs. Name them.',
    'Win an election with a majority of votes in a new term, then replicate the log: append entries locally, send them to followers, and commit once a majority has stored them. Followers reject anything from an older term.',
  ],
  'w4-thu': [
    'What is a fencing token, and why does a lock need one?',
    'A number issued by a consensus store that increases with every lock grant. Storage rejects writes carrying an older token, so a paused leader that still believes it holds the lock cannot overwrite data after a new leader took over.',
  ],
  'w4-fri': [
    'How can two nodes both believe they are the leader at the same time?',
    'A long GC pause or network blip makes the old leader miss its lease. A new leader is elected, but the old one wakes up and keeps acting until it notices. Without fencing tokens, both write — that is split-brain.',
  ],
  'w4-sun': [
    'Why does Raft exist if Paxos already solves consensus?',
    'Correctness is not enough; people must be able to implement it. Raft splits consensus into leader election and log replication with a term number, so the common failure (two leaders) is handled by rejecting stale terms. Leases and fencing tokens close the gap between "believes it is leader" and "is allowed to act".',
  ],

  // Week 5 — Storage & Storage Engines
  'w5-mon': [
    'Why do LSM trees write faster than B-trees but read slower?',
    'An LSM turns random writes into sequential appends and merges sorted files later — cheap writes. A read must check several files (helped by Bloom filters). A B-tree keeps one sorted structure in place: fast lookups, but random I/O on every write.',
  ],
  'w5-tue': [
    'What does a write-ahead log guarantee?',
    'Durability before acknowledgement: the change is appended to disk before being applied in memory, so after a crash the memtable is replayed and no acknowledged write is lost.',
  ],
  'w5-thu': [
    'What is write amplification, and why does compaction cause it?',
    'One logical write is rewritten several times as memtables flush and sorted files merge across levels. Every compaction rewrites data that already existed, so the disk does more work than the user\'s writes alone.',
  ],
  'w5-fri': [
    'Your LSM database refuses writes for thirty seconds. What is happening?',
    'Compaction fell behind ingest and the newest level piled up. The database hit a write-stall threshold and deliberately blocks writers so reads do not degrade further and the disk does not fill.',
  ],
  'w5-sun': [
    'Trace a write through an LSM store and name where it can hurt you.',
    'Write-ahead log, memtable, flush to a sorted file, background compaction. Durability comes from the log; speed from sequential I/O. Pain shows up as write amplification and write stalls when compaction falls behind.',
  ],

  // Week 6 — Replication
  'w6-mon': [
    'What is the trade-off between synchronous and asynchronous replication?',
    'Sync waits for replicas before confirming — no data loss if the leader dies, but higher latency and you need a live replica. Async confirms immediately — fast, but a leader crash can lose the last writes that had not shipped yet.',
  ],
  'w6-tue': [
    'Why do multi-leader setups need conflict resolution rules?',
    'Two leaders can accept different writes to the same key at the same time. Nothing orders them globally, so replicas will disagree unless you define how to merge: last-write-wins, CRDTs, or application-specific handlers.',
  ],
  'w6-wed': [
    'How does a leaderless store bring lagging replicas up to date?',
    'Read repair: when a read sees a stale replica, the coordinator writes the newest value back to it. Anti-entropy runs in the background (hash-tree comparison) to find and sync whatever is still missing.',
  ],
  'w6-fri': [
    'A user updates their profile, reloads, and sees the old version. Why?',
    'The write went to the leader; the read hit an async replica that had not caught up. Fix with read-your-writes: route that user\'s next reads to the leader, or carry a token that only replicas past that point may serve.',
  ],
  'w6-sun': [
    'What does replication buy you, and what new problems does it create?',
    'It buys read scale and survivability. It creates lag (stale reads), failover (exactly one leader), and conflicts when more than one node accepts writes. Sync vs async is just choosing which of these you pay for.',
  ],

  // Week 7 — Partitioning & Sharding
  'w7-mon': [
    'Hash vs range partitioning — when do you pick each?',
    'Hash spreads keys evenly, good for hot and unpredictable keys, but it kills range scans. Range keeps related keys together, good for scans and time series, but one busy range can become a hot shard.',
  ],
  'w7-tue': [
    'What problem does consistent hashing solve compared to hash modulo N?',
    'When a node joins or leaves, hash modulo N remaps almost every key. Consistent hashing places keys and nodes on a ring, so only the keys that belonged to the changed node move — roughly one Nth of the keyspace.',
  ],
  'w7-wed': [
    'Why do hot partitions still appear in hash-sharded data, and what is the fix?',
    'Hashing spreads keys, not traffic: one key (a celebrity, a busy city) can get millions of hits. Salt the key to split it across shards, coalesce identical requests, or sub-shard that key adaptively.',
  ],
  'w7-fri': [
    'What is the danger of naive hash-modulo rebalancing when you double your shards?',
    'Almost every key maps to a different shard, forcing a full data migration under live traffic. Fixed virtual partitions (far more partitions than nodes) let you move whole partitions between nodes instead.',
  ],
  'w7-sun': [
    'Why is the partition key the most consequential decision in a sharded design?',
    'It decides load spread, which queries can be answered within one shard, and how painful rebalancing is. Consistent hashing and virtual nodes soften node churn; hot keys need salting or sub-sharding.',
  ],

  // Week 8 — Data Models & Transactions
  'w8-mon': [
    'Why does two-phase commit block?',
    'Participants lock rows and vote yes, then wait for the coordinator\'s final decision. If the coordinator crashes between prepare and commit, every participant holds its locks until it can learn the outcome.',
  ],
  'w8-tue': [
    'What is a Saga, and what does it sacrifice?',
    'A long-running transaction split into local transactions, each with a compensating action that undoes it. You give up isolation — intermediate states are visible — in exchange for not holding locks across services.',
  ],
  'w8-wed': [
    'What is an N+1 query, and how do you kill it?',
    'You fetch N rows, then issue one query per row for related data. Fix by joining, batching with an IN clause, or precomputing the join into a materialized view.',
  ],
  'w8-fri': [
    'A two-phase-commit coordinator dies right after every participant voted yes. What happens?',
    'Participants hold their locks and wait: they can neither commit (no final decision) nor abort (the coordinator might have committed). They stay blocked until the coordinator recovers or a recovery protocol reads its log.',
  ],
  'w8-sun': [
    'How do you keep data consistent across services without distributed transactions?',
    'Give up atomicity across boundaries: local transactions plus Sagas with compensations, and an outbox so events are published reliably. Accept visible intermediate states; design each step to be idempotent.',
  ],

  // Week 9 — Queues & Pub/Sub
  'w9-mon': [
    'What is the difference between a queue and an ESB?',
    'A queue is a dumb pipe: producers put messages, consumers take them. An enterprise service bus also routes, transforms, and orchestrates messages between systems — more power, but more coupling and operational weight.',
  ],
  'w9-tue': [
    'Push vs pull delivery — which gives the consumer more control?',
    'Pull. The consumer decides when to fetch and how much, so it can slow down naturally. Push puts the broker in charge and risks overwhelming a slow consumer.',
  ],
  'w9-thu': [
    'What is consumer lag, and when does it become a problem?',
    'The gap between the newest message produced and the oldest one not yet processed. As lag grows, work falls behind, memory fills with prefetched messages, and results go stale — the signal to add consumers or apply backpressure.',
  ],
  'w9-fri': [
    'What is a poison-pill message, and how do you neutralize it?',
    'A malformed message that crashes every consumer that reads it, then gets redelivered forever, starving the queue. Cap the receive count and move repeated failures to a dead-letter queue for inspection.',
  ],
  'w9-sun': [
    'What makes a queue "reliable", expressed as what can go wrong?',
    'Consumers crash (visibility timeout), messages are malformed (retry cap and dead-letter queue), consumers fall behind (lag metrics and backpressure), the broker dies (durability). Every feature is a direct answer to one of these.',
  ],

  // Week 10 — Streaming, Kafka & EDA
  'w10-mon': [
    'Why can Kafka replay messages while a queue cannot?',
    'Kafka stores messages in an append-only log and never deletes on read; consumers just track their own offset. A queue removes the message on consumption, so once taken, it is gone.',
  ],
  'w10-tue': [
    'What do acks=all and min.insync.replicas guarantee together?',
    'A write is only acknowledged once it is on at least that many replicas. Together they mean a single-replica crash cannot lose an acknowledged write — durability at the cost of some latency.',
  ],
  'w10-wed': [
    'How does event sourcing differ from storing current state?',
    'The sequence of changes is the source of truth; current state is a replay of them. You keep full history, can rebuild any past state, and the write model stays simple — but reads need projections.',
  ],
  'w10-fri': [
    'What causes a Kafka rebalance storm?',
    'Consumers take longer than the poll interval to process, so the broker kicks them out and reassigns partitions — repeatedly. Each rebalance pauses the whole group. Fix with smaller batches, faster processing, or cooperative sticky assignment.',
  ],
  'w10-sun': [
    'What does a log-based design buy you that a queue cannot?',
    'Replay: messages stay, consumers only move their offsets. That enables multiple independent readers, event sourcing, and rebuilding read models — at the cost of managing retention and rebalances.',
  ],

  // Week 11 — Architecture, Real-Time & Scheduling
  'w11-mon': [
    'Why might a modular monolith beat microservices early on?',
    'One deployable, one transaction boundary, one thing to debug. Microservices add network calls, distributed transactions, and operational overhead. Split when team size or scale demands it — not before.',
  ],
  'w11-tue': [
    'Long polling vs SSE vs WebSocket — pick one each for notifications, a live dashboard, and chat.',
    'Notifications: long polling is fine if infrequent. Live dashboard (server to client only): SSE over plain HTTP. Chat (both ways): WebSockets — persistent, full-duplex, binary-capable.',
  ],
  'w11-wed': [
    'How do you stop a heavy batch tenant from starving interactive jobs?',
    'Separate priority lanes with weighted fair queuing, so interactive jobs keep reserved capacity. Isolate per tenant with quotas so one tenant\'s backlog cannot consume the whole pool.',
  ],
  'w11-fri': [
    'Why do synchronized cron jobs cause thundering herds?',
    'Thousands of instances fire at the exact same instant, creating a spike far above average load. Add deterministic per-instance or per-tenant jitter so the work spreads across a window.',
  ],
  'w11-sun': [
    'How do you decide between batch, streaming, and synchronous calls?',
    'By how fresh the result must be. Needs an answer now: synchronous RPC. Can wait minutes or hours: batch. Must react within seconds but cannot block: streaming. Pushing to users is a separate choice — SSE or WebSockets depending on direction.',
  ],

  // Week 12 — Coordination at Scale
  'w12-mon': [
    'Client-side vs server-side service discovery — who decides where a request goes?',
    'Client-side: the client asks the registry and picks an instance itself (more control, a library in every language). Server-side: a router or load balancer looks it up and forwards — simpler clients, one extra hop.',
  ],
  'w12-tue': [
    'Why is a distributed lock with a TTL still not safe for correctness?',
    'A process can pause past its TTL, wake up believing it still holds the lock, and write after another owner took over. For correctness you need a fencing token the storage layer checks; the lock alone is only an efficiency aid.',
  ],
  'w12-wed': [
    'How do services get config changes without polling?',
    'A versioned snapshot on startup, then long-lived watch streams that push changes. Services converge quickly and the registry does not drown in periodic full reads.',
  ],
  'w12-fri': [
    'What happens to your RPCs when the service registry goes down?',
    'Nothing, if you fail static: clients keep using their last-known endpoint list from a local cache. Only new lookups fail. The registry is a control-plane dependency, not a data-plane one.',
  ],
  'w12-sun': [
    'How do services find each other without the registry becoming a single point of failure?',
    'Push state to the edges: clients cache endpoints and keep working (fail static) when the registry hiccups; leases with heartbeats remove dead instances; watchers push changes so nobody polls. Locks built on the same store need fencing tokens to be safe.',
  ],

  // Week 13 — Failure Patterns
  'w13-mon': [
    'Why are slow hangs worse than fast crashes?',
    'A crash fails immediately and frees resources. A hang holds connections, threads, and memory while the caller waits. Always set explicit connect, request, and end-to-end deadlines.',
  ],
  'w13-tue': [
    'Why add jitter to exponential backoff?',
    'Without it, every failed client retries at the same instants, creating synchronized waves that hammer a recovering service. Full jitter (random between zero and the backoff cap) spreads retries evenly in time.',
  ],
  'w13-wed': [
    'What are the three states of a circuit breaker?',
    'Closed (normal), Open (fail fast, no calls during a cooldown), Half-Open (let a few probes through). Enough failures trip it open; successful probes close it again.',
  ],
  'w13-fri': [
    'How do three layers of three retries each turn an outage into a self-inflicted DDoS?',
    'Each layer multiplies: three times three times three is twenty-seven times the traffic, all hitting a dependency that is already struggling. Cap retries with a token budget so they never exceed roughly a tenth of normal traffic.',
  ],
  'w13-sun': [
    'Walk through your checklist when a dependency starts failing.',
    'Time the call out, retry only transient errors with jittered backoff, trip a breaker so you fail fast, isolate with bulkheads so one dependency cannot exhaust everything, and cap retries with a budget so you do not make the outage worse.',
  ],

  // Week 14 — Idempotency & Exactly-Once
  'w14-mon': [
    'Why is exactly-once delivery impossible across an unreliable network?',
    'The receiver cannot tell "message never sent" from "acknowledgement lost". So you deliver at-least-once and make processing idempotent — effectively-once, the best you can actually build.',
  ],
  'w14-tue': [
    'How should an idempotency key be stored?',
    'Atomically with the request\'s result: key, payload hash, and response saved in the same transaction as the side effect. A replay then returns the stored response instead of executing again.',
  ],
  'w14-wed': [
    'When is a hedged request safe to send?',
    'Only when the operation is read-only or idempotent. If the original might have succeeded, a second attempt could duplicate the effect; a hedged read just costs one extra request.',
  ],
  'w14-fri': [
    'A mobile client times out during a payment and retries. Why might the card be charged twice?',
    'The first request reached the gateway and charged; only the response was lost. Without an idempotency key the gateway sees two distinct payments. With one, the retry returns the first result.',
  ],
  'w14-sun': [
    'Why is "exactly once" a slogan rather than a guarantee, and what do you build instead?',
    'Because acknowledgements can be lost, the sender cannot know whether to retry. Build at-least-once delivery plus idempotent receivers: keys stored atomically with the effect, dedup windows, and hedged reads only when safe.',
  ],

  // Week 15 — Performance & Caching
  'w15-mon': [
    'Use Little\'s Law to explain why latency explodes near saturation.',
    'In-flight work equals arrival rate times latency. Near capacity, a small rise in arrivals grows the queue, which raises latency, which increases in-flight work — a feedback loop that pushes latency up sharply.',
  ],
  'w15-tue': [
    'Why does one percent of slow backends make most user requests slow at scale?',
    'A user request fans out to many backend calls and is only as fast as its slowest one. With a hundred calls, the chance at least one hits the slow tail is about sixty-three percent.',
  ],
  'w15-wed': [
    'Name the four cache write strategies and when each fits.',
    'Cache-aside (lazy load, the default), write-through (write both synchronously — consistent, slower), write-back (write cache, flush later — fast, risky), write-around (skip the cache — write-once data).',
  ],
  'w15-fri': [
    'What is a cache stampede, and what is the simplest fix?',
    'A hot key expires and thousands of simultaneous misses all hit the database. Fix: request coalescing so only one fetch runs and the rest wait, plus jittered TTLs so keys do not expire together.',
  ],
  'w15-sun': [
    'Why is cache invalidation hard, and what makes a stampede worse at scale?',
    'Data changes under the cache and you must decide when to refresh. A hot key expiring under high traffic sends every miss to the database at once. Coalescing, jittered TTLs, and early refresh turn a spike into a single fetch.',
  ],

  // Week 16 — Rate Limiting, API Gateway & Backpressure
  'w16-mon': [
    'Token bucket vs leaky bucket — which allows bursts?',
    'Token bucket: tokens accumulate, so a burst can spend saved tokens up to the bucket size. Leaky bucket smooths output to a constant rate — no bursts. Choose by whether short spikes are acceptable.',
  ],
  'w16-tue': [
    'What is a BFF, and what problem does it solve?',
    'A Backend-for-Frontend: a per-client-type adapter (web, mobile) that aggregates and shapes upstream data. It keeps client-specific logic out of shared services and reduces chatter per screen.',
  ],
  'w16-wed': [
    'Why is CPU a poor autoscaling signal?',
    'It lags. By the time CPU is high, queues are already growing. Scale on queue depth, in-flight concurrency, or critical-path latency, with cooldown windows to avoid flapping.',
  ],
  'w16-fri': [
    'What happens without backpressure when traffic exceeds capacity?',
    'Queues grow unbounded, workers process requests whose callers already timed out, and memory fills with expired work. The system is busy but delivering nothing — load shedding is the only way out.',
  ],
  'w16-sun': [
    'What does backpressure mean in one sentence, and where do you apply it?',
    'Pushing overload back to the source instead of absorbing it: bounded queues, limits per tenant, shedding low-priority work, and autoscaling on saturation signals rather than CPU.',
  ],

  // Week 17 — Observability & Reliability
  'w17-mon': [
    'SLI vs SLO vs SLA — one line each.',
    'SLI: a measured indicator (p99 latency). SLO: your internal target on it (ninety-nine percent under 300 ms). SLA: the contract with penalties you promise customers — usually looser than the SLO.',
  ],
  'w17-tue': [
    'How does a trace reconstruct one request across ten services?',
    'Every service propagates the same trace ID in headers. Each emits spans with a parent ID, and the backend stitches them into a timeline of the full critical path.',
  ],
  'w17-thu': [
    'Why alert on burn rate instead of raw errors?',
    'Burn rate is how fast you are consuming the error budget. It weights sustained problems over a one-minute blip, so you page when something actually threatens the SLO.',
  ],
  'w17-fri': [
    'Why do health checks pass while users are suffering?',
    'They check process liveness, not outcomes. A worker draining the queue but emitting errors, or a 200 with an empty body, looks healthy. Monitor symptom-based indicators, not internal flags.',
  ],
  'w17-sun': [
    'What is an error budget, and how does it change how you ship?',
    'It is the amount of failure your SLO permits. While you have budget, ship and experiment; when you burn it too fast, freeze releases and fix reliability. It turns "reliability vs velocity" into a number.',
  ],

  // Week 18 — Deployment, Containers & Ops
  'w18-mon': [
    'VM vs container in one line.',
    'A VM virtualizes hardware with its own kernel; a container shares the host kernel via namespaces and cgroups. Containers are lighter and start faster; VMs give stronger isolation.',
  ],
  'w18-tue': [
    'How do feature flags make deploys safer?',
    'They decouple code deployment from feature release. Ship dark, enable for a subset, and switch off instantly if something breaks — a rollback without redeploying.',
  ],
  'w18-wed': [
    'Active-active vs active-passive — what do you gain, what does it cost?',
    'Active-active serves users from several regions for latency and availability, at the cost of resolving cross-region write conflicts. Active-passive is simpler for consistency but pays failover time and idle capacity.',
  ],
  'w18-fri': [
    'Why does a forward-only database migration make rollbacks impossible?',
    'The old code cannot read the new schema shape. Use expand-and-contract: add new columns compatibly, deploy code that uses them, and only later remove the old ones.',
  ],
  'w18-sun': [
    'What makes a deploy safe?',
    'You can see its impact (canary with SLI comparison), you can stop it quickly (rollback, flags), and the data layer does not block rollback (expand-and-contract migrations). Blue-green gives instant switch-back; rolling trades that for zero idle capacity.',
  ],

  // Week 19 — Disaster Recovery
  'w19-mon': [
    'RPO vs RTO — which is about data, which about time?',
    'RPO (Recovery Point Objective) is how much data you can lose — the gap since the last backup. RTO (Recovery Time Objective) is how long you may be down. Both come from business tolerance.',
  ],
  'w19-tue': [
    'What are the steps of a chaos experiment?',
    'Define the steady-state hypothesis, pick a small blast radius, inject a fault (latency, loss, kill), and verify the invariant holds. Stop at the first sign of real impact.',
  ],
  'w19-thu': [
    'What makes an incident runbook useful at 3 a.m.?',
    'Each alert links to a copy-pasteable page: how to confirm the symptom, blast-radius checks, safe mitigations in order, and how to verify recovery. No prose, no hunting.',
  ],
  'w19-fri': [
    'What are the hidden costs of an availability-zone outage beyond losing servers?',
    'Surviving zones need spare capacity headroom, load balancers and DNS must evict dead nodes fast, and cold caches in the surviving zones take a sudden read storm as traffic shifts.',
  ],
  'w19-sun': [
    'How do you know your disaster recovery plan actually works?',
    'You rehearse it: chaos experiments inject faults in a small blast radius and assert invariants like zero lost acknowledged writes, and runbooks let whoever is on call execute recovery without thinking.',
  ],

  // Week 20 — Security
  'w20-mon': [
    'OAuth vs OIDC vs SAML in one line each.',
    'OAuth 2.0 delegates authorization (scoped tokens). OIDC adds identity on top (an ID token). SAML federates enterprise logins across identity and service providers — older, XML-based, still the standard for SSO.',
  ],
  'w20-tue': [
    'What does mutual TLS prove that plain TLS does not?',
    'TLS authenticates the server only. mTLS requires both sides to present certificates, so the server also knows exactly which service is calling — service identity for a zero-trust mesh.',
  ],
  'w20-wed': [
    'Where should a secret never live?',
    'In code, in config committed to the repo, or in logs. Use short-lived dynamic credentials, automated rotation, least-privilege access, and tamper-evident audit logs.',
  ],
  'w20-fri': [
    'A JWT leaks. What limits the damage?',
    'Short lifetimes, rotation of the signing key so the token stops validating, a revocation list for active tokens, and audit logs showing what was done with it.',
  ],
  'w20-sun': [
    'Who is calling, and how do you know? Cover both users and services.',
    'Users prove identity via OIDC tokens validated at the edge; services prove identity via mTLS certificates. Short-lived credentials, rotation, and audit logs limit the damage when either leaks.',
  ],

  // Week 21 — Capstone 1: URL Shortener
  'w21-mon': [
    'What are the six steps of a system design interview?',
    'Clarify functional and non-functional requirements, estimate capacity back-of-the-envelope, define the data model, define the APIs, sketch the high-level design, then resolve bottlenecks and tradeoffs. Drive the loop; do not jump to components.',
  ],
  'w21-tue': [
    'Why use a pre-generated key service instead of hashing the URL?',
    'Hashing the URL collides and yields long keys. A key generation service hands out unique short Base62 keys atomically, with a standby replica so a crash does not stop new links.',
  ],
  'w21-wed': [
    'Why is a URL shortener so cache-friendly?',
    'Reads dominate by about a hundred to one and follow an eighty-twenty rule, so a small hot set gets most clicks. An in-memory LRU in front of the database absorbs most redirects; expire unused mappings.',
  ],
  'w21-thu': [
    'How do you keep redirects fast while still collecting click analytics?',
    'Keep the redirect path minimal (cache lookup, 301) and write click events asynchronously to a queue so analytics never adds latency to the user\'s redirect.',
  ],
  'w21-fri': [
    'Two failure cases for a URL shortener — name the fix for each.',
    'Key service crash: a standby replica plus batches of pre-generated keys cached in memory. Viral link stampede: request coalescing on cache miss plus CDN edge caching.',
  ],
  'w21-sun': [
    'Sketch a URL shortener in six sentences, one per interview step.',
    'Requirements: short links, redirects in milliseconds, analytics. Estimate: reads dominate massively. Data model: short key to long URL, created at. API: create, redirect. High-level: app servers, key service, sharded DB, cache. Bottlenecks: key generation and hot links, solved with a standby, caching, and coalescing.',
  ],

  // Week 22 — Advanced Consensus & Coordination
  'w22-mon': [
    'Why can a Raft follower safely delete a conflicting log suffix?',
    'AppendEntries carries the previous entry index and term; if a follower has a different entry there, its leader must have been stale, so it overwrites with the current leader entries. An entry commits only when stored on a majority and every earlier entry is committed too.',
  ],
  'w22-tue': [
    'How does Raft change cluster membership without ever having two quorums that disagree?',
    'It switches to a joint configuration where any decision needs a majority of both the old and new sets, then drops the old set once the joint config commits. Leader leases and ReadIndex let a leader serve linearizable reads without writing to the log.',
  ],
  'w22-wed': [
    'What do Zab, Viewstamped Replication, and flexible quorums tell you that Raft does not?',
    'They show the design space: Zab recovers the primary first and then the log, VR invented primary-backup view changes, and flexible quorums prove only leader election needs a majority, so other quorums can shrink.',
  ],
  'w22-thu': [
    'Why does chain replication read from the tail, and why does BFT need 3f + 1 replicas?',
    'The tail holds every committed write, so reads need no quorum; CRAQ adds versions so every replica reads safely. Byzantine nodes can lie, so you need enough correct replicas to outvote faulty ones in two overlapping majorities, which works out to 3f + 1.',
  ],
  'w22-fri': [
    'A leader is deposed but its lease has not expired. Can it still serve a stale read?',
    'Only if clock skew stretches its lease beyond the real bound. Correctness comes from assuming bounded drift; fencing tokens and ReadIndex are the tools that make this assumption safe.',
  ],
  'w22-sun': [
    'How do snapshots, joint consensus, and leases each protect a Raft cluster in a different way?',
    'Snapshots bound log growth and let lagging followers catch up; joint consensus makes membership changes safe; leases bound how long a deposed leader can keep answering reads. They cover storage, configuration, and read staleness.',
  ],

  // Week 23 — Advanced Transactions & Consistency
  'w23-mon': [
    'What is write skew, and why does snapshot isolation allow it?',
    'Two transactions read a predicate (say, at least one doctor on call), each updates a different row, and both commit because no write conflicts. Snapshot isolation blocks lost updates on the same row but not on shared predicates.',
  ],
  'w23-tue': [
    'How does serializable snapshot isolation detect write skew without blocking writers?',
    'It tracks read-write dependencies between concurrent transactions and aborts when they form a dangerous cycle where each transaction read what the other wrote. MVCC keeps versions, 2PL locks early, and OCC validates at commit.',
  ],
  'w23-wed': [
    'Compare Calvin, Spanner, and Percolator on how they order a distributed transaction.',
    'Calvin pre-orders through a replicated log, Spanner uses TrueTime uncertainty to commit at a globally ordered timestamp, and Percolator takes per-key locks on Bigtable versions with a coordinator transaction. Sequence: deterministic, clock-based, and lock-based ordering.',
  ],
  'w23-thu': [
    'What problem does a hybrid logical clock solve, and when do you want a CRDT?',
    'HLC keeps timestamps close to physical time while ordering events by causality, even across machines. CRDTs let replicas merge concurrent updates (counters, sets) without coordination, which suits offline-first and multi-leader setups.',
  ],
  'w23-fri': [
    'Two customers each buy the last ticket under snapshot isolation. How do you stop it?',
    'Either take explicit row locks (SELECT FOR UPDATE on the inventory row) so the second reader blocks, or use serializable mode so the dependency cycle aborts one transaction.',
  ],
  'w23-sun': [
    'How do snapshot isolation, SSI, and distributed commit models fit into one mental model of consistency?',
    'Snapshot isolation gives a stable read view with weak write guarantees; SSI adds dependency checks for true serializability; Calvin, Spanner, and Percolator each order cross-node transactions differently. Pick by invariant strength, latency, and clock trust.',
  ],

  // Week 24 — Capstone 4: WhatsApp & Twitter
  'w24-mon': [
    'How does a message reach a user connected to a different gateway?',
    'Gateways are stateful: each user\'s session lives on one gateway. A registry maps user to gateway; the chat service routes the message to that gateway, which pushes it down the user\'s WebSocket.',
  ],
  'w24-tue': [
    'Where do messages for an offline user wait?',
    'In transient per-user storage keyed by user ID. On reconnect, the client fetches everything since its last-seen message ID, and old messages expire.',
  ],
  'w24-wed': [
    'Fan-out on write vs on read — why do celebrities break the first?',
    'Write fan-out pushes a tweet into every follower\'s timeline cache: a hundred million followers means a hundred million writes. For celebrities, merge-on-read pulls their tweets into the timeline at request time instead — a hybrid of both.',
  ],
  'w24-thu': [
    'Why cache hot tweets in memory, and what is the risk?',
    'Most timeline reads hit a small set of recent popular tweets, so caching them avoids fan-out and database reads. Risk: a viral tweet missing the cache causes a stampede — use early refresh and request coalescing.',
  ],
  'w24-fri': [
    'A gateway restarts and a hundred thousand clients reconnect at once. What is the fix?',
    'Jittered reconnect delays so clients spread their retries, plus gateway capacity headroom. For celebrity fan-out, the hybrid pull model keeps write amplification bounded.',
  ],
  'w24-sun': [
    'What is the fan-out dilemma, and how does a hybrid solve it?',
    'Pushing writes into every follower cache gives fast reads but explodes for celebrities; pulling on read is cheap to write but slow for big timelines. Hybrid: push for normal users, pull for celebrities, merge both at read time.',
  ],

  // Week 25 — Geo-Scale, Netflix & Uber
  'w25-mon': [
    'Geohash vs quadtree — when do you pick each?',
    'A geohash encodes lat and long into a sortable string: simple, but points near a cell edge fall into different cells. A quadtree splits adaptively, so dense cities get fine cells and sparse areas coarse ones — better for nearest-neighbour search.',
  ],
  'w25-tue': [
    'Push vs pull CDN — what is the difference in practice?',
    'Pull: the edge caches on the first request from that region — simple, but the first request is slow. Push: content is pre-loaded to edges — needed for big events or guaranteed availability of heavy assets.',
  ],
  'w25-wed': [
    'Why does Netflix transcode into many bitrates?',
    'Network conditions vary per user and per moment. HLS and DASH cut video into small chunks at several bitrates so the player can switch up or down mid-stream and still play smoothly.',
  ],
  'w25-thu': [
    'What is the control-plane vs data-plane split in Netflix?',
    'Control plane: metadata, recommendations, user profiles — small, low-latency services. Data plane: video chunks served at massive scale from CDN edges. Kept separate so streaming load never affects the app.',
  ],
  'w25-fri': [
    'How does Uber match a rider to nearby drivers quickly?',
    'Driver GPS pings are indexed into spatial shards (quadtrees, geohash, or H3). Matching queries the cells around the rider, then an atomic claim assigns the trip to one driver. Surge is computed per localized zone.',
  ],
  'w25-sun': [
    'What changes when a system goes from one region to the planet?',
    'Latency and data residency push you to geo-partitioned, region-local replicas; CDNs move heavy assets to the edge; spatial indexes become a core data structure for location. Consistency becomes a per-region choice rather than a global one.',
  ],

  // Week 26 — Mock + Review
  'w26-mon': [
    'Walk through the time split of a 45-minute design interview.',
    'Clarify scope and estimate (about 10 min), data model and APIs (about 10), high-level design (about 15), then bottlenecks and deep dives (about 10). Defend every consistency and scaling tradeoff.',
  ],
  'w26-tue': [
    'Summarize the six phases in one sentence each.',
    'Foundations: networks, RPC, time. Data: storage, replication, partitioning, transactions. Messaging: queues, streaming, scheduling, coordination. Reliability: failures, retries, idempotency, performance, limits. Ops: observability, deployment, recovery, security. Advanced: consensus depth, transactions, then capstones and design.',
  ],
  'w26-wed': [
    'What belongs in your personal distributed systems playbook?',
    'Default primitives (what to reach for first), a back-of-the-envelope cheat sheet, a failure checklist (timeouts, retries, idempotency, circuit breakers), and the tradeoff of each pattern.',
  ],
  'w26-thu': [
    'A store must stay readable during a network partition. Which consistency level can it not offer?',
    'Linearizability — if two halves can both accept reads and writes, a read cannot be guaranteed to see the latest write. It can offer causal or eventual consistency instead.',
  ],
  'w26-fri': [
    'How do you pick the next six months\' focus after a 26-week plan?',
    'Rank your phases by weak-topic confidence, take the two lowest, and map each to a concrete deep dive — papers, a production build, or an advanced topic — with a measurable outcome.',
  ],
};

// Days until the next review after each successful "Got it".
export const SRS_STEPS = [3, 7, 16, 35, 70, 150];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function emptyFlashState() {
  return { cards: {}, days: {}, lastNew: null };
}

export function sanitizeFlashState(raw) {
  const clean = emptyFlashState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
  if (raw.cards && typeof raw.cards === 'object') {
    for (const [id, entry] of Object.entries(raw.cards)) {
      if (!entry || typeof entry !== 'object' || !DATE_RE.test(entry.due || '')) continue;
      const step = Number.isInteger(entry.step) && entry.step >= 0 && entry.step < SRS_STEPS.length ? entry.step : 0;
      clean.cards[id] = { due: entry.due, step };
    }
  }
  if (raw.days && typeof raw.days === 'object') {
    for (const [date, count] of Object.entries(raw.days)) {
      if (DATE_RE.test(date) && Number.isInteger(count) && count > 0) clean.days[date] = count;
    }
  }
  if (DATE_RE.test(raw.lastNew || '')) clean.lastNew = raw.lastNew;
  return clean;
}

export function dueCards(state, items, today) {
  const order = new Map(items.map((item, index) => [item.id, index]));
  return Object.entries(state.cards)
    .filter(([, card]) => card.due <= today)
    .sort((a, b) => a[1].due.localeCompare(b[1].due) || order.get(a[0]) - order.get(b[0]))
    .map(([id]) => id);
}

// One new card per day; due reviews take priority and are unlimited.
export function pickCard(state, items, today) {
  const due = dueCards(state, items, today);
  if (due.length) return { id: due[0], kind: 'due', remaining: due.length - 1 };
  if (state.lastNew === today) return null;
  const next = items.find((item) => !state.cards[item.id]);
  return next ? { id: next.id, kind: 'new', remaining: 0 } : null;
}

export function nextDueDate(state) {
  const dates = Object.values(state.cards).map((card) => card.due).sort();
  return dates.length ? dates[0] : null;
}

export function intervalFor(state, id, kind) {
  if (kind === 'new') return SRS_STEPS[0];
  return SRS_STEPS[Math.min(state.cards[id].step + 1, SRS_STEPS.length - 1)];
}

// Mutates and returns `state`. Rating is 'again' or 'got'.
export function rateCard(state, id, rating, today) {
  const kind = state.cards[id] ? 'due' : 'new';
  if (rating === 'again') {
    state.cards[id] = { due: addDays(today, 1), step: 0 };
  } else {
    const step = kind === 'new' ? 0 : Math.min(state.cards[id].step + 1, SRS_STEPS.length - 1);
    state.cards[id] = { due: addDays(today, SRS_STEPS[step]), step };
  }
  state.days[today] = (state.days[today] || 0) + 1;
  if (kind === 'new') state.lastNew = today;
  return kind;
}

export function mergeFlashState(local = emptyFlashState(), incoming = emptyFlashState()) {
  const merged = emptyFlashState();
  for (const [id, card] of Object.entries(local.cards)) merged.cards[id] = { ...card };
  for (const [id, card] of Object.entries(incoming.cards)) {
    const existing = merged.cards[id];
    if (!existing || card.step > existing.step || (card.step === existing.step && card.due > existing.due)) {
      merged.cards[id] = { ...card };
    }
  }
  for (const [date, count] of Object.entries(local.days)) merged.days[date] = count;
  for (const [date, count] of Object.entries(incoming.days)) {
    merged.days[date] = Math.max(merged.days[date] || 0, count);
  }
  if (local.lastNew && incoming.lastNew) merged.lastNew = local.lastNew > incoming.lastNew ? local.lastNew : incoming.lastNew;
  else merged.lastNew = local.lastNew || incoming.lastNew || null;
  return merged;
}
