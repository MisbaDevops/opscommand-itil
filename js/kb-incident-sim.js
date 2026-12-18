/* ==========================================================================
   PART 43: OpsCommand 360 — Timed P0/P1 Outage Simulator (Hub 7: 3/5)
   File: js/kb-incident-sim.js
   Exposes: window.OpsIncidentSim (Drill Runner, Scorer, Leaderboard & Builder)
   Registers: OpsModules.register('kb-incident-sim', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '43')?.id) ||
    'kb-incident-sim';
  const VAULT_NS = 'kb_incident_sim';

  /* ------------------------------------------------------------------------
     1. SEEDED MULTI-STAGE P0/P1 OUTAGE SCENARIOS (CORRELATED WITH HUBS 3–7)
     ------------------------------------------------------------------------ */
  function buildSeedScenarios() {
    return [
      {
        id: 'SIM-01',
        title: 'Webhook Dispatcher HTTP 504 Storm (HikariCP Pool Exhaustion)',
        severity: 'P0',
        service: 'svc-webhook-dispatcher',
        account: 'Acme FinTech Corp & Nordic Freight (14 Enterprise Tenants)',
        timeLimitSec: 300,
        difficulty: 'Hard',
        kbRef: 'KB-101 / KE-0042',
        ragQuery: 'svc-webhook-dispatcher HTTP 504 HikariCP rollback',
        briefing: 'Datadog DD-MON-101 just paged! Payment settlement webhooks are failing with HTTP 504 across BOM-02 and FRA-01 PoPs 12 minutes after release v4.12.3 deployed. Priya Nair (VP Payments, Acme FinTech) opened P0 Case #00491822.',
        stages: [
          {
            title: 'Stage 1 — First 3 Minutes: Triage & War Room Declaration',
            telemetry: 'DD-MON-101 ALERT | 5xx Rate: 6.3% | p99 Latency: 4,480ms | HikariCP Active: 100/100 | Release v4.12.3 deployed 12m ago',
            commsCue: 'Slack #vip-alerts — Priya Nair (Acme FinTech): "Settlement webhooks are timing out! Are we losing payment events right now?"',
            hint: 'Check KB-101: Verify blast radius + declare MIM early + reassure data safety via DLQ before speculating on root cause.',
            options: [
              {
                label: 'Declare P0 MIM War Room, verify DLQ is buffering events, inspect Part 18 APM trace + Part 23 Deploy Radar for v4.12.3.',
                quality: 'OPTIMAL', pts: 25, trustDelta: +8, stabDelta: +10,
                feedback: 'Textbook ICS command! Correlating the 12-minute-old v4.12.3 deploy and confirming DLQ zero-loss immediately anchors both SREs and the customer.'
              },
              {
                label: 'Reply to Acme FinTech asking for 3 HAR captures and their firewall IP list before escalating internally.',
                quality: 'POOR', pts: 5, trustDelta: -18, stabDelta: -10,
                feedback: 'Anti-pattern during a multi-tenant P0! Datadog already proves a platform-side 504 storm across 14 tenants—deflecting back to customer firewall checks destroys trust.'
              },
              {
                label: 'Immediately run `kubectl rollout restart deploy/svc-webhook-dispatcher` without checking metrics or deploy diffs.',
                quality: 'RISKY', pts: 12, trustDelta: -4, stabDelta: -8,
                feedback: 'Restarting pods wipes in-flight heap evidence and still boots back into broken v4.12.3 config (`maxPoolSize=100`), causing a temporary cold-start spike.'
              },
              {
                label: 'Wait 15 minutes to see if Kubernetes HPA autoscaling clears the latency burst on its own.',
                quality: 'BLUNDER', pts: 0, trustDelta: -22, stabDelta: -16,
                feedback: 'HPA is already pinned at 8/8 replicas and the 15-minute P0 acknowledgment SLA would breach while Acme FinTech waits in silence.'
              }
            ]
          },
          {
            title: 'Stage 2 — Root Cause Isolation & Rapid Mitigation',
            telemetry: 'APM Flamegraph: HikariPool-1.getConnection() = 26.8s self-time | Diff v4.12.3: hikari.maxPoolSize 250 -> 100, batchConcurrency 16 -> 64',
            commsCue: 'Engineering Bridge: "We found the pool ratio regression in v4.12.3. What is your mitigation call, IC?"',
            hint: 'KB-101 Step 3–4: Flip runtime kill-switch `webhook.hikari_strict_pool_cap` to 0% first, and execute ArgoCD rollback to v4.12.2 if 504s persist >2m.',
            options: [
              {
                label: 'Flip kill-switch `webhook.hikari_strict_pool_cap` to 0% in Part 23 and prep `argocd app rollback svc-webhook-dispatcher-prod 4122 --prune`.',
                quality: 'OPTIMAL', pts: 25, trustDelta: +10, stabDelta: +32,
                feedback: 'Spot on! Runtime kill-switch gives immediate relief within seconds, backed by a clean GitOps rollback to verified v4.12.2 (<3m RTO).'
              },
              {
                label: 'Ask Platform Eng to write, review, and merge a brand-new v4.12.4 code patch from scratch while leaving v4.12.3 live.',
                quality: 'POOR', pts: 8, trustDelta: -14, stabDelta: -12,
                feedback: 'Mitigate first, fix forward second! Waiting 45+ minutes for a fresh CI/CD build prolongs a live P0 outage when rollback is available.'
              },
              {
                label: 'SSH into RDS Postgres primary and manually run `ALTER SYSTEM SET max_connections = 2000` without CAB.',
                quality: 'BLUNDER', pts: 0, trustDelta: -10, stabDelta: -28,
                feedback: 'Dangerous! Unchecked Postgres `max_connections` risks OOMing the primary RDS node and causes severe Config Drift (Part 33).'
              },
              {
                label: 'Scale down `batchConcurrency` on a single staging pod first to test before touching production.',
                quality: 'RISKY', pts: 14, trustDelta: -6, stabDelta: +4,
                feedback: 'Too slow during an active P0—v4.12.2 was already running cleanly in prod 15 minutes ago, so rollback/kill-switch is much safer.'
              }
            ]
          },
          {
            title: 'Stage 3 — 15-Minute Customer & Statuspage Communication',
            telemetry: 'Post-Mitigation (T+4m): 5xx Rate dropping 6.3% -> 0.4% | HikariCP Pool: 52/250 | DLQ Replay: 1,420/1,420 queued events draining cleanly',
            commsCue: 'Comms Cadence Timer: 14m 10s elapsed. Statuspage & Case #00491822 need an external update NOW.',
            hint: 'Track B Customer-Safe rule: Never expose internal Jira IDs, ArgoCD CLI, or pool class names. Confirm zero data loss + next update ETA.',
            options: [
              {
                label: 'Post calm customer-safe update: confirm mitigation applied, latency normalizing, 100% of queued webhooks replaying with zero loss, next check in 15m.',
                quality: 'OPTIMAL', pts: 25, trustDelta: +14, stabDelta: +12,
                feedback: 'Outstanding comms! Transparent, empathetic, zero internal jargon leaked, confirms data safety, and sets a clear 15-minute expectation.'
              },
              {
                label: 'Paste the exact `argocd app rollback` command, `HikariPool-1` stack trace, and `ENG-4419` Jira ticket into the public Statuspage.',
                quality: 'POOR', pts: 6, trustDelta: -15, stabDelta: +4,
                feedback: 'Public Track Leakage Violation! Exposing internal tooling, pool configs, and Jira keys violates security hygiene (Part 36 & Part 41).'
              },
              {
                label: 'Immediately mark Case #00491822 "Resolved" since 5xx just dipped below 1% for 30 seconds.',
                quality: 'RISKY', pts: 12, trustDelta: -8, stabDelta: +2,
                feedback: 'Premature closure! Hold in `Monitoring` until DLQ replay completes and p99 stays healthy for a full 15-minute soak.'
              },
              {
                label: 'Wait until the full 48-hour Post-Incident Review is written before updating Acme FinTech.',
                quality: 'BLUNDER', pts: 0, trustDelta: -25, stabDelta: 0,
                feedback: 'Breaking the 15-minute P0 comms cadence creates executive escalations even when the technical fix succeeded.'
              }
            ]
          },
          {
            title: 'Stage 4 — Recovery Verification & ITIL Governance Closure',
            telemetry: 'Soak Complete (T+20m): p99 = 240ms | 5xx = 0.02% | DLQ = 0 | Part 21 SLO Error Budget = 18% (Feature Freeze Triggered)',
            commsCue: 'Growth Product PM asks: "Since webhooks are green now, can we ship our v4.13.0 custom header feature release at 4 PM today?"',
            hint: 'Respect Part 21 SLO Feature Freeze (<20% budget), log PRB-1001 + KE-0042, and keep PIR blameless.',
            options: [
              {
                label: 'Enforce Part 21 SLO Feature Freeze (defer non-critical v4.13.0), queue Emergency hotfix RFC + PgBouncer CAPA, and open a blameless PIR.',
                quality: 'OPTIMAL', pts: 25, trustDelta: +10, stabDelta: +14,
                feedback: 'Master-level SRE governance! Protecting the 18% error budget, capturing KEDB/CAPA guardrails, and keeping the PIR blameless prevents repeat outages.'
              },
              {
                label: 'Approve v4.13.0 for 4 PM peak traffic since the rollback worked and the PM says it is a small PR.',
                quality: 'BLUNDER', pts: 0, trustDelta: -16, stabDelta: -22,
                feedback: 'Violates both the Part 21 SLO Feature Freeze and Part 27 Peak Settlement Blackout (BLK-01)!'
              },
              {
                label: 'Close the incident and email the engineer who merged v4.12.3 noting "human error" caused the outage.',
                quality: 'POOR', pts: 5, trustDelta: -8, stabDelta: -4,
                feedback: 'Fails Google SRE Blameless PIR standards (Part 28)! Focus on the missing CI pool-ratio guardrail rather than blaming an individual.'
              },
              {
                label: 'Mark incident Resolved and skip Problem/KEDB logging since the rollback already cleared alerts.',
                quality: 'RISKY', pts: 12, trustDelta: +2, stabDelta: -6,
                feedback: 'Skipping Problem RCA and KEDB leaves the team blind if another service ships a similar pool-ratio mismatch.'
              }
            ]
          }
        ]
      },
      {
        id: 'SIM-02',
        title: 'Okta SCIM Clinical Staff SAML HTTP 401 Login Loop',
        severity: 'P1',
        service: 'svc-sso-gateway',
        account: 'Kinetix Health Systems (42 Newly Provisioned Clinicians)',
        timeLimitSec: 240,
        difficulty: 'Medium',
        kbRef: 'KB-102 / KE-0043',
        ragQuery: 'Okta SCIM SAML 401 NameID unspecified redirect loop',
        briefing: 'Kinetix Health CIO escalated P1 Case #00491825: 42 newly SCIM-provisioned clinical staff starting morning shift are trapped in a 302/401 login redirect loop, while existing doctors log in normally.',
        stages: [
          {
            title: 'Stage 1 — Isolate Symptom Pattern & Collect Clean Evidence',
            telemetry: 'POST /sso/saml/callback returning 401 (2.7% error rate) | Existing JWT sessions unaffected | svc-sso-gateway v3.9.1 rolled out 3h ago',
            commsCue: 'Kinetix Health IT Admin: "Half our new ER nurses cannot open patient dashboards! Is Okta down?"',
            hint: 'Check KB-102: Inspect Log Clusterer for `SAML_NAMEID_FORMAT_MISMATCH` and request a scrubbed SAML Tracer capture.',
            options: [
              {
                label: 'Check Part 17 Log Clusterer for `/sso/saml/callback` 401 reason codes & correlate with v3.9.1 while requesting a SAML Tracer capture.',
                quality: 'OPTIMAL', pts: 34, trustDelta: +10, stabDelta: +12,
                feedback: 'Fastest path to truth! Log Clusterer immediately surfaces `SAML_NAMEID_FORMAT_MISMATCH` (`unspecified` vs `emailAddress`) introduced in v3.9.1.'
              },
              {
                label: 'Tell the customer to reset passwords for all 42 clinicians and clear Chrome cache.',
                quality: 'POOR', pts: 6, trustDelta: -18, stabDelta: -6,
                feedback: 'Wastes critical hospital onboarding minutes—SAML 401 loops after IdP assertion happen server-side, not due to browser cache.'
              },
              {
                label: 'Temporarily disable SAML signature validation globally so anyone can log in quickly.',
                quality: 'BLUNDER', pts: 0, trustDelta: -25, stabDelta: -30,
                feedback: 'Critical security breach! Disabling SAML signature verification opens an authentication bypass across every healthcare tenant.'
              },
              {
                label: 'Escalate blindly to L3 IAM Engineering with zero logs or SAML assertion details.',
                quality: 'RISKY', pts: 14, trustDelta: -8, stabDelta: -2,
                feedback: 'Creates L2↔L3 ping-pong delay (Part 39) while clinicians remain locked out.'
              }
            ]
          },
          {
            title: 'Stage 2 — Restore Clinician Access Safely',
            telemetry: 'Confirmed: v3.9.1 flag `saml.enforce_email_nameid_only` rejects Okta SCIM `urn:oasis:names:tc:SAML:1.1:nameid-format:unspecified`.',
            commsCue: 'Kinetix IT Admin: "We need these 42 clinicians logged in within 10 minutes — can you fix this on your end or ours?"',
            hint: 'KB-102 Step 4–5: Kill flag `saml.enforce_email_nameid_only` for instant relief AND share the Okta Admin Name ID = `EmailAddress` steps.',
            options: [
              {
                label: 'Disable runtime kill-switch `saml.enforce_email_nameid_only` for immediate relief AND send Track B Okta Admin `EmailAddress` guide.',
                quality: 'OPTIMAL', pts: 33, trustDelta: +16, stabDelta: +34,
                feedback: 'Zero-downtime recovery! Clinicians sign in immediately while giving Kinetix IT a clean permanent Okta configuration path.'
              },
              {
                label: 'Insist Kinetix reconfigure their enterprise Okta production tenant first and refuse to relax the new v3.9.1 flag.',
                quality: 'POOR', pts: 10, trustDelta: -16, stabDelta: +4,
                feedback: 'Rigid and customer-hostile—your v3.9.1 release introduced a breaking strictness change without shadow-mode telemetry.'
              },
              {
                label: 'Manually create 42 local username/password bypass accounts and email credentials in plain text.',
                quality: 'BLUNDER', pts: 0, trustDelta: -20, stabDelta: -18,
                feedback: 'Violates HIPAA & Part 05 Security Hygiene! Never email plaintext credentials or bypass enterprise SSO.'
              },
              {
                label: 'Schedule a Normal CAB RFC for next Tuesday to revert v3.9.1.',
                quality: 'RISKY', pts: 12, trustDelta: -14, stabDelta: -4,
                feedback: 'Leaving 42 clinicians blocked until next week on a P1 healthcare incident misses SLA badly.'
              }
            ]
          },
          {
            title: 'Stage 3 — Permanent Fix & Deflection Capture',
            telemetry: 'All 42 Kinetix clinicians logged in cleanly | 401 rate back to 0.01% | 2 other Okta tenants just opened similar tickets.',
            commsCue: 'Support Queue: Two more Okta customers just filed tickets with the exact same `SAML_NAMEID_FORMAT_MISMATCH` error.',
            hint: 'Publish KEDB KE-0043 + Track B KB-102 for instant deflection and queue v3.9.2 soft-fallback RFC (CHG-3002).',
            options: [
              {
                label: 'Publish Verified Known Error (KE-0043) + Customer-Safe KB-102 to deflect incoming tickets, and queue CHG-3002 (v3.9.2 soft-fallback parser).',
                quality: 'OPTIMAL', pts: 33, trustDelta: +12, stabDelta: +16,
                feedback: 'Closes the full ITIL v4 loop! Incoming Okta cases are deflected in seconds and v3.9.2 prevents future regressions.'
              },
              {
                label: 'Reply manually to each ticket one by one without updating KEDB or Problem Management.',
                quality: 'RISKY', pts: 15, trustDelta: +2, stabDelta: -2,
                feedback: 'Works short-term, but wastes team capacity and risks inconsistent advice across shifts.'
              },
              {
                label: 'Close the tickets without mentioning the permanent v3.9.2 fix or verifying Okta settings.',
                quality: 'POOR', pts: 8, trustDelta: -10, stabDelta: -6,
                feedback: 'Customers will hit the same error again if strict mode is re-enabled later.'
              },
              {
                label: 'Disable Okta SCIM integration globally across all tenants.',
                quality: 'BLUNDER', pts: 0, trustDelta: -24, stabDelta: -22,
                feedback: 'Massive over-reaction that breaks user provisioning for healthy enterprise customers.'
              }
            ]
          }
        ]
      },
      {
        id: 'SIM-03',
        title: 'Envoy Edge HTTP/2 Rapid Reset + CISA KEV (CVE-2026-31842)',
        severity: 'P0',
        service: 'svc-api-edge',
        account: 'Global Multi-Region Fleet (BOM-02 Edge PoP)',
        timeLimitSec: 270,
        difficulty: 'Hard',
        kbRef: 'CVE-2026-31842 / DRF-02',
        ragQuery: 'CVE-2026-31842 Envoy HTTP/2 maxConcurrentStreams WAF mitigation',
        briefing: 'SecOps & Part 29 just flagged CISA KEV CVE-2026-31842 (CVSS 9.1) actively exploited in the wild! BOM-02 Envoy listeners are spiking 88% RAM and returning HTTP 503s due to drifted `maxConcurrentStreams: 1000`.',
        stages: [
          {
            title: 'Stage 1 — Immediate Edge Containment (Stop the Bleeding)',
            telemetry: 'BOM-02 Envoy v1.31.2 | RAM: 89% | HTTP/2 CONTINUATION frames surge | Part 33 Drift: maxConcurrentStreams=1000 (Golden=100)',
            commsCue: 'CISO & Heritage Bancorp Security Desk asking if customer APIs are exposed to active DoS exploitation.',
            hint: 'Apply AWS WAF stream rate-limit + reconcile BOM-02 config drift back to `maxConcurrentStreams=100` immediately.',
            options: [
              {
                label: 'Enable AWS WAF HTTP/2 rate-based rule AND reconcile BOM-02 Envoy config drift back to golden `maxConcurrentStreams=100`.',
                quality: 'OPTIMAL', pts: 34, trustDelta: +12, stabDelta: +34,
                feedback: 'Decisive SecOps containment! Dropping stream concurrency from 1000 to 100 plus WAF filtering neutralizes the HPACK memory exhaustion vector immediately.'
              },
              {
                label: 'Wait for next week\'s Normal CAB meeting before touching BOM-02 Envoy config.',
                quality: 'BLUNDER', pts: 0, trustDelta: -24, stabDelta: -28,
                feedback: 'CISA KEV Critical CVEs carry a 24-hour Emergency SLA—waiting leaves production edge exposed to active exploitation!'
              },
              {
                label: 'Shut down BOM-02 entirely without draining traffic to FRA-01/US-East.',
                quality: 'POOR', pts: 6, trustDelta: -16, stabDelta: -18,
                feedback: 'Hard-killing an active PoP without DNS/anycast draining drops live APAC traffic unnecessarily.'
              },
              {
                label: 'Add more RAM to BOM-02 Envoy nodes and leave `maxConcurrentStreams=1000` untouched.',
                quality: 'RISKY', pts: 12, trustDelta: -4, stabDelta: +4,
                feedback: 'Attack traffic scales faster than vertical RAM bumps—you must cap HTTP/2 streams and patch to Envoy 1.31.4.'
              }
            ]
          },
          {
            title: 'Stage 2 — Emergency Patch Governance (24h Critical SLA)',
            telemetry: 'BOM-02 RAM stabilized at 46% under WAF guard | Envoy 1.31.4 patched container image verified in staging',
            commsCue: 'Edge SRE: "Envoy 1.31.4 container passed staging smoke tests. How do we ship to prod?"',
            hint: 'Queue an Emergency ECAB RFC (Part 26) with canary rollout + verified rollback tag.',
            options: [
              {
                label: 'Fast-track an Emergency ECAB RFC (Part 26) to canary-deploy Envoy 1.31.4 (10% → 100%) with Part 19 Synthetics verification and instant image rollback.',
                quality: 'OPTIMAL', pts: 33, trustDelta: +10, stabDelta: +24,
                feedback: 'Gold-standard ITIL Emergency Change! Fast enough to beat the 24-hour Critical CVE SLA while preserving full auditability and canary safety.'
              },
              {
                label: 'Push Envoy 1.31.4 straight to 100% of global PoPs manually via `kubectl set image` without logging an RFC.',
                quality: 'POOR', pts: 8, trustDelta: -6, stabDelta: -10,
                feedback: 'Bypasses CAB audit controls, causes GitOps drift, and risks global simultaneous outage if a regression exists.'
              },
              {
                label: 'Mark CVE-2026-31842 as "Accepted Risk" permanently because WAF is currently blocking bursts.',
                quality: 'BLUNDER', pts: 0, trustDelta: -18, stabDelta: -14,
                feedback: 'WAF is a compensating control, never a permanent substitute for patching an actively exploited CISA KEV vulnerability.'
              },
              {
                label: 'Delay Envoy 1.31.4 for 30 days to bundle it with quarterly OS upgrades.',
                quality: 'RISKY', pts: 10, trustDelta: -12, stabDelta: -6,
                feedback: 'Breaches your 24-hour Critical Patch SLA and fails enterprise SOC2 security audits.'
              }
            ]
          },
          {
            title: 'Stage 3 — Enterprise Trust & VEX Attestation',
            telemetry: 'Envoy 1.31.4 live across 100% PoPs | SBOM Scanner: CLEAN | Synthetics: 6/6 PoPs Green',
            commsCue: 'Rohan Kulkarni (CISO, Heritage Bancorp): "Can you confirm in writing that our tenant was not breached and Envoy is patched?"',
            hint: 'Use Part 29 Customer Security Bulletin + CycloneDX VEX attestation confirming zero data exposure and Envoy 1.31.4 completion.',
            options: [
              {
                label: 'Send a concise Customer Security Bulletin + CycloneDX VEX attestation confirming active WAF mitigation, zero data exposure, and Envoy 1.31.4 patch verification.',
                quality: 'OPTIMAL', pts: 33, trustDelta: +18, stabDelta: +10,
                feedback: 'Executive trust builder! Providing a verifiable VEX attestation directly answers CISO audit requirements cleanly.'
              },
              {
                label: 'Tell Heritage Bancorp "We cannot comment on CVEs" and close the ticket.',
                quality: 'POOR', pts: 4, trustDelta: -22, stabDelta: 0,
                feedback: 'Triggers immediate vendor-risk escalation and jeopardizes a $310k Enterprise renewal.'
              },
              {
                label: 'Send raw unredacted AWS WAF logs containing other customers\' IP addresses as proof.',
                quality: 'BLUNDER', pts: 0, trustDelta: -30, stabDelta: 0,
                feedback: 'Severe multi-tenant confidentiality breach (Auto-Fail Security Hygiene)!'
              },
              {
                label: 'Send a casual 1-line Slack message saying "all good now" without version numbers or attestation.',
                quality: 'RISKY', pts: 14, trustDelta: -4, stabDelta: 0,
                feedback: 'Enterprise CISOs need formal version proof (`Envoy 1.31.4`) and confirmation of zero data exposure for compliance records.'
              }
            ]
          }
        ]
      },
      {
        id: 'SIM-04',
        title: 'CSV Export HTTP 502 (OOMKilled Exit 137) & RDS Read Spike',
        severity: 'P1',
        service: 'svc-sf-sync-bridge',
        account: 'Nordic Freight Group ($290k ARR — Renewal in 49 Days)',
        timeLimitSec: 240,
        difficulty: 'Medium',
        kbRef: 'KB-103 / KE-0044',
        ragQuery: 'CSV export 502 OOMKilled Exit 137 streaming read replica',
        briefing: 'Nordic Freight Group is running their annual 185k-row UTF-8 compliance export ahead of their January renewal. Every attempt crashes after 5 seconds with HTTP 502 while primary RDS CPU jumps to 87%.',
        stages: [
          {
            title: 'Stage 1 — Diagnose Pod Exit Code & DB Impact',
            telemetry: 'Pod sf-sync-export-9a1d: OOMKilled (Exit 137) at 2048Mi | Primary RDS CPU: 87% | Config Drift: `inMemoryBuffer=true`, `readReplicaEnabled=false`',
            commsCue: 'Henrik Lindqvist (Nordic Freight): "Our finance audit needs this UTF-8 report today — why is your portal throwing 502 Bad Gateway?"',
            hint: 'Check KB-103: Exit 137 proves container OOM from in-memory buffering; confirm read-replica flag drifted off.',
            options: [
              {
                label: 'Identify Exit 137 OOM from v2.14.4 in-memory UTF-8 buffering + primary RDS query hit; disable `export.csv_in_memory_buffer` and route SELECTs to `rds-pg-replica-01`.',
                quality: 'OPTIMAL', pts: 34, trustDelta: +12, stabDelta: +28,
                feedback: 'Pinpoint SRE triage! Disabling the heap buffer and offloading heavy reads to `rds-pg-replica-01` immediately protects both the export pods and primary RDS.'
              },
              {
                label: 'Tell Nordic Freight that 502 means their corporate proxy is dropping the download.',
                quality: 'POOR', pts: 5, trustDelta: -20, stabDelta: -10,
                feedback: 'Incorrect blame-shift—Kubernetes already confirmed `OOMKilled (Exit 137)` on your own export worker pod.'
              },
              {
                label: 'Run `DELETE FROM webhook_deliveries` on primary RDS to free up database CPU.',
                quality: 'BLUNDER', pts: 0, trustDelta: -30, stabDelta: -35,
                feedback: 'Catastrophic data destruction! Never delete production transactional tables to chase a reporting query spike.'
              },
              {
                label: 'Increase pod replica count from 2 to 20 without changing the 2048Mi memory limit.',
                quality: 'RISKY', pts: 12, trustDelta: -4, stabDelta: -6,
                feedback: 'Horizontal replicas do not fix a single-request heap OOM (>2048Mi per worker) and can actually multiply RDS primary load!'
              }
            ]
          },
          {
            title: 'Stage 2 — Unblock Customer Audit Immediately',
            telemetry: 'Primary RDS CPU back down to 39% | Permanent streaming cursor (CHG-3003) deploys tonight at 22:00 IST',
            commsCue: 'Henrik Lindqvist: "Can we get the UTF-8 Nordic characters exported before 5 PM CET today?"',
            hint: 'Share KB-103 / KE-0044 workaround: split into 30-day date ranges (<80k rows/file) OR offer to generate the split files directly.',
            options: [
              {
                label: 'Deliver KEDB KE-0044 workaround (split into 30-day windows <80k rows preserving UTF-8 BOM) and proactively offer to generate the split files while CHG-3003 ships tonight.',
                quality: 'OPTIMAL', pts: 33, trustDelta: +18, stabDelta: +14,
                feedback: 'White-glove renewal save! Unblocks Nordic Freight\'s audit today while clearly setting the timeline for tonight\'s permanent streaming fix.'
              },
              {
                label: 'Tell them to wait until tomorrow morning and hope their finance audit deadline moves.',
                quality: 'POOR', pts: 8, trustDelta: -16, stabDelta: 0,
                feedback: 'Unacceptable for a $290k renewal account when a clean verified workaround exists in KEDB.'
              },
              {
                label: 'Strip all Nordic UTF-8 characters so the file becomes smaller and hope they don\'t notice.',
                quality: 'BLUNDER', pts: 0, trustDelta: -26, stabDelta: -4,
                feedback: 'Corrupting customer financial/compliance data breaks audit integrity and trust.'
              },
              {
                label: 'Raise container RAM to 32GB on prod without checking node capacity in Part 22.',
                quality: 'RISKY', pts: 14, trustDelta: +2, stabDelta: -8,
                feedback: 'Over-allocating RAM risks pod scheduling `Pending` failures on EKS nodes—4096Mi + chunked streaming is the right fix.'
              }
            ]
          },
          {
            title: 'Stage 3 — Lock In Permanent Prevention',
            telemetry: 'Nordic Freight confirmed split UTF-8 exports passed finance audit! CHG-3003 streaming cursor verified at 340Mi peak RSS for 250k rows.',
            commsCue: 'Team Lead Dayanidhi: "Great save! What permanent engineering guardrail should we add to the PIR?"',
            hint: 'Add 200k-row CI memory stress test + Datadog >80% container RSS early-warning monitor.',
            options: [
              {
                label: 'Add a 200k-row CI memory-limit stress test, Datadog >80% container RSS alert, and document the streaming pattern in KB-103.',
                quality: 'OPTIMAL', pts: 33, trustDelta: +10, stabDelta: +18,
                feedback: 'Complete systemic prevention! Catches linear heap regressions in CI before they ever hit production.'
              },
              {
                label: 'Remind developers in Slack to "be more careful with large queries" and close the PIR.',
                quality: 'POOR', pts: 8, trustDelta: -4, stabDelta: -6,
                feedback: 'Good intentions are not guardrails—without automated CI stress tests and RSS monitors, OOM regressions return.'
              },
              {
                label: 'Cap all customer CSV exports permanently at 5,000 rows so pods never OOM.',
                quality: 'RISKY', pts: 10, trustDelta: -14, stabDelta: +6,
                feedback: 'Cripples enterprise reporting workflows instead of solving streaming properly.'
              },
              {
                label: 'Disable Kubernetes memory limits completely on all microservices.',
                quality: 'BLUNDER', pts: 0, trustDelta: -10, stabDelta: -24,
                feedback: 'Unbounded pods can OOM-kill the entire underlying EKS worker node, turning a P1 export bug into a P0 cluster outage.'
              }
            ]
          }
        ]
      }
    ];
  }

  function buildSeedRuns() {
    const now = Date.now();
    const hr = 3600 * 1000;
    return [
      { id: 'RUN-801', scenarioId: 'SIM-01', title: 'Webhook Dispatcher HTTP 504 Storm', severity: 'P0', trainee: 'Dayanidhi', score: 96, grade: 'S', trust: 98, stability: 96, elapsedSec: 118, hintsUsed: 0, slaBreached: false, completedAt: new Date(now - 6 * hr).toISOString() },
      { id: 'RUN-802', scenarioId: 'SIM-02', title: 'Okta SCIM Clinical Staff SAML 401 Loop', severity: 'P1', trainee: 'Bhavana',   score: 94, grade: 'S', trust: 96, stability: 95, elapsedSec: 104, hintsUsed: 0, slaBreached: false, completedAt: new Date(now - 10 * hr).toISOString() },
      { id: 'RUN-803', scenarioId: 'SIM-04', title: 'CSV Export HTTP 502 (OOMKilled Exit 137)', severity: 'P1', trainee: 'Misba',    score: 92, grade: 'A', trust: 94, stability: 92, elapsedSec: 112, hintsUsed: 1, slaBreached: false, completedAt: new Date(now - 18 * hr).toISOString() },
      { id: 'RUN-804', scenarioId: 'SIM-03', title: 'Envoy Edge HTTP/2 Rapid Reset (KEV)',     severity: 'P0', trainee: 'Misba',    score: 88, grade: 'A', trust: 88, stability: 90, elapsedSec: 165, hintsUsed: 1, slaBreached: false, completedAt: new Date(now - 29 * hr).toISOString() }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let clockTimer = null;
  let scenarios = buildSeedScenarios();
  let runHistory = buildSeedRuns();

  const ui = {
    tab: 'lobby', // 'lobby' | 'arena' | 'leaderboard' | 'builder'
    activeRun: null, // { scenarioId, trainee, stageIdx, startedAtMs, timeLimitSec, trust, stability, rawPts, maxPts, hintsUsed, showHint, ragSnippet, decisions: [], finished: false, lastFeedback: null }
    selectedScenarioId: 'SIM-01',
    traineeName: '',
    // Builder inputs
    bTitle: '',
    bSev: 'P1',
    bSvc: 'svc-api-edge',
    bAccount: 'Enterprise Fleet',
    bTimeSec: 240,
    bBrief: '',
    bQ1: '',
    bOptGood: '',
    bOptBad: '',
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (sim- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('sim-styles')) return;
    const style = document.createElement('style');
    style.id = 'sim-styles';
    style.textContent = `
      .sim-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .sim-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .sim-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .sim-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .sim-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .sim-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .sim-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .sim-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .sim-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .sim-stat-val { font-family: var(--font-display); font-size: 24px; font-weight: 800; margin: 5px 0 3px; }
      .sim-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .sim-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .sim-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .sim-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .sim-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .sim-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .sim-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .sim-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .sim-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 15px; }
      .sim-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .sim-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

      /* Live War Room HUD */
      .sim-hud {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px;
        padding: 14px 16px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-strong);
      }
      .sim-hud-box { display: flex; flex-direction: column; gap: 5px; }
      .sim-hud-lbl { font-size: 10.5px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); }
      .sim-hud-num { font-family: var(--font-mono); font-size: 22px; font-weight: 900; }

      .sim-telemetry {
        padding: 11px 14px; border-radius: 11px; background: rgba(15, 23, 42, 0.78);
        border: 1px solid rgba(56, 189, 248, 0.35); color: #e2e8f0;
        font-family: var(--font-mono); font-size: 12px; line-height: 1.55;
      }
      .sim-comms-cue {
        padding: 12px 14px; border-radius: 11px; background: rgba(245, 158, 11, 0.12);
        border: 1px solid rgba(245, 158, 11, 0.42); font-size: 13px; line-height: 1.55;
      }
      .sim-hint-box {
        padding: 11px 14px; border-radius: 11px; background: rgba(124, 92, 255, 0.12);
        border: 1px solid rgba(124, 92, 255, 0.38); font-size: 12.5px; line-height: 1.55;
      }

      /* Decision Option Cards */
      .sim-opt-list { display: flex; flex-direction: column; gap: 9px; }
      .sim-opt-btn {
        width: 100%; padding: 13px 16px; border-radius: 13px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); text-align: left;
        font-size: 13.5px; line-height: 1.5; cursor: pointer; display: flex; gap: 11px; align-items: flex-start;
        transition: transform 150ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .sim-opt-btn:hover:not(:disabled) {
        transform: translateY(-2px); border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.12);
      }
      .sim-opt-key {
        flex-shrink: 0; width: 26px; height: 26px; border-radius: 8px;
        background: var(--bg-input); border: 1px solid var(--border-subtle);
        display: inline-flex; align-items: center; justify-content: center;
        font-family: var(--font-mono); font-size: 12px; font-weight: 800; color: var(--accent-primary);
      }

      .sim-feedback-box {
        padding: 15px 18px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-strong); border-left: 5px solid var(--status-ok);
        display: flex; flex-direction: column; gap: 9px;
      }
      .sim-feedback-box.q-RISKY { border-left-color: var(--status-warn); }
      .sim-feedback-box.q-POOR, .sim-feedback-box.q-BLUNDER { border-left-color: var(--status-crit); }

      .sim-grade-hero {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 20px 24px; border-radius: 16px; background: var(--bg-elevated);
        border: 1px solid var(--accent-primary);
      }
      .sim-grade-circle {
        width: 74px; height: 74px; border-radius: 18px; background: var(--accent-gradient);
        color: #fff; font-family: var(--font-display); font-size: 36px; font-weight: 900;
        display: inline-flex; align-items: center; justify-content: center; box-shadow: var(--accent-glow);
      }

      .sim-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .sim-bar-fill { height: 100%; border-radius: 999px; transition: width 320ms var(--ease-spring); }

      .sim-table-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .sim-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .sim-table th {
        text-align: left; padding: 10px 12px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }
      .sim-table td { padding: 10px 12px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }

      .sim-input, .sim-select, .sim-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .sim-textarea { min-height: 76px; resize: vertical; line-height: 1.5; }
      .sim-input:focus, .sim-select:focus, .sim-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .sim-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; max-height: 310px; overflow-y: auto;
      }

      .sim-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .sim-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .sim-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .sim-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .sim-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .sim-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .sim-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .sim-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .sim-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .sim-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .sim-danger-btn {
        padding: 8px 15px; border-radius: 999px; border: 1px solid rgba(244, 63, 94, 0.65);
        background: linear-gradient(135deg, #e11d48, #f43f5e); color: #ffffff;
        font-size: 12.5px; font-weight: 700; cursor: pointer;
      }
      .sim-danger-btn:hover:not(:disabled) { filter: brightness(1.08); transform: translateY(-1px); }

      @media (max-width: 900px) {
        .sim-wrap { gap: 14px; }
        .sim-header { padding: 16px; }
        .sim-header h2 { font-size: 17px; }
        .sim-toolbar { width: 100%; }
        .sim-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .sim-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .sim-stat { padding: 13px 14px; }
        .sim-stat-val { font-size: 19px; }
        .sim-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .sim-tabs::-webkit-scrollbar { display: none; }
        .sim-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .sim-grid, .sim-split, .sim-form-grid { grid-template-columns: 1fr; }
        .sim-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. CLOCK LOOP, SCORER, GRADE ENGINE & VAULT PERSISTENCE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a?.displayName || a?.name).filter(Boolean);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
  }

  function formatMmSs(totalSec) {
    const neg = totalSec < 0;
    const abs = Math.abs(Math.floor(totalSec));
    const mm = String(Math.floor(abs / 60)).padStart(2, '0');
    const ss = String(abs % 60).padStart(2, '0');
    return `${neg ? '-' : ''}${mm}:${ss}`;
  }

  function computeRunRemaining(run) {
    if (!run) return 0;
    const endMs = run.finishedAtMs || Date.now();
    const elapsed = Math.floor((endMs - run.startedAtMs) / 1000);
    return { elapsed, remaining: run.timeLimitSec - elapsed };
  }

  function updateClockInPlace() {
    if (!activeContainer || !ui.activeRun || ui.activeRun.finished) return;
    const el = activeContainer.querySelector('#simLiveClock');
    if (!el) return;
    const { remaining } = computeRunRemaining(ui.activeRun);
    el.textContent = remaining >= 0 ? formatMmSs(remaining) : `BREACH ${formatMmSs(remaining)}`;
    el.style.color = remaining <= 30 ? 'var(--status-crit)' : remaining <= 75 ? 'var(--status-warn)' : 'var(--status-ok)';
  }

  function startClockLoop() {
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(updateClockInPlace, 1000);
  }

  function computeGrade(score) {
    if (score >= 94) return 'S';
    if (score >= 85) return 'A';
    if (score >= 75) return 'B';
    if (score >= 60) return 'C';
    return 'D';
  }

  function computeFinalRunScore(run) {
    const { elapsed, remaining } = computeRunRemaining(run);
    const decisionPct = run.maxPts > 0 ? Math.round((run.rawPts / run.maxPts) * 100) : 0;
    const hintPenalty = run.hintsUsed * 5;
    const slaPenalty = remaining < 0 ? 12 : 0;
    const speedBonus = remaining >= run.timeLimitSec * 0.45 ? 4 : 0;
    const composite = Math.max(0, Math.min(100, Math.round(decisionPct * 0.65 + run.trust * 0.18 + run.stability * 0.17 - hintPenalty - slaPenalty + speedBonus)));
    return { composite, grade: computeGrade(composite), elapsed, slaBreached: remaining < 0 };
  }

  function buildAarMarkdown(run, scenario) {
    const fin = computeFinalRunScore(run);
    return [
      `# Timed Outage Simulator — After-Action Report (AAR)`,
      `**Scenario:** ${scenario.id} — ${scenario.title} (${scenario.severity} | \`${scenario.service}\`)`,
      `**Responder:** ${run.trainee} | **Composite Score:** ${fin.composite}/100 (**Grade ${fin.grade}**) | **Time:** ${formatMmSs(fin.elapsed)} / ${formatMmSs(run.timeLimitSec)}`,
      `**Final Gauges:** Customer Trust ${run.trust}% | Service Stability ${run.stability}% | Hints Used: ${run.hintsUsed} | SLA Breached: ${fin.slaBreached ? 'YES' : 'NO'}`,
      ``,
      `## Stage-by-Stage Decision Audit`,
      ...run.decisions.map((d, i) => [
        `### ${i + 1}. ${d.stageTitle}`,
        `- **Choice (${d.quality} • +${d.pts} pts):** ${d.choiceLabel}`,
        `- **Impact:** Trust ${d.trustDelta >= 0 ? '+' : ''}${d.trustDelta}% | Stability ${d.stabDelta >= 0 ? '+' : ''}${d.stabDelta}%`,
        `- **SRE / ITIL Rationale:** ${d.feedback}`
      ].join('\n'))
    ].join('\n\n');
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('sim_state_v1');
        if (saved) {
          if (Array.isArray(saved.scenarios) && saved.scenarios.length) scenarios = saved.scenarios;
          if (Array.isArray(saved.runHistory) && saved.runHistory.length) runHistory = saved.runHistory;
        }
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('sim_state_v1', { scenarios, runHistory: runHistory.slice(0, 60) }, { pinned: true });
    }
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const OpsIncidentSim = {
    async ready() { await hydrate(); return { scenarios: scenarios.slice(), runHistory: runHistory.slice() }; },
    listScenarios: () => scenarios.slice(),
    listRuns: () => runHistory.slice(),
    getReadinessAvg: () => runHistory.length ? Math.round(runHistory.reduce((a, r) => a + r.score, 0) / runHistory.length) : 0
  };
  window.OpsIncidentSim = OpsIncidentSim;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const team = getTeamNames();
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    if (!ui.traineeName) ui.traineeName = user.name || team[0];
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    const avgScore = runHistory.length ? Math.round(runHistory.reduce((a, r) => a + r.score, 0) / runHistory.length) : 0;
    const sRankCount = runHistory.filter((r) => r.grade === 'S' || r.grade === 'A').length;
    const zeroBreachPct = runHistory.length ? Math.round((runHistory.filter((r) => !r.slaBreached).length / runHistory.length) * 100) : 100;

    activeContainer.innerHTML = `
      <div class="sim-wrap">
        <!-- HEADER -->
        <section class="sim-header">
          <div>
            <h2>
              🔥 Timed P0/P1 Outage Simulator
              <span class="sim-badge sim-b-info">HUB 7 • 3/5 LIVE</span>
              <span class="sim-badge ${ui.activeRun && !ui.activeRun.finished ? 'sim-b-crit' : 'sim-b-ok'}">
                ${ui.activeRun && !ui.activeRun.finished ? '⏱️ LIVE DRILL IN PROGRESS' : `READINESS ${avgScore}%`}
              </span>
            </h2>
            <p>Train under realistic SLA countdown pressure across branching P0/P1 outage scenarios—measuring technical accuracy, customer trust, and ITIL discipline.</p>
          </div>
          <div class="sim-toolbar">
            <select id="simTraineeSel" class="sim-select" style="width:auto;padding:7px 11px;font-size:12.5px;">
              ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.traineeName === t ? 'selected' : ''}>Responder: ${escapeHtml(t)}</option>`).join('')}
            </select>
            <button type="button" class="btn-secondary" id="simExportCsvBtn">⬇ Training Log .csv</button>
            <button type="button" class="sim-danger-btn" id="simQuickLaunchBtn">🚨 Launch Random P0/P1 Drill</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="sim-stats">
          <div class="sim-stat">
            <div class="sim-stat-lbl">Pod Drill Readiness</div>
            <div class="sim-stat-val" style="color:${avgScore >= 85 ? 'var(--status-ok)' : 'var(--status-warn)'};">${avgScore} / 100</div>
            <div class="sim-stat-sub">${runHistory.length} simulation run(s) completed</div>
          </div>
          <div class="sim-stat">
            <div class="sim-stat-lbl">S / A-Grade Certification</div>
            <div class="sim-stat-val" style="color:var(--accent-primary);">${sRankCount} / ${runHistory.length}</div>
            <div class="sim-stat-sub">Incident Commander ready threshold ≥ 85</div>
          </div>
          <div class="sim-stat">
            <div class="sim-stat-lbl">SLA Compliance Under Fire</div>
            <div class="sim-stat-val" style="color:var(--status-ok);">${zeroBreachPct}%</div>
            <div class="sim-stat-sub">Drills resolved inside countdown window</div>
          </div>
          <div class="sim-stat">
            <div class="sim-stat-lbl">Playbook Scenarios Loaded</div>
            <div class="sim-stat-val">${scenarios.length}</div>
            <div class="sim-stat-sub">Wired to Part 41 KB &amp; Part 42 RAG Hints</div>
          </div>
        </section>

        <!-- AI AFTER-ACTION COACH BRIEF -->
        ${ui.aiBrief ? `
          <section class="sim-card">
            <div class="sim-card-head">
              <span>🤖 AI Incident Commander After-Action Coach <span class="sim-badge sim-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="sim-mini-btn" id="simCopyAiBtn">📋 Copy</button>
                <button type="button" class="sim-mini-btn" id="simCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="sim-card-body">
              <div class="sim-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="sim-tabs">
          <button type="button" class="sim-tab ${ui.tab === 'lobby' ? 'active' : ''}" data-sim-tab="lobby">🎯 Scenario Lobby (${scenarios.length})</button>
          <button type="button" class="sim-tab ${ui.tab === 'arena' ? 'active' : ''}" data-sim-tab="arena">🚨 Live War Room Arena ${ui.activeRun && !ui.activeRun.finished ? '●' : ''}</button>
          <button type="button" class="sim-tab ${ui.tab === 'leaderboard' ? 'active' : ''}" data-sim-tab="leaderboard">🏆 Team Leaderboard (${runHistory.length})</button>
          <button type="button" class="sim-tab ${ui.tab === 'builder' ? 'active' : ''}" data-sim-tab="builder">🛠️ Author Custom Drill</button>
        </div>

        ${ui.tab === 'lobby' ? renderLobbyTab() : ''}
        ${ui.tab === 'arena' ? renderArenaTab() : ''}
        ${ui.tab === 'leaderboard' ? renderLeaderboardTab(team) : ''}
        ${ui.tab === 'builder' ? renderBuilderTab(isReadOnly) : ''}
      </div>
    `;

    wireEvents(ctx, team, user, isReadOnly);
    startClockLoop();
  }

  function renderLobbyTab() {
    return `
      <div class="sim-grid">
        ${scenarios.map((sc) => {
          const best = runHistory.filter((r) => r.scenarioId === sc.id).sort((a, b) => b.score - a.score)[0];
          return `
            <article class="sim-card" style="border-top:4px solid ${sc.severity === 'P0' ? 'var(--status-crit)' : 'var(--status-warn)'};">
              <div class="sim-card-head">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  <strong>${escapeHtml(sc.id)}</strong>
                  <span class="sim-badge ${sc.severity === 'P0' ? 'sim-b-crit' : 'sim-b-warn'}">${escapeHtml(sc.severity)}</span>
                  <span class="sim-badge sim-b-muted">${escapeHtml(sc.difficulty)}</span>
                </div>
                <span style="font-family:var(--font-mono);font-size:11.5px;color:var(--accent-primary);">⏱️ ${formatMmSs(sc.timeLimitSec)} SLA</span>
              </div>
              <div class="sim-card-body">
                <div>
                  <h3 style="margin:0 0 6px;font-size:15.5px;">${escapeHtml(sc.title)}</h3>
                  <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">
                    Service: <code>${escapeHtml(sc.service)}</code> &bull; Stages: <strong>${sc.stages.length}</strong> &bull; Ref: <code>${escapeHtml(sc.kbRef || 'SOP')}</code>
                  </div>
                  <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.55;">${escapeHtml(sc.briefing)}</div>
                </div>

                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-top:10px;border-top:1px solid var(--border-subtle);">
                  ${best
                    ? `<span class="sim-badge sim-b-ok">Best: ${best.score}% (Grade ${best.grade} • ${escapeHtml(best.trainee)})</span>`
                    : `<span class="sim-badge sim-b-muted">Unattempted</span>`}
                  <button type="button" class="btn-primary" style="padding:7px 14px;font-size:12px;" data-start-sim="${escapeHtml(sc.id)}">🚨 Start Timed Drill</button>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderArenaTab() {
    const run = ui.activeRun;
    if (!run) {
      return `
        <section class="sim-card">
          <div class="sim-card-body" style="text-align:center;padding:38px;">
            <div style="font-size:32px;margin-bottom:8px;">🚨</div>
            <strong>No Active Outage Drill Running</strong>
            <p style="margin:6px 0 14px;font-size:13px;color:var(--text-secondary);">Pick a scenario from the Scenario Lobby or click Launch Random P0/P1 Drill to start the SLA clock.</p>
            <div><button type="button" class="btn-primary" data-sim-tab="lobby">🎯 Open Scenario Lobby</button></div>
          </div>
        </section>
      `;
    }

    const scenario = scenarios.find((s) => s.id === run.scenarioId) || scenarios[0];
    const { remaining } = computeRunRemaining(run);

    // FINISHED -> AFTER-ACTION REPORT (AAR)
    if (run.finished) {
      const fin = computeFinalRunScore(run);
      return `
        <section class="sim-card">
          <div class="sim-card-head">
            <span>🏁 After-Action Report (AAR) — ${escapeHtml(scenario.id)}: ${escapeHtml(scenario.title)}</span>
            <div style="display:flex;gap:7px;flex-wrap:wrap;">
              <button type="button" class="sim-mini-btn" id="simExportAarBtn">⬇ Export AAR .md</button>
              <button type="button" class="btn-secondary" style="padding:6px 12px;font-size:12px;" id="simAiDebriefBtn" ${ui.aiBusy ? 'disabled' : ''}>
                ${ui.aiBusy ? '⏳ Coaching...' : '🤖 AI Incident Coach Debrief'}
              </button>
              <button type="button" class="btn-primary" style="padding:6px 13px;font-size:12px;" data-start-sim="${escapeHtml(scenario.id)}">↺ Re-Run Drill</button>
            </div>
          </div>
          <div class="sim-card-body">
            <div class="sim-grade-hero">
              <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
                <div class="sim-grade-circle">${fin.grade}</div>
                <div>
                  <strong style="font-size:20px;display:block;">Composite Score: ${fin.composite} / 100</strong>
                  <div style="font-size:12.5px;color:var(--text-secondary);margin-top:3px;">
                    Responder: <strong>${escapeHtml(run.trainee)}</strong> &bull; Elapsed: <code>${formatMmSs(fin.elapsed)}</code> / <code>${formatMmSs(run.timeLimitSec)}</code> &bull; Hints Used: <strong>${run.hintsUsed}</strong>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;">
                    <span class="sim-badge ${fin.slaBreached ? 'sim-b-crit' : 'sim-b-ok'}">${fin.slaBreached ? '⚠️ SLA BREACHED (-12)' : '✓ RESOLVED INSIDE SLA'}</span>
                    <span class="sim-badge sim-b-info">Customer Trust: ${run.trust}%</span>
                    <span class="sim-badge sim-b-info">Service Stability: ${run.stability}%</span>
                  </div>
                </div>
              </div>
              <button type="button" class="sim-mini-btn" data-sim-tab="leaderboard">🏆 View Team Leaderboard →</button>
            </div>

            <div style="display:flex;flex-direction:column;gap:9px;">
              <strong style="font-size:13.5px;">📋 Stage-by-Stage Decision Audit</strong>
              ${run.decisions.map((d, i) => `
                <div class="sim-feedback-box q-${escapeHtml(d.quality)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <strong style="font-size:13px;">${i + 1}. ${escapeHtml(d.stageTitle)}</strong>
                    <span class="sim-badge ${d.quality === 'OPTIMAL' ? 'sim-b-ok' : d.quality === 'RISKY' ? 'sim-b-warn' : 'sim-b-crit'}">${escapeHtml(d.quality)} (+${d.pts} pts)</span>
                  </div>
                  <div style="font-size:12.5px;font-weight:600;">Selected: ${escapeHtml(d.choiceLabel)}</div>
                  <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(d.feedback)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </section>
      `;
    }

    // ACTIVE STAGE ARENA
    const stage = scenario.stages[run.stageIdx];
    const keys = ['A', 'B', 'C', 'D'];

    return `
      <section class="sim-card">
        <div class="sim-card-head">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span class="sim-badge ${scenario.severity === 'P0' ? 'sim-b-crit' : 'sim-b-warn'}">${escapeHtml(scenario.severity)} DRILL</span>
            <span>${escapeHtml(scenario.title)}</span>
            <span class="sim-badge sim-b-muted">Stage ${run.stageIdx + 1} / ${scenario.stages.length}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="sim-mini-btn" id="simHintBtn" ${run.showHint ? 'disabled' : ''}>📖 Consult Runbook / RAG Hint (-5 pts)</button>
            <button type="button" class="sim-mini-btn" id="simAbortBtn">✕ Abort</button>
          </div>
        </div>
        <div class="sim-card-body">
          <!-- LIVE WAR ROOM HUD -->
          <div class="sim-hud">
            <div class="sim-hud-box">
              <span class="sim-hud-lbl">⏱️ SLA Countdown</span>
              <span class="sim-hud-num" id="simLiveClock" style="color:${remaining <= 30 ? 'var(--status-crit)' : remaining <= 75 ? 'var(--status-warn)' : 'var(--status-ok)'};">${formatMmSs(remaining)}</span>
            </div>
            <div class="sim-hud-box">
              <span class="sim-hud-lbl">🤝 Customer Trust (${run.trust}%)</span>
              <div class="sim-bar-track" style="margin-top:6px;"><div class="sim-bar-fill" style="width:${run.trust}%;background:${run.trust >= 70 ? 'var(--status-ok)' : run.trust >= 45 ? 'var(--status-warn)' : 'var(--status-crit)'};"></div></div>
            </div>
            <div class="sim-hud-box">
              <span class="sim-hud-lbl">⚡ Service Stability (${run.stability}%)</span>
              <div class="sim-bar-track" style="margin-top:6px;"><div class="sim-bar-fill" style="width:${run.stability}%;background:${run.stability >= 70 ? 'var(--accent-primary)' : run.stability >= 45 ? 'var(--status-warn)' : 'var(--status-crit)'};"></div></div>
            </div>
            <div class="sim-hud-box">
              <span class="sim-hud-lbl">🎯 Decision Score</span>
              <span class="sim-hud-num" style="color:var(--accent-primary);">${run.rawPts} / ${run.maxPts}</span>
            </div>
          </div>

          <h3 style="margin:0;font-size:17px;">${escapeHtml(stage.title)}</h3>

          <!-- Telemetry & Escalation Cue -->
          <div class="sim-telemetry">📡 LIVE TELEMETRY &gt; ${escapeHtml(stage.telemetry)}</div>
          <div class="sim-comms-cue">💬 <strong>Incoming Pressure:</strong> ${escapeHtml(stage.commsCue)}</div>

          ${run.showHint ? `
            <div class="sim-hint-box">
              <strong>📖 Runbook / Part 42 RAG Hint (${escapeHtml(scenario.kbRef || 'SOP')}):</strong> ${escapeHtml(stage.hint)}
              ${run.ragSnippet ? `<div style="margin-top:6px;font-family:var(--font-mono);font-size:11.5px;color:var(--text-secondary);">🧠 Live RAG Hit: ${escapeHtml(run.ragSnippet)}</div>` : ''}
            </div>
          ` : ''}

          ${run.lastFeedback ? `
            <div class="sim-feedback-box q-${escapeHtml(run.lastFeedback.quality)}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong>${run.lastFeedback.quality === 'OPTIMAL' ? '✅ Optimal Incident Action!' : run.lastFeedback.quality === 'RISKY' ? '⚠️ Risky Choice' : '🚨 Incident Anti-Pattern'}</strong>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <span class="sim-badge sim-b-info">+${run.lastFeedback.pts} pts</span>
                  <span class="sim-badge ${run.lastFeedback.trustDelta >= 0 ? 'sim-b-ok' : 'sim-b-crit'}">Trust ${run.lastFeedback.trustDelta >= 0 ? '+' : ''}${run.lastFeedback.trustDelta}%</span>
                  <span class="sim-badge ${run.lastFeedback.stabDelta >= 0 ? 'sim-b-ok' : 'sim-b-crit'}">Stability ${run.lastFeedback.stabDelta >= 0 ? '+' : ''}${run.lastFeedback.stabDelta}%</span>
                </div>
              </div>
              <div style="font-size:13px;line-height:1.55;">${escapeHtml(run.lastFeedback.feedback)}</div>
              <div style="display:flex;justify-content:flex-end;">
                <button type="button" class="btn-primary" id="simNextStageBtn">
                  ${run.stageIdx + 1 < scenario.stages.length ? 'Next Stage ▶' : '🏁 Finish & View After-Action Report'}
                </button>
              </div>
            </div>
          ` : `
            <div class="sim-opt-list">
              ${stage.options.map((opt, idx) => `
                <button type="button" class="sim-opt-btn" data-pick-opt="${idx}">
                  <span class="sim-opt-key">${keys[idx] || idx + 1}</span>
                  <span>${escapeHtml(opt.label)}</span>
                </button>
              `).join('')}
            </div>
          `}
        </div>
      </section>
    `;
  }

  function renderLeaderboardTab(team) {
    const byMember = team.map((name) => {
      const mine = runHistory.filter((r) => r.trainee.toLowerCase() === name.toLowerCase());
      const avg = mine.length ? Math.round(mine.reduce((a, r) => a + r.score, 0) / mine.length) : 0;
      const best = mine.length ? Math.max(...mine.map((r) => r.score)) : 0;
      const p0Passed = mine.filter((r) => r.severity === 'P0' && r.score >= 85).length;
      return { name, count: mine.length, avg, best, p0Passed };
    }).sort((a, b) => b.avg - a.avg);

    return `
      <div class="sim-split">
        <section class="sim-card">
          <div class="sim-card-head">
            <span>🏆 Pod Incident Commander Readiness</span>
            <button type="button" class="sim-mini-btn" id="simResetHistoryBtn">↺ Reset Demo</button>
          </div>
          <div class="sim-card-body">
            ${byMember.map((m, idx) => `
              <div style="padding:13px 15px;border-radius:13px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:7px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong style="font-size:14.5px;">#${idx + 1} 👤 ${escapeHtml(m.name)}</strong>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;">
                    <span class="sim-badge ${m.avg >= 85 ? 'sim-b-ok' : 'sim-b-warn'}">${m.avg}% Avg</span>
                    ${m.p0Passed > 0 ? '<span class="sim-badge sim-b-ai">🎖️ P0 IC READY</span>' : ''}
                  </div>
                </div>
                <div class="sim-bar-track"><div class="sim-bar-fill" style="width:${m.avg}%;background:${m.avg >= 85 ? 'var(--status-ok)' : 'var(--accent-primary)'};"></div></div>
                <div style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);">
                  Drills: ${m.count} &bull; Peak Score: ${m.best}% &bull; P0 S/A Passes: ${m.p0Passed}
                </div>
              </div>
            `).join('')}
          </div>
        </section>

        <section class="sim-card">
          <div class="sim-card-head">
            <span>📜 Recent Completed Drill Runs (${runHistory.length})</span>
            <span class="sim-badge sim-b-info">Persisted in OpsVault</span>
          </div>
          <div class="sim-card-body">
            <div class="sim-table-wrap">
              <table class="sim-table">
                <thead>
                  <tr><th>Responder</th><th>Scenario</th><th>Score</th><th>Time</th></tr>
                </thead>
                <tbody>
                  ${runHistory.slice(0, 12).map((r) => `
                    <tr>
                      <td><strong>${escapeHtml(r.trainee)}</strong></td>
                      <td>
                        <span class="sim-badge ${r.severity === 'P0' ? 'sim-b-crit' : 'sim-b-warn'}" style="font-size:9.5px;padding:1px 5px;">${escapeHtml(r.severity)}</span>
                        <span style="font-size:12px;">${escapeHtml(r.title.slice(0, 32))}</span>
                      </td>
                      <td><span class="sim-badge ${r.score >= 85 ? 'sim-b-ok' : r.score >= 70 ? 'sim-b-warn' : 'sim-b-crit'}">${r.score}% (${r.grade})</span></td>
                      <td style="font-family:var(--font-mono);font-size:11.5px;">${formatMmSs(r.elapsedSec)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function renderBuilderTab(isReadOnly) {
    return `
      <section class="sim-card">
        <div class="sim-card-head">
          <span>🛠️ Author Custom Timed Outage Drill</span>
          <span class="sim-badge sim-b-info">Saved to Pod Library</span>
        </div>
        <div class="sim-card-body">
          <div class="sim-form-grid">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Scenario Title *</label>
              <input type="text" id="simBTitle" class="sim-input" value="${escapeHtml(ui.bTitle)}" placeholder="e.g. Redis Rate-Limiter Partition Causing Global 500s" ${isReadOnly ? 'readonly' : ''} />
            </div>
            <div style="display:flex;gap:8px;">
              <div style="flex:1;">
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Severity</label>
                <select id="simBSev" class="sim-select" ${isReadOnly ? 'disabled' : ''}>
                  <option value="P0" ${ui.bSev === 'P0' ? 'selected' : ''}>P0 Critical</option>
                  <option value="P1" ${ui.bSev === 'P1' ? 'selected' : ''}>P1 High</option>
                </select>
              </div>
              <div style="flex:1;">
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">SLA Limit (sec)</label>
                <input type="number" id="simBTime" class="sim-input" min="60" max="600" value="${ui.bTimeSec}" ${isReadOnly ? 'readonly' : ''} />
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Service CI</label>
              <input type="text" id="simBSvc" class="sim-input" style="font-family:var(--font-mono);" value="${escapeHtml(ui.bSvc)}" ${isReadOnly ? 'readonly' : ''} />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Affected Account / Scope</label>
              <input type="text" id="simBAcc" class="sim-input" value="${escapeHtml(ui.bAccount)}" ${isReadOnly ? 'readonly' : ''} />
            </div>
          </div>

          <div>
            <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Incident Briefing &amp; Telemetry Cue *</label>
            <textarea id="simBBrief" class="sim-textarea" placeholder="Describe Datadog alert, error codes, and customer pressure..." ${isReadOnly ? 'readonly' : ''}>${escapeHtml(ui.bBrief)}</textarea>
          </div>

          <div class="sim-form-grid">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--status-ok);margin-bottom:4px;">✅ Optimal SRE / ITIL Action *</label>
              <input type="text" id="simBOptGood" class="sim-input" value="${escapeHtml(ui.bOptGood)}" placeholder="Exact verified mitigation & comms step..." ${isReadOnly ? 'readonly' : ''} />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--status-crit);margin-bottom:4px;">🚨 Risky / Anti-Pattern Distractor *</label>
              <input type="text" id="simBOptBad" class="sim-input" value="${escapeHtml(ui.bOptBad)}" placeholder="Common mistake trainees should avoid..." ${isReadOnly ? 'readonly' : ''} />
            </div>
          </div>

          <div style="display:flex;justify-content:flex-end;">
            <button type="button" class="btn-primary" id="simSaveBuilderBtn" ${isReadOnly ? 'disabled' : ''}>+ Publish Custom Drill Scenario</button>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function startScenario(scId, ctx) {
    const sc = scenarios.find((s) => s.id === scId) || scenarios[0];
    if (!sc) return;
    const maxPts = sc.stages.reduce((acc, st) => acc + Math.max(...st.options.map((o) => o.pts)), 0);
    ui.activeRun = {
      scenarioId: sc.id,
      trainee: ui.traineeName || 'Dayanidhi',
      stageIdx: 0,
      startedAtMs: Date.now(),
      finishedAtMs: null,
      timeLimitSec: sc.timeLimitSec || 240,
      trust: 70,
      stability: 45,
      rawPts: 0,
      maxPts,
      hintsUsed: 0,
      showHint: false,
      ragSnippet: '',
      decisions: [],
      lastFeedback: null,
      finished: false
    };
    ui.tab = 'arena';
    ui.aiBrief = null;
    ctx.toast(`🚨 Drill Started: ${sc.id} (${sc.severity}) — SLA countdown active!`);
    renderUI(ctx);
  }

  function wireEvents(ctx, team, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-sim-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.simTab; renderUI(ctx); });
    });

    q('simTraineeSel')?.addEventListener('change', (e) => { ui.traineeName = e.target.value; });

    q('simQuickLaunchBtn')?.addEventListener('click', () => {
      const pick = scenarios[Math.floor(Math.random() * scenarios.length)];
      if (pick) startScenario(pick.id, ctx);
    });

    activeContainer.querySelectorAll('[data-start-sim]').forEach((btn) => {
      btn.addEventListener('click', () => startScenario(btn.dataset.startSim, ctx));
    });

    q('simExportCsvBtn')?.addEventListener('click', () => {
      const head = 'Run ID,Scenario ID,Title,Severity,Responder,Score %,Grade,Trust %,Stability %,Elapsed Sec,Hints,SLA Breached,Completed At\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = runHistory.map((r) => [r.id, r.scenarioId, r.title, r.severity, r.trainee, r.score, r.grade, r.trust, r.stability, r.elapsedSec, r.hintsUsed, r.slaBreached ? 'YES' : 'NO', r.completedAt].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-outage-drills-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${runHistory.length} outage drill record(s) to CSV.`);
    });

    // Arena Decision Picking
    activeContainer.querySelectorAll('[data-pick-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const run = ui.activeRun;
        if (!run || run.finished || run.lastFeedback) return;
        const sc = scenarios.find((s) => s.id === run.scenarioId);
        const st = sc?.stages?.[run.stageIdx];
        const opt = st?.options?.[Number(btn.dataset.pickOpt)];
        if (!opt) return;

        run.rawPts += opt.pts;
        run.trust = Math.max(0, Math.min(100, run.trust + opt.trustDelta));
        run.stability = Math.max(0, Math.min(100, run.stability + opt.stabDelta));
        const entry = {
          stageTitle: st.title,
          choiceLabel: opt.label,
          quality: opt.quality,
          pts: opt.pts,
          trustDelta: opt.trustDelta,
          stabDelta: opt.stabDelta,
          feedback: opt.feedback
        };
        run.decisions.push(entry);
        run.lastFeedback = entry;
        renderUI(ctx);
      });
    });

    q('simNextStageBtn')?.addEventListener('click', async () => {
      const run = ui.activeRun;
      if (!run) return;
      const sc = scenarios.find((s) => s.id === run.scenarioId);
      run.lastFeedback = null;
      run.showHint = false;
      run.ragSnippet = '';

      if (run.stageIdx + 1 < sc.stages.length) {
        run.stageIdx++;
        renderUI(ctx);
        return;
      }

      // Finalize Drill & Persist to Leaderboard + Audit Trail
      run.finished = true;
      run.finishedAtMs = Date.now();
      const fin = computeFinalRunScore(run);
      const summaryRec = {
        id: 'RUN-' + (801 + runHistory.length),
        scenarioId: sc.id,
        title: sc.title,
        severity: sc.severity,
        trainee: run.trainee,
        score: fin.composite,
        grade: fin.grade,
        trust: run.trust,
        stability: run.stability,
        elapsedSec: fin.elapsed,
        hintsUsed: run.hintsUsed,
        slaBreached: fin.slaBreached,
        completedAt: new Date().toISOString()
      };
      runHistory.unshift(summaryRec);
      await persist();
      window.OpsGuard?.log('sim:drill_completed', `${run.trainee} completed ${sc.id} (${sc.severity}) -> ${fin.composite}% (Grade ${fin.grade}) in ${formatMmSs(fin.elapsed)}.`, 'info');
      window.OpsBus?.emit('sim:completed', summaryRec);
      ctx.toast(`🏁 Drill Complete! ${run.trainee} scored ${fin.composite}/100 (Grade ${fin.grade})!`);
      renderUI(ctx);
    });

    q('simHintBtn')?.addEventListener('click', () => {
      const run = ui.activeRun;
      if (!run || run.showHint) return;
      const sc = scenarios.find((s) => s.id === run.scenarioId);
      run.showHint = true;
      run.hintsUsed++;
      // Pull a real snippet from Part 42 OpsRAG if available
      if (window.OpsRAG?.search && sc?.ragQuery) {
        const hits = window.OpsRAG.search(sc.ragQuery, { audience: 'internal', topK: 1, minScorePct: 15 });
        if (hits[0]) {
          run.ragSnippet = `[${hits[0].chunk.docId} • ${hits[0].scorePct}%] ${hits[0].chunk.text.replace(/\s+/g, ' ').slice(0, 175)}…`;
        }
      }
      ctx.toast('📖 Runbook hint revealed (-5 pts).');
      renderUI(ctx);
    });

    q('simAbortBtn')?.addEventListener('click', () => {
      ui.activeRun = null;
      ui.tab = 'lobby';
      renderUI(ctx);
    });

    // AAR Exports & AI Incident Coach Debrief
    q('simExportAarBtn')?.addEventListener('click', () => {
      if (!ui.activeRun) return;
      const sc = scenarios.find((s) => s.id === ui.activeRun.scenarioId);
      downloadFile(buildAarMarkdown(ui.activeRun, sc), `${sc.id}-aar-${ui.activeRun.trainee.toLowerCase()}.md`, 'text/markdown');
      ctx.toast('Exported After-Action Report (.md).');
    });

    q('simAiDebriefBtn')?.addEventListener('click', async () => {
      if (!ui.activeRun) return;
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      const sc = scenarios.find((s) => s.id === ui.activeRun.scenarioId);
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const aar = buildAarMarkdown(ui.activeRun, sc);
        ui.aiBrief = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Act as a Principal SRE Incident Commander coaching ${ui.activeRun.trainee} after a timed outage simulation.\n\n${aar}\n\nProvide: (1) One Specific Commendation on their strongest decision, (2) The #1 Mental Model to sharpen before their next real P0 shift, and (3) One 5-minute drill exercise to reinforce it.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('simCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Incident Coach Debrief.');
    });
    q('simCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Leaderboard Reset
    q('simResetHistoryBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Restore Default Simulation History'))) return;
      scenarios = buildSeedScenarios();
      runHistory = buildSeedRuns();
      await persist();
      ctx.toast('Restored default outage scenarios & leaderboard.');
      renderUI(ctx);
    });

    // Custom Scenario Builder
    q('simBTitle')?.addEventListener('input', (e) => { ui.bTitle = e.target.value; });
    q('simBSev')?.addEventListener('change', (e) => { ui.bSev = e.target.value; });
    q('simBTime')?.addEventListener('input', (e) => { ui.bTimeSec = Number(e.target.value || 240); });
    q('simBSvc')?.addEventListener('input', (e) => { ui.bSvc = e.target.value; });
    q('simBAcc')?.addEventListener('input', (e) => { ui.bAccount = e.target.value; });
    q('simBBrief')?.addEventListener('input', (e) => { ui.bBrief = e.target.value; });
    q('simBOptGood')?.addEventListener('input', (e) => { ui.bOptGood = e.target.value; });
    q('simBOptBad')?.addEventListener('input', (e) => { ui.bOptBad = e.target.value; });

    q('simSaveBuilderBtn')?.addEventListener('click', async () => {
      if (isReadOnly) return;
      const title = (q('simBTitle')?.value || '').trim();
      const brief = (q('simBBrief')?.value || '').trim();
      const optGood = (q('simBOptGood')?.value || '').trim();
      const optBad = (q('simBOptBad')?.value || '').trim();
      if (!title || !brief || !optGood || !optBad) {
        ctx.toast('Title, Briefing, Optimal Action, and Anti-Pattern option are required.');
        return;
      }
      const id = 'SIM-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 4).toUpperCase();
      const svc = (q('simBSvc')?.value || 'svc-api-edge').trim();
      scenarios.unshift({
        id,
        title,
        severity: q('simBSev')?.value || 'P1',
        service: svc,
        account: (q('simBAcc')?.value || 'Enterprise Fleet').trim(),
        timeLimitSec: Math.max(60, Number(q('simBTime')?.value || 240)),
        difficulty: 'Custom',
        kbRef: 'Custom Pod Drill',
        ragQuery: `${svc} ${title}`,
        briefing: brief,
        stages: [
          {
            title: 'Stage 1 — Containment & Verification',
            telemetry: `ALERT on ${svc} | Custom Drill Triggered by ${user.name}`,
            commsCue: `Customer Escalation (${(q('simBAcc')?.value || 'Enterprise').trim()}): "${brief.slice(0, 110)}"`,
            hint: `Verify telemetry on ${svc} and follow documented mitigation steps without skipping customer comms.`,
            options: [
              { label: optGood, quality: 'OPTIMAL', pts: 50, trustDelta: +18, stabDelta: +36, feedback: 'Verified optimal mitigation and ITIL-aligned containment.' },
              { label: 'Send a brief acknowledgment to the customer while gathering telemetry before taking action.', quality: 'RISKY', pts: 28, trustDelta: +6, stabDelta: +6, feedback: 'Good communication, but mitigation needs faster execution.' },
              { label: optBad, quality: 'POOR', pts: 8, trustDelta: -18, stabDelta: -16, feedback: 'Avoid this anti-pattern — it degrades customer trust and prolongs recovery.' }
            ]
          },
          {
            title: 'Stage 2 — Post-Mitigation Comms & Prevention',
            telemetry: `Service ${svc} stabilizing after containment step`,
            commsCue: 'Stakeholders request confirmation of recovery and preventive next steps.',
            hint: 'Confirm soak stability, keep external updates customer-safe, and log a KEDB / Problem follow-up.',
            options: [
              { label: 'Confirm 15m metric soak, post customer-safe recovery update, and log Problem/KEDB follow-up.', quality: 'OPTIMAL', pts: 50, trustDelta: +14, stabDelta: +20, feedback: 'Clean recovery verification and knowledge capture.' },
              { label: 'Close the incident immediately without soak verification or KEDB documentation.', quality: 'RISKY', pts: 20, trustDelta: -6, stabDelta: -4, feedback: 'Skipping soak and KEDB invites repeat incidents on the next shift.' }
            ]
          }
        ]
      });
      ui.bTitle = '';
      ui.bBrief = '';
      ui.bOptGood = '';
      ui.bOptBad = '';
      ui.tab = 'lobby';
      await persist();
      window.OpsGuard?.log('sim:scenario_created', `${user.name} authored custom outage drill ${id}: ${title}.`, 'info');
      ctx.toast(`🛠️ Published Custom Outage Drill ${id}!`);
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL (EXACT PART 43 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      renderUI(ctx);
    },
    unmount() {
      if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
      activeContainer = null;
      activeCtx = null;
    }
  });
})();