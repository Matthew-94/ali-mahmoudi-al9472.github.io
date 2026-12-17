---
hide:
  - toc
  - navigation
---

<div id="am-intro" hidden aria-hidden="true" markdown="0">
  <svg class="am-waves" viewBox="0 0 1200 420" preserveAspectRatio="none" fill="none">
    <defs>
      <linearGradient id="am-spectrum">
        <stop stop-color="#456fff"/><stop offset=".32" stop-color="#51e7ff"/>
        <stop offset=".62" stop-color="#54bcff"/><stop offset="1" stop-color="#9372ff"/>
      </linearGradient>
    </defs>
    <g stroke="url(#am-spectrum)" stroke-width=".85"></g>
  </svg>
  <div class="am-lockup">
    <svg viewBox="0 0 176 108" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <defs><linearGradient id="am-metal" x2="1" y2="1">
        <stop stop-color="#68eaff"/><stop offset=".48" stop-color="#fff"/><stop offset="1" stop-color="#7aabff"/>
      </linearGradient></defs>
      <path pathLength="1" stroke="url(#am-metal)" stroke-width="7" d="M12 90 L51 16 L90 90 L90 16 L126 74 L162 16 V90"/>
      <path pathLength="1" stroke="#62deff" stroke-width="4" d="M25 65 H61"/>
    </svg>
    <div>Ali Mahmoudi</div>
  </div>
</div>
<script>
(() => {
  const panel = document.getElementById('am-intro');
  if (!panel || location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const key = 'am.intro.v2';
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {}
  const group = panel.querySelector('g');
  for (let i = 0; i < 38; i++) {
    const line = document.createElementNS(group.namespaceURI, 'path');
    line.setAttribute('d', 'M0 '+(65+i*5)+' C350 '+(360-i*9)+' 370 '+(195+i*4)+' 600 '+(234+i*.7)+' S940 '+(20+i*10)+' 1200 '+(175-i*3));
    line.setAttribute('opacity', .14 + .36*Math.pow(Math.cos(i*.17), 4));
    group.append(line);
  }
  document.body.append(panel);
  function finish() {
    panel.remove();
    window.removeEventListener('keydown', finish);
    window.removeEventListener('pagehide', finish);
  }
  panel.onclick = finish;
  window.addEventListener('keydown', finish);
  window.addEventListener('pagehide', finish);
  panel.onanimationend = event => {
    if (event.target === panel) finish();
  };
  setTimeout(finish, 2900);
  panel.hidden = false;
})();
</script>

<div class="home-layout" markdown="1">

<div class="stats stats--sidebar" data-research-metrics role="region" aria-label="Research statistics" markdown="0"></div>

<div class="home-body" markdown="1">

<div class="hero" markdown>
<div class="hero__canvas" data-hero-canvas aria-hidden="true"></div>
<div class="hero__inner" markdown>
<div class="hero__photo" markdown>
<img src="assets/images/profile.jpg" alt="Portrait of Ali Mahmoudi">
</div>
<div class="hero__text" markdown>

:material-school-outline: Industrial Engineering · Operations Research
{ .hero__badge }

# Ali Mahmoudi, Ph.D. { .hero__name }

<p class="hero__line">My research integrates machine learning, mathematical optimization, and game theory to advance <span class="roles" data-roles="bi-level optimization|sustainable transportation systems|strategic decision-making|supply chain management">bi-level optimization</span></p>
<p class="hero__line hero__line--muted">Dalhousie University, Halifax, Nova Scotia, Canada</p>


<div class="hero__actions" markdown>
[:material-file-document-outline: Curriculum Vitae](cv.pdf){ .md-button .md-button--primary }
[:material-email-outline: Get in Touch](mailto:Ali.mahmoudi@dal.ca){ .md-button }
</div>

</div>
</div>
</div>


I recently earned my Ph.D. in Industrial Engineering from Dalhousie University, building on an academic foundation that combines a B.Sc. in Computer Science and an M.Sc. in Industrial Engineering. My interdisciplinary background bridges algorithmic computing, mathematical modeling, and decision science to solve complex, large-scale real-world problems.

My research centers on **optimization**, **game theory**, and **transportation**—with particular focus on bi-level and Stackelberg optimization, evolutionary game theory, robust optimization, machine learning-accelerated optimization, and urban public transit decarbonization. Across my work, I develop analytical and computational frameworks that capture strategic interactions among policy makers, operators, and travelers while accounting for operational and demand uncertainties.

I am advancing this research agenda toward postdoctoral work and a long-term academic career focused on high-impact publications, mathematical modeling, and data-driven decision support for sustainable infrastructure.

## Research Interests

<div class="areas" markdown>

<div class="area" markdown>
:material-graph-outline:{ .area__icon }

**Bi-level (Stackelberg) optimization**

Leader–follower models of policy makers and operators.
</div>

<div class="area" markdown>
:material-function-variant:{ .area__icon }

**Mixed-integer linear programming**

Exact formulations solved on a real network of 78 routes and 368 buses.
</div>

<div class="area" markdown>
:material-chess-knight:{ .area__icon }

**Evolutionary game theory**

How travelers and operators adapt to new technology and policy.
</div>

<div class="area" markdown>
:material-bus-electric:{ .area__icon }

**Sustainable transportation**

Decarbonizing urban bus fleets with hydrogen and electric technologies.
</div>

<div class="area" markdown>
:material-truck-delivery-outline:{ .area__icon }

**Supply chain logistics**

Pricing, coordination and network design under government intervention.
</div>

<div class="area" markdown>
:material-brain:{ .area__icon }

**Machine-learning-accelerated optimization**

Learning-assisted solution methods for large bi-level models.
</div>

</div>

## Current Status

<div class="grid cards" markdown>

-   :material-school:{ .lg .middle } **Current Role**

    ---

    **Ph.D. in Industrial Engineering**  
    Dalhousie University, Halifax, Canada

-   :material-compass-outline:{ .lg .middle } **Starting January 2027**

    ---

    **Postdoctoral Fellow**  
    Department of Industrial Engineering, Dalhousie University

-   :material-briefcase-search-outline:{ .lg .middle } **Academic Trajectory**

    ---

    **Seeking Tenure-Track Faculty Positions**  
    Industrial / Systems Engineering & Operations Research

</div>

## Recent News

<div class="timeline" markdown>

- **December 2, 2026** — Successfully completed my **Ph.D. dissertation defense** in Industrial Engineering at Dalhousie University (*"Towards Green Mobility: A Comprehensive Analysis of Public Transportation's Transition to Hydrogen Energy"*).
- **Summer 2026** — Presented at the **Canadian Operational Research Society (CORS 2026)** in Kingston, Canada, and received the **Transportation and Logistics SIG Gilbert Laporte Student Paper Award** for equity-aware bi-level urban bus fleet transition modeling.
- **Summer 2026** — Presented bi-level optimization research on equitable public bus fleet transition under uncertainty at the **International Conference on Operations Research (OR 2026)** in Passau, Germany.
- **2026** — Published *"From waste to profit: An environmental, social, and governance (ESG) framework for integrating recycled plastic into sustainable concrete production"* in ***Transportation Research Part E: Logistics and Transportation Review*** (Vol. 209, 104757). See [Publications](publications.md).

</div>

</div>

</div>
