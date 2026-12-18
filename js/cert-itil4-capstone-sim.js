/* ==========================================================================
   PART 58 (v1.0): OpsCommand 360 — ITIL 4 P1 Outage Branching Capstone Sim
   Pure ITIL 4 Foundation + Application Support End-to-End Simulation:
     - 10 chronological branching stages for a live Checkout API P1 Outage:
       1. Monitoring & Event  2. Service Desk Triage   3. Major Incident Swarm
       4. CMDB vs. ITAM       5. KEDB Workaround       6. Emergency Change
       7. Deploy vs. Release  8. Watermelon SLA Comms  9. OCM & Optimize First
       10. 7-Step CI & CIR
     - Live War-Room HUD: AXELOS Compliance %, Simulated MTTR, CSAT & Active SVC
     - Guided Mode vs. Blind Exam-Stress Mode + Post-Incident Review (PIR)
     - Wired to Part 52 Leitner Box 1, Part 03 OpsAI Coach & Offline .md Export
   File: js/cert-itil4-capstone-sim.js
   Exposes: window.OpsITIL4CapstoneSim
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'cert-itil4-capstone-sim';
  const LS_STATS  = 'ops360_itil4_capstone_v1';

  /* ------------------------------------------------------------------------
     1. 10-STAGE CHRONOLOGICAL P1 CHECKOUT API CRISIS (APP SUPPORT + ITIL 4)
     ------------------------------------------------------------------------ */
  const STAGES = [
    {
      id: 'st-01',
      time: '10:02 IST',
      practice: 'Monitoring & Event Management',
      lo: 'LO6 Recall',
      svc: 'Deliver & Support',
      title: 'Stage 1: Automated Telemetry Spike on Checkout-API',
      exhibit: '[DATADOG ALERT] service:checkout-api-prod\nEvent Type: EXCEPTION | HTTP 503 Error Rate: 38.4% (Threshold > 2%)\nDB Pool Exhausted: 100/100 active connections | 140 failed orders/min',
      prompt: 'Datadog records this threshold breach before customers even call. In ITIL 4, what has Monitoring & Event Management just detected, and what should happen next?',
      choices: [
        {
          label: 'It detected an Exception Event (significant change of state); correlate and trigger Incident Management immediately to restore checkout.',
          optimal: true, mttrDelta: 3, csatDelta: 0,
          feedback: 'Spot on. An Event is any significant change of state (Informational, Warning, or Exception). Because service quality dropped, it triggers Incident Management.'
        },
        {
          label: 'It detected a Known Error; wait 48 hours for Problem Management to finish root cause analysis before paging anyone.',
          optimal: false, mttrDelta: 35, csatDelta: -22,
          feedback: 'AXELOS Trap: A Known Error is an already-analyzed problem. Never delay Incident restoration while waiting on full root-cause analysis.'
        },
        {
          label: 'It is a routine Service Request; route it to the self-service fulfillment catalog queue.',
          optimal: false, mttrDelta: 25, csatDelta: -18,
          feedback: 'Unplanned service interruptions or quality reductions are Incidents, never Service Requests.'
        }
      ]
    },
    {
      id: 'st-02',
      time: '10:05 IST',
      practice: 'Service Desk',
      lo: 'LO7 Core Practice',
      svc: 'Engage',
      title: 'Stage 2: Service Desk Flooded With Merchant Calls',
      exhibit: '[SERVICE DESK QUEUE]\n• 14 low-impact password resets (opened 09:40)\n• 1 VIP merchant call: "Enterprise checkout failing across 60 retail stores!"\n• 32 portal tickets citing HTTP 503 on Checkout-API',
      prompt: 'As the Service Desk SPOC during this surge, how should your team prioritize tickets and engage users?',
      choices: [
        {
          label: 'Work tickets strictly First-In, First-Out (FIFO) so the 09:40 password resets finish before touching the checkout tickets.',
          optimal: false, mttrDelta: 28, csatDelta: -20,
          feedback: 'ITIL 4 rejects strict FIFO during outages. Incidents must be prioritized by agreed Business Impact + Urgency.'
        },
        {
          label: 'Log and classify by highest Business Impact + Urgency, communicate empathetically with clear ETAs via Engage, and link duplicate tickets to the P1 outage.',
          optimal: true, mttrDelta: 4, csatDelta: 4,
          feedback: 'Correct. Service Desk is the empathetic SPOC in Engage, prioritizing highest business-impact incidents first while logging all demand.'
        },
        {
          label: 'Ask users not to log tickets during an outage so SLA queue counts stay low.',
          optimal: false, mttrDelta: 15, csatDelta: -25,
          feedback: 'AXELOS Rule: Every incident should be logged and managed to support visibility, trend analysis, and Continual Improvement.'
        }
      ]
    },
    {
      id: 'st-03',
      time: '10:09 IST',
      practice: 'Incident Management',
      lo: 'LO7 Core Practice',
      svc: 'Deliver & Support',
      title: 'Stage 3: Complex Multi-Service Outage Escalation',
      exhibit: '[TRIAGE NOTES]\nSymptoms span Checkout-API (Java), Redis Cache, and Payment Gateway.\nStandard L1 runbook did not clear HTTP 503s. Revenue loss: $12,000/min.',
      prompt: 'Standard L1 triage failed and the blast radius spans three technical domains. Which ITIL 4 Incident Management approach should you invoke?',
      choices: [
        {
          label: 'Bounce the ticket sequentially from L1 → L2 → L3 → DBA over the next 2 hours to preserve rigid team silos.',
          optimal: false, mttrDelta: 42, csatDelta: -24,
          feedback: 'Ticket ping-pong wastes precious minutes. ITIL 4 explicitly replaces slow tiered handoffs with swarming for complex incidents.'
        },
        {
          label: 'Invoke the dedicated Major Incident procedure and initiate cross-functional Swarming (App Support, DBA, SRE, and Dev collaborating simultaneously).',
          optimal: true, mttrDelta: 5, csatDelta: 5,
          feedback: 'Textbook LO7 answer: Major Incidents require a separate dedicated procedure, and Swarming brings specialists together immediately without handoff delays.'
        },
        {
          label: 'Reclassify the outage as a Normal Change and wait for Thursday’s weekly CAB meeting.',
          optimal: false, mttrDelta: 55, csatDelta: -30,
          feedback: 'Active production outages require Major Incident restoration, not waiting for a weekly Normal Change cycle.'
        }
      ]
    },
    {
      id: 'st-04',
      time: '10:15 IST',
      practice: 'Service Configuration Management',
      lo: 'LO6 Recall',
      svc: 'Deliver & Support',
      title: 'Stage 4: Mapping Blast Radius & Upstream Dependencies',
      exhibit: '[SWARM BRIDGE QUESTION]\n"If we restart Payment-Token-Cache-02 right now, which downstream apps will drop, and what config changed last night?"',
      prompt: 'Which ITIL 4 practice provides accurate Configuration Item (CI) dependencies to answer this question safely?',
      choices: [
        {
          label: 'IT Asset Management (ITAM) — because it tracks software license renewal dates and purchase costs.',
          optimal: false, mttrDelta: 20, csatDelta: -10,
          feedback: 'Classic LO6 Trap: ITAM tracks financially valuable IT assets (cost/license/compliance). Operational dependencies belong to Service Configuration Management.'
        },
        {
          label: 'Service Configuration Management — which maintains accurate CI data and operational service relationships in the CMS/CMDB.',
          optimal: true, mttrDelta: 4, csatDelta: 2,
          feedback: 'Correct! A CI is any component managed to deliver an IT service; Service Configuration Management maps those dependencies.'
        },
        {
          label: 'Supplier Management — because external vendor contracts list internal microservice topologies.',
          optimal: false, mttrDelta: 18, csatDelta: -8,
          feedback: 'Supplier Management oversees external vendor performance, not internal CI topology.'
        }
      ]
    },
    {
      id: 'st-05',
      time: '10:21 IST',
      practice: 'Problem Management',
      lo: 'LO7 Core Practice',
      svc: 'Deliver & Support',
      title: 'Stage 5: KEDB Match Found — Restore Now or Code Fix?',
      exhibit: '[KEDB MATCH: KE-4092]\nStatus: Analyzed, NOT yet permanently resolved.\nCause: Connection leak in Checkout-API v4.8 under retry bursts.\nWorkaround: Flush stale pool & increase pool cap to 250 (restores service in 3 min).',
      prompt: 'Engineering says a permanent code fix will take 3 hours to build and test. What is the RIGHT ITIL 4 move right now?',
      choices: [
        {
          label: 'Apply the documented KEDB workaround immediately to restore checkout for customers, while Problem Management (Error Control) tracks the permanent fix.',
          optimal: true, mttrDelta: 4, csatDelta: 8,
          feedback: 'Perfect. Incident Management restores normal operation ASAP using a Problem Management workaround; a Known Error is an analyzed problem awaiting permanent resolution.'
        },
        {
          label: 'Keep checkout offline for 3 hours because workarounds violate ITIL 4 quality standards.',
          optimal: false, mttrDelta: 65, csatDelta: -32,
          feedback: 'Workarounds are explicitly encouraged in ITIL 4 to reduce or eliminate impact while a permanent fix is unavailable.'
        },
        {
          label: 'Close Known Error KE-4092 as "Resolved" the moment the temporary workaround runs.',
          optimal: false, mttrDelta: 10, csatDelta: -10,
          feedback: 'A workaround restores the incident, NOT the underlying Problem/Known Error. Keep the Known Error open under Error Control until permanently resolved (or formally accepted).'
        }
      ]
    },
    {
      id: 'st-06',
      time: '11:05 IST',
      practice: 'Change Enablement',
      lo: 'LO7 Core Practice',
      svc: 'Design & Transition',
      title: 'Stage 6: Expedited Hotfix Patch Approval',
      exhibit: '[HOTFIX v4.8.1 READY]\nCheckout is running on the workaround, but retry load is climbing again.\nDev prepared a 12-line connection-pool patch to prevent a second P1 crash tonight.',
      prompt: 'How must Change Enablement handle this urgent Emergency Change?',
      choices: [
        {
          label: 'Skip risk assessment and authorization entirely — speed matters more than checks during emergencies.',
          optimal: false, mttrDelta: 22, csatDelta: -18,
          feedback: 'Top AXELOS Trap! Emergency Changes are EXPEDITED, NEVER unassessed or unauthorized.'
        },
        {
          label: 'Perform expedited risk assessment and obtain authorization from the designated Emergency Change Authority; formal documentation may be finalized retrospectively if needed.',
          optimal: true, mttrDelta: 6, csatDelta: 4,
          feedback: 'Exact AXELOS rule: Emergency changes always undergo expedited assessment & authorization (often by a separate emergency authority), while heavy paperwork can be updated afterward.'
        },
        {
          label: 'Classify the untested code hotfix as a pre-authorized Standard Change to bypass review.',
          optimal: false, mttrDelta: 20, csatDelta: -15,
          feedback: 'Standard Changes are strictly low-risk, well-understood, pre-authorized repeatable procedures — never an urgent one-off code patch.'
        }
      ]
    },
    {
      id: 'st-07',
      time: '11:20 IST',
      practice: 'Deployment vs. Release Management',
      lo: 'LO6 Recall',
      svc: 'Obtain/Build & Design & Transition',
      title: 'Stage 7: Pushing Binaries & Activating Traffic',
      exhibit: '[CI/CD PIPELINE LOG]\n11:21 IST — Kubernetes rolls v4.8.1 containers onto prod nodes (dark launch).\n11:26 IST — Feature/traffic flag switches 100% of live checkout users onto v4.8.1.',
      prompt: 'Which ITIL 4 practices correspond to 11:21 IST (moving binaries to prod) and 11:26 IST (making the fix available to users) respectively?',
      choices: [
        {
          label: '11:21 = Release Management; 11:26 = Deployment Management.',
          optimal: false, mttrDelta: 12, csatDelta: -6,
          feedback: 'Reversed! This is one of the highest-frequency traps on the PeopleCert exam.'
        },
        {
          label: '11:21 = Deployment Management (Technical practice moving components to live); 11:26 = Release Management (making features/services available for use).',
          optimal: true, mttrDelta: 4, csatDelta: 4,
          feedback: 'Nailed it! Deployment moves components to live environments; Release makes new/changed services and features available for use.'
        },
        {
          label: 'Both steps belong exclusively to Service Request Management.',
          optimal: false, mttrDelta: 15, csatDelta: -8,
          feedback: 'Service Request Management handles pre-defined user requests, not CI/CD deployment or release.'
        }
      ]
    },
    {
      id: 'st-08',
      time: '14:00 IST',
      practice: 'Service Level Management',
      lo: 'LO7 Core Practice',
      svc: 'Engage & Plan',
      title: 'Stage 8: Executive Business Review After the Outage',
      exhibit: '[MONTHLY DASHBOARD]\n• Server Infrastructure Uptime: 99.94% (GREEN)\n• Merchant Checkout CSAT: 58% (RED — "Outage hit our biggest promo hour!")',
      prompt: 'Your director suggests emailing the 99.94% green server uptime report to prove SLA compliance. What does ITIL 4 Service Level Management advise instead?',
      choices: [
        {
          label: 'Send the 99.94% green server report — technical uptime is the only objective SLA metric that matters.',
          optimal: false, mttrDelta: 0, csatDelta: -24,
          feedback: 'Classic Watermelon SLA Effect! Green technical metrics on the outside hiding a frustrated customer ("red inside").'
        },
        {
          label: 'Recognize the Watermelon SLA Effect: engage the customer directly, listen actively to business impact, and align SLAs around plain-language end-to-end checkout outcomes.',
          optimal: true, mttrDelta: 0, csatDelta: 10,
          feedback: 'Exactly right. SLM requires active engagement, constructive listening, and business-outcome metrics rather than isolated server KPIs.'
        },
        {
          label: 'Rewrite the SLA using denser technical jargon so merchants cannot dispute future breaches.',
          optimal: false, mttrDelta: 0, csatDelta: -20,
          feedback: 'ITIL 4 explicitly states SLAs must be written simply and clearly in plain business language.'
        }
      ]
    },
    {
      id: 'st-09',
      time: 'Next Day',
      practice: 'Guiding Principles & OCM',
      lo: 'LO2 & LO7',
      svc: 'Improve',
      title: 'Stage 9: Auto-Remediation & Rollout Adoption',
      exhibit: '[POST-INCIDENT PROPOSAL]\n1. Ops wants to auto-restart pods on EVERY raw alert (80% are noisy false positives).\n2. Support is rolling out a new swarming protocol and 20 agents resist changing habits.',
      prompt: 'Which combination aligns with ITIL 4 Guiding Principles and Practice boundaries?',
      choices: [
        {
          label: 'Automate the noisy alerts immediately to save time, and use Change Enablement to handle agent training and cultural resistance.',
          optimal: false, mttrDelta: 15, csatDelta: -14,
          feedback: 'Two traps at once! Never automate unoptimized noise, and Change Enablement handles technical/service changes — NOT the people side of change.'
        },
        {
          label: 'Apply "Optimize and automate" (clean/simplify noisy alerts FIRST before automating), and use Organizational Change Management (OCM) for the people/adoption side.',
          optimal: true, mttrDelta: 0, csatDelta: 8,
          feedback: 'Master-level answer: Simplify & optimize BEFORE automating, and remember Change Enablement = technical/service changes vs. OCM = people side.'
        },
        {
          label: 'Ban all automation permanently and require unanimous consensus from all 200 employees before updating runbooks.',
          optimal: false, mttrDelta: 12, csatDelta: -10,
          feedback: 'Collaboration does NOT require unanimous consensus, and smart automation after optimization is encouraged.'
        }
      ]
    },
    {
      id: 'st-10',
      time: 'Day +5 PIR',
      practice: 'Continual Improvement',
      lo: 'LO7 Core Practice',
      svc: 'Improve & Plan',
      title: 'Stage 10: Locking In Long-Term Reliability Gains',
      exhibit: '[POST-INCIDENT REVIEW OUTCOMES]\n• Baseline P1 MTTR was 68 min; new target is < 25 min.\n• 4 improvement actions proposed (synthetic checks, pool alerts, KEDB refresh, chaos drill).',
      prompt: 'How should Application Support capture these 4 ideas and sustain improvements under the ITIL 4 Continual Improvement practice?',
      choices: [
        {
          label: 'Assign all Continual Improvement solely to one external consultant so support engineers never have to think about it.',
          optimal: false, mttrDelta: 0, csatDelta: -12,
          feedback: 'Continual Improvement is EVERYONE’S responsibility across the organization, even if a small team coordinates it.'
        },
        {
          label: 'Log and re-prioritize the 4 ideas in the Continual Improvement Register (CIR), verify results in Step 6 ("Did we get there?"), and market wins in Step 7 ("Keep the momentum going").',
          optimal: true, mttrDelta: 0, csatDelta: 10,
          feedback: '10/10 Capstone finish! CIR prioritizes evolving ideas, Step 6 validates KPIs against targets, and Step 7 embeds and shares wins.'
        },
        {
          label: 'Close the PIR once the 4 actions execute without checking KPIs because taking action guarantees success.',
          optimal: false, mttrDelta: 0, csatDelta: -14,
          feedback: 'Never skip Step 6 ("Did we get there?") or Step 7 ("How do we keep the momentum going?") of the 7-Step CI Model.'
        }
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     2. STATE, PERSISTENCE & TELEMETRY
     ------------------------------------------------------------------------ */
  let activeContainer = null;
  let activeCtx = null;

  const ui = {
    started: false,
    mode: 'guided', // 'guided' | 'blind'
    stageIdx: 0,
    mttrMin: 0,
    csat: 80,
    decisions: [], // { stageId, choiceIdx, optimal, practice, lo, feedback, correctLabel }
    awaitingNext: false,
    lastDecision: null,
    finished: false,
    aiBusy: false,
    aiCtrl: null,
    aiDebrief: '',
    aiMeta: ''
  };

  function esc(s) {
    return window.OpsCertKit?.esc?.(s) ?? String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function loadStats() {
    try {
      return { runs: 0, bestCompliance: 0, bestMttr: null, ...(JSON.parse(localStorage.getItem(LS_STATS) || '{}') || {}) };
    } catch {
      return { runs: 0, bestCompliance: 0, bestMttr: null };
    }
  }

  function saveRunResult(compliancePct, mttrMin) {
    const st = loadStats();
    const next = {
      runs: (st.runs || 0) + 1,
      bestCompliance: Math.max(st.bestCompliance || 0, compliancePct),
      bestMttr: st.bestMttr === null ? mttrMin : Math.min(st.bestMttr, mttrMin),
      lastAt: new Date().toISOString()
    };
    try { localStorage.setItem(LS_STATS, JSON.stringify(next)); } catch {}
    return next;
  }

  function startCapstone(mode) {
    try { ui.aiCtrl?.abort(); } catch {}
    ui.started = true;
    ui.mode = mode === 'blind' ? 'blind' : 'guided';
    ui.stageIdx = 0;
    ui.mttrMin = 0;
    ui.csat = 80;
    ui.decisions = [];
    ui.awaitingNext = false;
    ui.lastDecision = null;
    ui.finished = false;
    ui.aiBusy = false;
    ui.aiDebrief = '';
    ui.aiMeta = '';
    renderUI();
  }

  function selectChoice(choiceIdx) {
    const st = STAGES[ui.stageIdx];
    if (!st || ui.awaitingNext || ui.finished) return;
    const picked = st.choices[choiceIdx];
    const best = st.choices.find((c) => c.optimal) || st.choices[0];
    if (!picked) return;

    ui.mttrMin = Math.max(0, ui.mttrMin + picked.mttrDelta);
    ui.csat = Math.min(100, Math.max(15, ui.csat + picked.csatDelta));

    const rec = {
      stageId: st.id,
      stageNum: ui.stageIdx + 1,
      title: st.title,
      practice: st.practice,
      lo: st.lo,
      svc: st.svc,
      prompt: st.prompt,
      pickedLabel: picked.label,
      correctLabel: best.label,
      optimal: picked.optimal,
      mttrDelta: picked.mttrDelta,
      feedback: picked.feedback
    };
    ui.decisions.push(rec);
    ui.lastDecision = rec;

    if (ui.mode === 'blind') {
      advanceStage();
    } else {
      ui.awaitingNext = true;
      renderUI();
    }
  }

  function advanceStage() {
    ui.awaitingNext = false;
    ui.lastDecision = null;
    if (ui.stageIdx < STAGES.length - 1) {
      ui.stageIdx++;
    } else {
      ui.finished = true;
      const optimalCount = ui.decisions.filter((d) => d.optimal).length;
      const compPct = Math.round((optimalCount / STAGES.length) * 100);
      saveRunResult(compPct, ui.mttrMin);
      activeCtx?.toast?.(
        compPct >= 85
          ? `🏆 P1 Resolved! ${compPct}% AXELOS Compliance • ${ui.mttrMin}m MTTR!`
          : `📊 PIR Complete: ${compPct}% AXELOS Compliance • Review missed stages below.`
      );
    }
    renderUI();
  }

  function pushMissedToLeitner() {
    if (!window.OpsExamEngine?.queueLeitnerCard) {
      activeCtx?.toast?.('⚠️ Part 52 Exam Engine not loaded.');
      return;
    }
    const missed = ui.decisions.filter((d) => !d.optimal);
    if (!missed.length) {
      activeCtx?.toast?.('🎉 Perfect 10/10 — zero missed stages!');
      return;
    }
    missed.forEach((m) => {
      window.OpsExamEngine.queueLeitnerCard({
        id: `ics-${m.stageId}`,
        domain: `ITIL 4 Capstone • ${m.practice}`,
        stem: `${m.title}: ${m.prompt}`,
        options: [m.correctLabel],
        answerIndex: 0,
        rationale: m.feedback
      }, 'itil4');
    });
    activeCtx?.toast?.(`🧠 Sent ${missed.length} missed stage${missed.length === 1 ? '' : 's'} to Part 52 Leitner Box 1!`);
  }

  function buildPirMarkdown() {
    const ok = ui.decisions.filter((d) => d.optimal).length;
    const pct = Math.round((ok / STAGES.length) * 100);
    return [
      '# OpsCommand 360 — ITIL 4 P1 Checkout API Post-Incident Review (PIR)',
      `**Date:** ${new Date().toLocaleString()} | **Mode:** ${ui.mode.toUpperCase()} | **AXELOS Compliance:** ${ok}/${STAGES.length} (${pct}%) | **Simulated MTTR:** ${ui.mttrMin} min | **Final CSAT:** ${ui.csat}%`,
      '',
      '## Stage-by-Stage Audit Trail',
      ...ui.decisions.map((d) => [
        `### Stage ${d.stageNum}: ${d.title} (${d.practice} • ${d.svc}) — ${d.optimal ? 'PASS' : 'TRAP'}`,
        `- **Decision:** ${d.pickedLabel}`,
        d.optimal ? '' : `- **Optimal ITIL 4 Action:** ${d.correctLabel}`,
        `- **Rationale:** ${d.feedback}`
      ].filter(Boolean).join('\n'))
    ].join('\n\n');
  }

  function downloadPir() {
    const text = buildPirMarkdown();
    const fname = 'itil4-p1-capstone-pir.md';
    if (window.OpsAcadCore?.downloadFile) { window.OpsAcadCore.downloadFile(text, fname, 'text/markdown'); return; }
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = fname;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  async function runAiPirCoach() {
    if (!window.OpsAI?.ask) { activeCtx?.toast?.('⚠️ Part 03 AI Router not loaded.'); return; }
    try { ui.aiCtrl?.abort(); } catch {}
    ui.aiCtrl = new AbortController();
    ui.aiBusy = true;
    ui.aiDebrief = 'Generating Principal SRE & Accredited ITIL 4 Post-Incident Review debrief…';
    ui.aiMeta = 'ANALYZING…';
    renderUI();

    const res = await window.OpsAI.ask({
      task: 'study_tutor',
      maxTokens: 2500,
      timeoutMs: 40000,
      bypassCache: true,
      signal: ui.aiCtrl.signal,
      prompt: `${buildPirMarkdown()}\n\nAct as a Principal Application Support Manager and Accredited ITIL 4 Instructor. Produce:\n## 🎯 Executive PIR Verdict\n## ⚠️ ITIL 4 Exam Blind Spots Revealed in This Run\n## 💼 How to Tell This P1 Outage Story in a Senior App Support Interview (STAR format)`
    });

    ui.aiBusy = false;
    ui.aiCtrl = null;
    ui.aiDebrief = res.text || 'Unable to generate PIR debrief.';
    ui.aiMeta = res.ok ? `⚡ ${res.engine} • ${res.latencyMs}ms` : 'ERROR';
    renderUI();
  }

  /* ------------------------------------------------------------------------
     3. SCOPED STYLES (ics- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('ics-v1-styles')) return;
    const style = document.createElement('style');
    style.id = 'ics-v1-styles';
    style.textContent = `
      .ics-exhibit {
        padding: 12px 14px; border-radius: 11px; background: #070d19; color: #e2e8f0;
        border: 1px solid rgba(56, 189, 248, 0.35); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.55; white-space: pre-wrap; overflow-x: auto;
      }
      .ics-choice {
        display: flex; align-items: flex-start; gap: 10px; width: 100%; text-align: left;
        padding: 12px 14px; border-radius: 11px; border: 1.5px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 13px;
        line-height: 1.52; cursor: pointer; touch-action: manipulation;
      }
      .ics-choice:hover:not(:disabled) { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.08); }
      .ics-choice:disabled { opacity: 0.72; cursor: default; }
      .ics-choice.opt-ok  { border-color: var(--status-ok); background: rgba(16, 185, 129, 0.14); }
      .ics-choice.opt-bad { border-color: var(--status-crit); background: rgba(244, 63, 94, 0.14); }

      .ics-svc-strip { display: flex; flex-wrap: wrap; gap: 6px; }
      .ics-svc-pill {
        padding: 4px 9px; border-radius: 999px; font-size: 11px; font-weight: 800;
        border: 1px solid var(--border-subtle); background: var(--bg-surface); color: var(--text-muted);
      }
      .ics-svc-pill.active { background: var(--accent-gradient); color: #fff; border-color: transparent; }

      .ics-prog { height: 7px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .ics-prog-fill { height: 100%; border-radius: 999px; background: var(--accent-gradient); transition: width 240ms ease; }
      @media (max-width: 639px) { .ics-choice { min-height: 52px; } }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     4. RENDERERS
     ------------------------------------------------------------------------ */
  function renderUI() {
    if (!activeContainer) return;
    injectStyles();

    const stats = loadStats();
    const okSoFar = ui.decisions.filter((d) => d.optimal).length;
    const compPct = ui.decisions.length ? Math.round((okSoFar / ui.decisions.length) * 100) : 100;

    activeContainer.innerHTML = `
      <div class="crk-wrap">
        <section class="crk-card">
          <div class="crk-card-head">
            <span style="font-size:15px;">🚨 Part 58: End-to-End P1 Outage Branching Capstone (ITIL 4 + App Support)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="crk-badge crk-b-info">10 CHRONOLOGICAL STAGES</span>
              <span class="crk-badge crk-b-ok">RUNS: ${stats.runs} • BEST: ${stats.bestCompliance}%${stats.bestMttr !== null ? ` (${stats.bestMttr}m)` : ''}</span>
            </div>
          </div>
          ${ui.started ? `
            <div class="crk-card-body">
              <div class="crk-grid-4">
                <div style="padding:9px 11px;border-radius:10px;background:var(--bg-elevated);">
                  <div style="font-size:10.5px;color:var(--text-muted);">PROGRESS</div>
                  <strong style="font-size:15px;">Stage ${Math.min(ui.stageIdx + 1, STAGES.length)} / ${STAGES.length}</strong>
                </div>
                <div style="padding:9px 11px;border-radius:10px;background:var(--bg-elevated);">
                  <div style="font-size:10.5px;color:var(--text-muted);">AXELOS COMPLIANCE</div>
                  <strong style="font-size:15px;color:${compPct >= 85 ? 'var(--status-ok)' : (compPct >= 65 ? 'var(--status-warn)' : 'var(--status-crit)')};">${ui.mode === 'blind' && !ui.finished ? 'HIDDEN (BLIND)' : `${compPct}% (${okSoFar}/${ui.decisions.length})`}</strong>
                </div>
                <div style="padding:9px 11px;border-radius:10px;background:var(--bg-elevated);">
                  <div style="font-size:10.5px;color:var(--text-muted);">SIMULATED MTTR</div>
                  <strong style="font-size:15px;">⏱️ ${ui.mttrMin} min</strong>
                </div>
                <div style="padding:9px 11px;border-radius:10px;background:var(--bg-elevated);">
                  <div style="font-size:10.5px;color:var(--text-muted);">CUSTOMER TRUST (CSAT)</div>
                  <strong style="font-size:15px;color:${ui.csat >= 75 ? 'var(--status-ok)' : (ui.csat >= 50 ? 'var(--status-warn)' : 'var(--status-crit)')};">${ui.csat}%</strong>
                </div>
              </div>
              <div class="ics-prog"><div class="ics-prog-fill" style="width:${Math.round((ui.decisions.length / STAGES.length) * 100)}%;"></div></div>
            </div>
          ` : ''}
        </section>

        ${!ui.started ? renderBriefingHtml(stats) : (ui.finished ? renderDebriefHtml(compPct, okSoFar) : renderStageHtml())}
      </div>
    `;

    if (ui.finished && ui.aiDebrief) {
      const outEl = activeContainer.querySelector('#icsAiOut');
      if (outEl) {
        if (!ui.aiBusy && window.OpsRichRender?.renderInto) window.OpsRichRender.renderInto(outEl, ui.aiDebrief);
        else { outEl.style.whiteSpace = 'pre-wrap'; outEl.textContent = ui.aiDebrief; }
      }
    }

    wireEvents();
  }

  function renderBriefingHtml(stats) {
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>🔥 Scenario Briefing: Production Checkout-API P1 Crisis</span>
          <span class="crk-badge crk-b-crit">SEVERITY: P1 • $12,000/MIN IMPACT</span>
        </div>
        <div class="crk-card-body">
          <div style="font-size:13.5px;line-height:1.6;">
            You are the Lead Application Support Engineer on shift when <strong>Checkout-API</strong> begins throwing 38% HTTP 503 errors during peak retail checkout.
            Over <strong>10 sequential stages</strong>, your choices will steer the incident through <strong>Monitoring &amp; Event</strong>, <strong>Service Desk</strong>, <strong>Major Incident Swarming</strong>, <strong>CMDB</strong>, <strong>KEDB Workarounds</strong>, <strong>Emergency Change Authority</strong>, <strong>Deployment vs. Release</strong>, <strong>Watermelon SLAs</strong>, <strong>OCM</strong>, and <strong>7-Step Continual Improvement</strong>.
          </div>
          <div class="crk-grid-2">
            <div style="padding:13px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:8px;">
              <strong>🧭 Guided War-Room Mode</strong>
              <div style="font-size:12px;color:var(--text-secondary);">Instant AXELOS rationale &amp; MTTR impact feedback after every stage. Best for learning how practices interlock.</div>
              <button type="button" class="crk-btn primary" id="icsStartGuidedBtn">🚨 Start Guided Capstone</button>
            </div>
            <div style="padding:13px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:8px;">
              <strong>🎯 Blind Exam-Stress Mode</strong>
              <div style="font-size:12px;color:var(--text-secondary);">No hints or compliance score shown until the final Post-Incident Review. Best test of exam-day instincts.</div>
              <button type="button" class="crk-btn" id="icsStartBlindBtn">⚡ Start Blind Exam Mode</button>
            </div>
          </div>
          ${stats.runs ? `<div style="font-size:12px;color:var(--text-muted);">Previous record: ${stats.runs} completed run(s) • Best Compliance: <strong>${stats.bestCompliance}%</strong> • Fastest MTTR: <strong>${stats.bestMttr} min</strong>.</div>` : ''}
        </div>
      </section>
    `;
  }

  function renderStageHtml() {
    const st = STAGES[ui.stageIdx];
    const svcList = ['Plan', 'Engage', 'Design & Transition', 'Obtain/Build', 'Deliver & Support', 'Improve'];
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>${esc(st.title)}</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <span class="crk-badge crk-b-muted">🕒 ${esc(st.time)}</span>
            <span class="crk-badge crk-b-info">${esc(st.practice)}</span>
            <span class="crk-badge crk-b-warn">${esc(st.lo)}</span>
          </div>
        </div>
        <div class="crk-card-body">
          <div class="ics-svc-strip" aria-label="Active Service Value Chain Activity">
            ${svcList.map((name) => `<span class="ics-svc-pill ${st.svc.toLowerCase().includes(name.toLowerCase().slice(0, 5)) ? 'active' : ''}">${esc(name)}</span>`).join('')}
          </div>

          <pre class="ics-exhibit">${esc(st.exhibit)}</pre>

          <div style="font-size:14.5px;font-weight:800;line-height:1.52;">${esc(st.prompt)}</div>

          <div style="display:flex;flex-direction:column;gap:9px;">
            ${st.choices.map((ch, idx) => {
              let cls = 'ics-choice';
              if (ui.awaitingNext && ui.lastDecision) {
                if (ch.optimal) cls += ' opt-ok';
                else if (ui.lastDecision.pickedLabel === ch.label) cls += ' opt-bad';
              }
              return `
                <button type="button" class="${cls}" data-ics-pick="${idx}" ${ui.awaitingNext ? 'disabled' : ''}>
                  <span style="font-family:var(--font-mono);font-weight:900;">${String.fromCharCode(65 + idx)}.</span>
                  <span>${esc(ch.label)}</span>
                </button>
              `;
            }).join('')}
          </div>

          ${ui.awaitingNext && ui.lastDecision ? `
            <div style="padding:12px 14px;border-radius:11px;background:${ui.lastDecision.optimal ? 'rgba(16,185,129,0.13)' : 'rgba(244,63,94,0.12)'};border-left:4px solid ${ui.lastDecision.optimal ? 'var(--status-ok)' : 'var(--status-crit)'};display:flex;flex-direction:column;gap:8px;">
              <div><strong>${ui.lastDecision.optimal ? '✅ Optimal ITIL 4 Action!' : '❌ AXELOS Trap Triggered!'}</strong> (+${ui.lastDecision.mttrDelta}m MTTR)</div>
              <div style="font-size:12.5px;line-height:1.55;">${esc(ui.lastDecision.feedback)}</div>
              <div><button type="button" class="crk-btn primary" id="icsNextStageBtn">${ui.stageIdx < STAGES.length - 1 ? `Proceed to Stage ${ui.stageIdx + 2} →` : '🏁 Complete Outage & View PIR →'}</button></div>
            </div>
          ` : ''}

          <div style="display:flex;justify-content:flex-end;">
            <button type="button" class="crk-btn" style="padding:4px 10px;font-size:11px;" id="icsAbortRunBtn">↻ Restart Briefing</button>
          </div>
        </div>
      </section>
    `;
  }

  function renderDebriefHtml(compPct, okCount) {
    const missedCount = STAGES.length - okCount;
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>📋 Post-Incident Review (PIR) — Final Capstone Debrief</span>
          <span class="crk-badge ${compPct >= 85 ? 'crk-b-ok' : (compPct >= 65 ? 'crk-b-warn' : 'crk-b-crit')}">
            ${compPct >= 85 ? '🏆 PRINCIPAL APP SUPPORT READY' : compPct >= 65 ? '✅ PASSED (REVIEW TRAPS)' : '📉 RE-RUN RECOMMENDED'} • ${okCount}/${STAGES.length} (${compPct}%)
          </span>
        </div>
        <div class="crk-card-body">
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="crk-btn primary" id="icsReplayGuidedBtn">↻ Replay Guided</button>
            <button type="button" class="crk-btn" id="icsReplayBlindBtn">🎯 Try Blind Mode</button>
            ${missedCount > 0 ? `<button type="button" class="crk-btn ok" id="icsPushMissedBtn">+ 🧠 Send ${missedCount} Missed Stage${missedCount === 1 ? '' : 's'} to Leitner</button>` : ''}
            ${ui.aiBusy
              ? `<button type="button" class="crk-btn danger" id="icsAiCancelBtn">⏹ Cancel AI PIR</button>`
              : `<button type="button" class="crk-btn ok" id="icsAiDebriefBtn">✨ AI PIR &amp; STAR Interview Debrief</button>`}
            <button type="button" class="crk-btn" id="icsExportPirBtn">⬇ Export PIR .md</button>
          </div>

          ${ui.aiDebrief ? `
            <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--accent-primary);">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                <strong>✨ Principal SRE &amp; ITIL 4 AI Debrief</strong>
                <span class="crk-badge crk-b-info">${esc(ui.aiMeta)}</span>
              </div>
              <div id="icsAiOut"></div>
            </div>
          ` : ''}

          <div style="display:flex;flex-direction:column;gap:8px;">
            ${ui.decisions.map((d) => `
              <div style="padding:11px 13px;border-radius:11px;background:var(--bg-elevated);border-left:4px solid ${d.optimal ? 'var(--status-ok)' : 'var(--status-crit)'};display:flex;flex-direction:column;gap:4px;font-size:12.5px;">
                <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <strong>Stage ${d.stageNum}: ${esc(d.practice)} (${esc(d.svc)})</strong>
                  <span class="crk-badge ${d.optimal ? 'crk-b-ok' : 'crk-b-crit'}">${d.optimal ? '✓ OPTIMAL' : '✕ TRAP'} • +${d.mttrDelta}m</span>
                </div>
                <div><strong>Your Choice:</strong> ${esc(d.pickedLabel)}</div>
                ${d.optimal ? '' : `<div style="color:var(--status-ok);"><strong>Optimal ITIL 4 Move:</strong> ${esc(d.correctLabel)}</div>`}
                <div style="color:var(--text-secondary);">${esc(d.feedback)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function wireEvents() {
    const q = (id) => activeContainer.querySelector(`#${id}`);
    q('icsStartGuidedBtn')?.addEventListener('click', () => startCapstone('guided'));
    q('icsStartBlindBtn')?.addEventListener('click', () => startCapstone('blind'));
    q('icsReplayGuidedBtn')?.addEventListener('click', () => startCapstone('guided'));
    q('icsReplayBlindBtn')?.addEventListener('click', () => startCapstone('blind'));
    q('icsAbortRunBtn')?.addEventListener('click', () => { ui.started = false; ui.finished = false; renderUI(); });
    activeContainer.querySelectorAll('[data-ics-pick]').forEach((b) => b.addEventListener('click', () => selectChoice(Number(b.dataset.icsPick))));
    q('icsNextStageBtn')?.addEventListener('click', advanceStage);
    q('icsPushMissedBtn')?.addEventListener('click', pushMissedToLeitner);
    q('icsAiDebriefBtn')?.addEventListener('click', runAiPirCoach);
    q('icsAiCancelBtn')?.addEventListener('click', () => { try { ui.aiCtrl?.abort(); } catch {} });
    q('icsExportPirBtn')?.addEventListener('click', () => { downloadPir(); activeCtx?.toast?.('⬇ Exported P1 Capstone PIR (.md)!'); });
  }

  /* ------------------------------------------------------------------------
     5. PUBLIC API & MODULE REGISTRATION (PART 58 UNDER HUB 9)
     ------------------------------------------------------------------------ */
  window.OpsITIL4CapstoneSim = {
    version: '1.0-itil4-capstone',
    totalStages: STAGES.length,
    getStats: loadStats,
    startCapstone
  };

  const meta = {
    part: '58',
    id: MODULE_ID,
    file: 'cert-itil4-capstone-sim.js',
    hub: window.OpsCertKit?.HUB_ID || 'hub9',
    icon: '🚨',
    name: 'P1 Outage Branching Capstone',
    ai: true,
    roles: ['specialist', 'lead', 'exec'],
    desc: '10-stage end-to-end Checkout API P1 crisis tracing Monitoring, Swarming, CMDB, KEDB, Emergency Change, Deploy/Release & CI.'
  };

  const impl = {
    mount(container, ctx) { activeContainer = container; activeCtx = ctx; renderUI(); },
    unmount() { try { ui.aiCtrl?.abort(); } catch {} activeContainer = null; activeCtx = null; }
  };

  if (window.OpsCertKit?.registerModule) window.OpsCertKit.registerModule(meta, impl);
  else window.OpsModules?.register?.(MODULE_ID, impl);
})();