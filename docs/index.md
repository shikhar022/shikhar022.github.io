---
title: Shikhar Srivastava
template: home.html
hide:
  - navigation
  - toc
---

<!--
  The landing page is a terminal session. Each .t-step is one command and its output;
  terminal.js types the commands out on first visit (click or press any key to skip).
  Without JavaScript, or with reduced motion, everything is shown at once.
  TODO(owner): add years to the career log.
-->

<div class="term" data-animate>
  <div class="term-bar" aria-hidden="true">
    <span class="term-bar__title">shikhar@gems: ~</span>
    <span class="term-bar__controls"><span>–</span><span>▢</span><span>✕</span></span>
  </div>
  <div class="term-body">
    <section class="t-step" aria-label="About">
      <p class="t-line" aria-hidden="true"><span class="t-user">shikhar@gems</span><span class="t-dim">:</span><span class="t-path">~</span><span class="t-dim">$</span> <span class="t-cmd">neofetch</span></p>
      <div class="t-out neofetch">
        <pre class="neofetch__art" aria-hidden="true"><span>   ██████     ██████ </span><span>  ██         ██      </span><span>   ██████     ██████ </span><span>        ██         ██</span><span>   ██████     ██████ </span><span>  backend · platform</span></pre>
        <div class="neofetch__info">
          <h1>shikhar<span class="t-dim">@</span>gems</h1>
          <div class="neofetch__rule" aria-hidden="true">────────────────────────────</div>
          <dl>
            <dt>name</dt><dd>Shikhar Srivastava</dd>
            <dt>role</dt><dd>Backend &amp; platform engineering leader</dd>
            <dt>uptime</dt><dd><span class="t-yellow">14 years</span></dd>
            <dt>kernel</dt><dd>JVM</dd>
            <dt>infra</dt><dd>AWS · Kubernetes</dd>
            <dt>peak load</dt><dd><span class="t-orange">~4 trillion requests/day</span></dd>
            <dt>first</dt><dd>real-time inventory in Indian QSR</dd>
            <dt>now</dt><dd>agent-native platform <span class="t-dim">@</span> <span class="t-red">Target</span></dd>
            <dt>orgs</dt><dd><span class="t-red">target</span> <span class="t-orange">agoda</span> <span class="t-green">chaayos</span> <span class="t-cyan">here</span> <span class="t-magenta">sapient</span></dd>
          </dl>
          <div class="palette" aria-hidden="true"><span style="background:#2e3436"></span><span style="background:#ef5959"></span><span style="background:#8ae234"></span><span style="background:#fce94f"></span><span style="background:#729fcf"></span><span style="background:#c49bd8"></span><span style="background:#34e2e2"></span><span style="background:#d3d7cf"></span></div>
        </div>
      </div>
    </section>
    <section class="t-step" aria-label="High-level designs">
      <p class="t-line" aria-hidden="true"><span class="t-user">shikhar@gems</span><span class="t-dim">:</span><span class="t-path">~</span><span class="t-dim">$</span> <span class="t-cmd">ls -l ~/designs</span></p>
      <div class="t-out">
        <p class="t-dim">total 5</p>
        <ul class="ls">
          <li><span class="perm">-rw-r--r--</span><span class="owner">agoda</span><a href="hld/cache-platform/">cache-platform.md</a><span class="note">4T req/day · multi-tier cache · stampede protection</span></li>
          <li><span class="perm">-rw-r--r--</span><span class="owner">agoda</span><a href="hld/adaptive-rate-limiting/">adaptive-rate-limiting.md</a><span class="note">latency-driven limits · long-tail pruning</span></li>
          <li><span class="perm">-rw-r--r--</span><span class="owner">target</span><a href="hld/agent-native-planogram/">agent-native-planogram.md</a><span class="note">AI agents · guardrails · human-in-the-loop</span></li>
          <li><span class="perm">-rw-r--r--</span><span class="owner">chaayos</span><a href="hld/realtime-inventory/">realtime-inventory.md</a><span class="note">first in QSR · event-sourced · offline-first</span></li>
          <li><span class="perm">-rw-r--r--</span><span class="owner">chaayos</span><a href="hld/connected-chai-machine/">connected-chai-machine.md</a><span class="note">IoT · edge gateway · fleet rollouts</span></li>
        </ul>
      </div>
    </section>
    <section class="t-step" aria-label="Career">
      <p class="t-line" aria-hidden="true"><span class="t-user">shikhar@gems</span><span class="t-dim">:</span><span class="t-path">~</span><span class="t-dim">$</span> <span class="t-cmd">cat /var/log/career.log</span></p>
      <div class="t-out">
        <ul class="bootlog">
          <li><span class="ok">[  <b>OK</b>  ]</span> Started <span class="unit">target.service</span>: leading an agent-native ecosystem for planogram building</li>
          <li><span class="ok">[  <b>OK</b>  ]</span> Started <span class="unit">agoda.service</span>: led the cache platform (~4T req/day) and adaptive rate limiting</li>
          <li><span class="ok">[  <b>OK</b>  ]</span> Started <span class="unit">chaayos.service</span>: led the connected chai machine and real-time inventory</li>
          <li><span class="ok">[  <b>OK</b>  ]</span> Started <span class="unit">here.service</span>: worked on location platform services</li>
          <li><span class="ok">[  <b>OK</b>  ]</span> Started <span class="unit">sapient.service</span>: cross-border cash management platform for one of the largest wealth management firms</li>
          <li><span class="ok">[  <b>OK</b>  ]</span> Reached target <span class="t-cyan">14-years.target</span>.</li>
        </ul>
      </div>
    </section>
    <section class="t-step" aria-label="Stack">
      <p class="t-line" aria-hidden="true"><span class="t-user">shikhar@gems</span><span class="t-dim">:</span><span class="t-path">~</span><span class="t-dim">$</span> <span class="t-cmd">cat ~/stack.yml</span></p>
      <div class="t-out">
        <pre class="yaml"><span class="k">languages</span><span class="p">:</span> <span class="p">[</span><span class="v">java</span><span class="p">,</span> <span class="v">jvm ecosystem</span><span class="p">,</span> <span class="v">full-stack</span><span class="p">]</span>
<span class="k">cloud</span><span class="p">:</span>     <span class="p">[</span><span class="v">aws</span><span class="p">,</span> <span class="v">kubernetes</span><span class="p">]</span>
<span class="k">systems</span><span class="p">:</span>   <span class="p">[</span><span class="v">caching at scale</span><span class="p">,</span> <span class="v">overload control</span><span class="p">,</span> <span class="v">event streaming</span><span class="p">,</span> <span class="v">multi-tenancy</span><span class="p">]</span>
<span class="k">ai</span><span class="p">:</span>        <span class="p">[</span><span class="v">agent orchestration</span><span class="p">,</span> <span class="v">evals</span><span class="p">,</span> <span class="v">human-in-the-loop</span><span class="p">]</span></pre>
      </div>
    </section>
    <section class="t-step" aria-label="Contact">
      <p class="t-line" aria-hidden="true"><span class="t-user">shikhar@gems</span><span class="t-dim">:</span><span class="t-path">~</span><span class="t-dim">$</span> <span class="t-cmd">cat ~/.contact</span></p>
      <div class="t-out">
        <p><span class="t-cyan">linkedin</span> <span class="t-dim">→</span> <a href="https://www.linkedin.com/in/shikhar-srivastava-024">linkedin.com/in/shikhar-srivastava-024</a></p>
        <p><span class="t-cyan">github  </span> <span class="t-dim">→</span> <a href="https://github.com/shikhar022">github.com/shikhar022</a></p>
      </div>
    </section>
    <section class="t-step" aria-hidden="true">
      <p class="t-line"><span class="t-user">shikhar@gems</span><span class="t-dim">:</span><span class="t-path">~</span><span class="t-dim">$</span><span class="cursor"></span></p>
    </section>
  </div>
</div>

<p class="term-hint">click a <span class="t-blue">.md</span> file to open a design · each one covers requirements, architecture, trade-offs and failure modes</p>
