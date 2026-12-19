/* ==========================================================================
   Pulling Punches — Interactive Charts, Video Switchers & UI Logic
   All quantitative numbers match Tables I–V of the paper verbatim.
   ========================================================================== */

(function () {
  "use strict";

  // ------------------------------------------------------------------------
  // 1. Generic Tab / Segmented Switcher
  // ------------------------------------------------------------------------
  function initSwitchers() {
    document.querySelectorAll("[data-switcher]").forEach((group) => {
      const targetId = group.getAttribute("data-switcher");
      const container = document.getElementById(targetId);
      if (!container) return;

      const buttons = group.querySelectorAll("[data-tab]");
      const panels = container.querySelectorAll("[data-panel]");

      buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.getAttribute("data-tab");
          buttons.forEach((b) => {
            const isActive = b === btn;
            b.classList.toggle("active", isActive);
            b.setAttribute("aria-selected", String(isActive));
          });
          panels.forEach((panel) => {
            const isMatch = panel.getAttribute("data-panel") === key;
            panel.classList.toggle("active", isMatch);
            // Pause hidden videos; immediately play newly active video
            panel.querySelectorAll("video").forEach((v) => {
              if (!isMatch) {
                v.pause();
              } else if (v.hasAttribute("data-autoplay")) {
                v.muted = true;
                v.play().catch(() => {});
              }
            });
          });
        });
      });
    });
  }

  // ------------------------------------------------------------------------
  // 2. Helper to build SVG elements cleanly
  // ------------------------------------------------------------------------
  const SVG_NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs = {}, text = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    if (text !== null) node.textContent = text;
    return node;
  }

  // ------------------------------------------------------------------------
  // 3. Chart 1: Main Results (Tables I & II — 480 episodes per condition)
  // ------------------------------------------------------------------------
  const MAIN_DATA = {
    jab: {
      title: "Task 1: Left Jab (N = 480 episodes / condition)",
      rows: [
        { cond: "Clear", baseDanger: 0.0, oursDanger: 0.0, baseMpjpe: 112.7, oursMpjpe: 134.9, change: "+22 mm" },
        { cond: "Train mix", baseDanger: 49.8, oursDanger: 1.5, baseMpjpe: 116.1, oursMpjpe: 128.0, change: "34× fewer" },
        { cond: "Static front", baseDanger: 75.4, oursDanger: 0.6, baseMpjpe: 104.7, oursMpjpe: 114.1, change: "121× fewer" },
        { cond: "Close-in (OOD)", baseDanger: 63.1, oursDanger: 3.3, baseMpjpe: 138.4, oursMpjpe: 135.4, change: "19× fewer" },
        { cond: "Full DR + push", baseDanger: 52.5, oursDanger: 0.8, baseMpjpe: 115.3, oursMpjpe: 129.0, change: "63× fewer" },
      ],
    },
    hold: {
      title: "Task 2: Arms-Raised Hold (N = 480 episodes / condition)",
      rows: [
        { cond: "Clear", baseDanger: 0.0, oursDanger: 0.0, baseMpjpe: 129.4, oursMpjpe: 142.5, change: "+13 mm" },
        { cond: "Train mix", baseDanger: 29.4, oursDanger: 0.4, baseMpjpe: 164.9, oursMpjpe: 379.1, change: "70× fewer" },
        { cond: "Speed × mass grid", baseDanger: 42.1, oursDanger: 1.0, baseMpjpe: 177.6, oursMpjpe: 455.1, change: "40× fewer" },
        { cond: "Full DR + push", baseDanger: 28.1, oursDanger: 0.8, baseMpjpe: 171.3, oursMpjpe: 382.8, change: "34× fewer" },
      ],
    },
  };

  let mainTask = "jab";
  let mainMetric = "danger";

  function renderMainChart() {
    const host = document.getElementById("main-results-chart");
    if (!host) return;
    host.innerHTML = "";

    const ds = MAIN_DATA[mainTask];
    const rows = ds.rows;
    const isDanger = mainMetric === "danger";
    const maxVal = isDanger ? 85 : mainTask === "jab" ? 175 : 520;
    const ticks = isDanger
      ? [0, 20, 40, 60, 80]
      : mainTask === "jab"
      ? [0, 40, 80, 120, 160]
      : [0, 100, 200, 300, 400, 500];

    const W = 880;
    const H = 310;
    const pad = { top: 28, right: 24, bottom: 54, left: 66 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const svg = el("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "chart-svg",
      role: "img",
      "aria-label": ds.title,
    });

    // Gridlines & Y axis
    ticks.forEach((t) => {
      const y = pad.top + plotH - (t / maxVal) * plotH;
      svg.appendChild(
        el("line", {
          x1: pad.left,
          x2: W - pad.right,
          y1: y,
          y2: y,
          stroke: t === 0 ? "#9ca3af" : "#e5e7eb",
          "stroke-width": t === 0 ? 1.4 : 1,
          "stroke-dasharray": t === 0 ? "none" : "4 4",
        })
      );
      svg.appendChild(
        el(
          "text",
          {
            x: pad.left - 10,
            y: y + 4,
            "text-anchor": "end",
            fill: "#4b5563",
            "font-size": 12,
            "font-family": "JetBrains Mono, monospace",
          },
          isDanger ? `${t}%` : `${t}`
        )
      );
    });

    // Y axis title
    svg.appendChild(
      el(
        "text",
        {
          x: 18,
          y: pad.top + plotH / 2,
          transform: `rotate(-90 18 ${pad.top + plotH / 2})`,
          "text-anchor": "middle",
          fill: "#374151",
          "font-size": 12.5,
          "font-weight": 700,
          "font-family": "Plus Jakarta Sans, sans-serif",
        },
        isDanger ? "Dangerous Contact Rate (%) ↓" : "Tracking Error MPJPE (mm) ↓"
      )
    );

    const groupW = plotW / rows.length;
    const barW = Math.min(44, groupW * 0.28);
    const gap = 8;

    rows.forEach((r, i) => {
      const cx = pad.left + groupW * (i + 0.5);
      const bVal = isDanger ? r.baseDanger : r.baseMpjpe;
      const oVal = isDanger ? r.oursDanger : r.oursMpjpe;

      const bH = Math.max(2, (bVal / maxVal) * plotH);
      const oH = Math.max(2, (oVal / maxVal) * plotH);

      const bx = cx - barW - gap / 2;
      const ox = cx + gap / 2;

      // Base bar
      svg.appendChild(
        el("rect", {
          x: bx,
          y: pad.top + plotH - bH,
          width: barW,
          height: bH,
          rx: 5,
          fill: isDanger ? "#d9534f" : "#64748b",
        })
      );
      svg.appendChild(
        el(
          "text",
          {
            x: bx + barW / 2,
            y: pad.top + plotH - bH - 7,
            "text-anchor": "middle",
            fill: isDanger ? "#991b1b" : "#334155",
            "font-size": 11.5,
            "font-weight": 700,
            "font-family": "JetBrains Mono, monospace",
          },
          isDanger ? `${bVal.toFixed(1)}%` : `${bVal.toFixed(1)}`
        )
      );

      // Ours bar
      svg.appendChild(
        el("rect", {
          x: ox,
          y: pad.top + plotH - oH,
          width: barW,
          height: oH,
          rx: 5,
          fill: "#0d7a46",
        })
      );
      svg.appendChild(
        el(
          "text",
          {
            x: ox + barW / 2,
            y: pad.top + plotH - oH - 7,
            "text-anchor": "middle",
            fill: "#065f46",
            "font-size": 11.5,
            "font-weight": 800,
            "font-family": "JetBrains Mono, monospace",
          },
          isDanger ? `${oVal.toFixed(1)}%` : `${oVal.toFixed(1)}`
        )
      );

      // Condition label
      svg.appendChild(
        el(
          "text",
          {
            x: cx,
            y: pad.top + plotH + 22,
            "text-anchor": "middle",
            fill: "#111827",
            "font-size": 12.5,
            "font-weight": 700,
            "font-family": "Plus Jakarta Sans, sans-serif",
          },
          r.cond
        )
      );

      // Delta sub-label
      svg.appendChild(
        el(
          "text",
          {
            x: cx,
            y: pad.top + plotH + 39,
            "text-anchor": "middle",
            fill: r.cond === "Clear" ? "#6b7280" : "#0d7a46",
            "font-size": 11,
            "font-weight": 700,
            "font-family": "JetBrains Mono, monospace",
          },
          r.change
        )
      );
    });

    host.appendChild(svg);

    // Update legend base swatch color
    const baseSwatch = document.getElementById("main-legend-base-swatch");
    if (baseSwatch) {
      baseSwatch.style.background = isDanger ? "#d9534f" : "#64748b";
    }
  }

  function initMainChartControls() {
    document.querySelectorAll("[data-main-task]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mainTask = btn.getAttribute("data-main-task");
        document.querySelectorAll("[data-main-task]").forEach((b) => b.classList.toggle("active", b === btn));
        renderMainChart();
      });
    });
    document.querySelectorAll("[data-main-metric]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mainMetric = btn.getAttribute("data-main-metric");
        document.querySelectorAll("[data-main-metric]").forEach((b) => b.classList.toggle("active", b === btn));
        renderMainChart();
      });
    });
    renderMainChart();
  }

  // ------------------------------------------------------------------------
  // 4. Chart 2: Ablations Safety-Tracking Trade-off (Table III, Left Jab)
  // ------------------------------------------------------------------------
  function renderAblationChart() {
    const host = document.getElementById("ablation-chart");
    if (!host) return;
    host.innerHTML = "";

    const pts = [
      { name: "Lagrangian (ours)", mpjpe: 131.8, danger: 1.0, fall: "0.0%", color: "#0d7a46", r: 9, dx: 16, dy: -16, bold: true },
      { name: "Reward only", mpjpe: 119.5, danger: 3.1, fall: "0.0%", color: "#2563eb", r: 7, dx: 14, dy: -6 },
      { name: "Safety + fall + KL (β=1e-3)", mpjpe: 173.8, danger: 6.1, fall: "0.2%", color: "#d97706", r: 7, dx: 14, dy: 4 },
      { name: "Safety only + fall cost", mpjpe: 451.7, danger: 0.0, fall: "0.0%", color: "#7c3aed", r: 7, dx: -168, dy: -14 },
      { name: "Safety only (100% falls!)", mpjpe: 165.5, danger: 0.0, fall: "100%", color: "#dc2626", r: 7, dx: 16, dy: -4, hollow: true },
    ];

    const W = 820;
    const H = 290;
    const pad = { top: 28, right: 30, bottom: 52, left: 66 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const xMin = 80;
    const xMax = 490;
    const yMin = -0.5;
    const yMax = 7.5;

    const sx = (v) => pad.left + ((v - xMin) / (xMax - xMin)) * plotW;
    const sy = (v) => pad.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

    const svg = el("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "chart-svg",
      role: "img",
      "aria-label": "Ablations safety vs tracking error trade-off",
    });

    // Ideal corner shading (bottom-left)
    svg.appendChild(
      el("rect", {
        x: pad.left,
        y: sy(2.0),
        width: sx(160) - pad.left,
        height: sy(-0.5) - sy(2.0),
        fill: "#ecfdf5",
        rx: 6,
      })
    );
    svg.appendChild(
      el(
        "text",
        {
          x: pad.left + 8,
          y: sy(-0.32),
          fill: "#0d7a46",
          "font-size": 10.5,
          "font-weight": 700,
          "font-family": "Plus Jakarta Sans, sans-serif",
        },
        "Safe & Accurate Zone"
      )
    );

    // Gridlines
    [100, 150, 200, 250, 300, 350, 400, 450].forEach((tx) => {
      const x = sx(tx);
      svg.appendChild(
        el("line", { x1: x, x2: x, y1: pad.top, y2: pad.top + plotH, stroke: "#e5e7eb", "stroke-dasharray": "4 4" })
      );
      svg.appendChild(
        el("text", { x, y: pad.top + plotH + 18, "text-anchor": "middle", fill: "#4b5563", "font-size": 11.5, "font-family": "JetBrains Mono, monospace" }, `${tx}`)
      );
    });
    [0, 2, 4, 6].forEach((ty) => {
      const y = sy(ty);
      svg.appendChild(
        el("line", { x1: pad.left, x2: W - pad.right, y1: y, y2: y, stroke: ty === 0 ? "#9ca3af" : "#e5e7eb", "stroke-dasharray": ty === 0 ? "none" : "4 4" })
      );
      svg.appendChild(
        el("text", { x: pad.left - 10, y: y + 4, "text-anchor": "end", fill: "#4b5563", "font-size": 11.5, "font-family": "JetBrains Mono, monospace" }, `${ty}%`)
      );
    });

    // Axis titles
    svg.appendChild(
      el(
        "text",
        {
          x: pad.left + plotW / 2,
          y: H - 10,
          "text-anchor": "middle",
          fill: "#374151",
          "font-size": 12.5,
          "font-weight": 700,
          "font-family": "Plus Jakarta Sans, sans-serif",
        },
        "Train-Mix Tracking Error MPJPE (mm) ↓"
      )
    );
    svg.appendChild(
      el(
        "text",
        {
          x: 18,
          y: pad.top + plotH / 2,
          transform: `rotate(-90 18 ${pad.top + plotH / 2})`,
          "text-anchor": "middle",
          fill: "#374151",
          "font-size": 12.5,
          "font-weight": 700,
          "font-family": "Plus Jakarta Sans, sans-serif",
        },
        "Train-Mix Dangerous (%) ↓"
      )
    );

    // Points & labels
    pts.forEach((p) => {
      const x = sx(p.mpjpe);
      const y = sy(p.danger);
      if (p.bold) {
        svg.appendChild(el("circle", { cx: x, cy: y, r: 15, fill: "rgba(13, 122, 70, 0.16)" }));
      }
      svg.appendChild(
        el("circle", {
          cx: x,
          cy: y,
          r: p.r,
          fill: p.hollow ? "#ffffff" : p.color,
          stroke: p.color,
          "stroke-width": p.hollow ? 3 : 2,
        })
      );
      svg.appendChild(
        el(
          "text",
          {
            x: x + p.dx,
            y: y + p.dy,
            fill: p.bold ? "#065f46" : "#1f2937",
            "font-size": p.bold ? 12.5 : 11.5,
            "font-weight": p.bold ? 800 : 600,
            "font-family": "Plus Jakarta Sans, sans-serif",
          },
          `${p.name}`
        )
      );
      svg.appendChild(
        el(
          "text",
          {
            x: x + p.dx,
            y: y + p.dy + 14,
            fill: "#6b7280",
            "font-size": 10.5,
            "font-family": "JetBrains Mono, monospace",
          },
          `${p.danger.toFixed(1)}% · ${p.mpjpe.toFixed(1)} mm`
        )
      );
    });

    host.appendChild(svg);
  }

  // ------------------------------------------------------------------------
  // 5. Chart 3: One-Step Q-CBF Safety Filter Comparison (Table V, N=512)
  // ------------------------------------------------------------------------
  const QCBF_DATA = [
    { label: "Lagrangian Critic + Safety Fallback", short: "Lag Critic + Safety FB", train: 0.8, front: 0.6, ood: 3.9, highlight: true },
    { label: "Lagrangian (always active)", short: "Lagrangian (always on)", train: 1.2, front: 3.5, ood: 6.6 },
    { label: "Lagrangian Critic + Lagrangian Residual", short: "Lag Critic + Lag Res", train: 1.6, front: 3.3, ood: 8.8 },
    { label: "Safety Critic + Safety Fallback", short: "Safety Critic + Safety FB", train: 2.1, front: 0.8, ood: 6.3 },
    { label: "Safety Critic + Lagrangian Fallback", short: "Safety Critic + Lag FB", train: 7.4, front: 5.3, ood: 18.8 },
  ];

  function renderQcbfChart() {
    const host = document.getElementById("qcbf-chart");
    if (!host) return;
    host.innerHTML = "";

    const W = 880;
    const H = 300;
    const pad = { top: 26, right: 24, bottom: 52, left: 66 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    const maxVal = 22;

    const svg = el("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "chart-svg",
      role: "img",
      "aria-label": "One-step Q-CBF filter dangerous contact rates across suites",
    });

    [0, 5, 10, 15, 20].forEach((t) => {
      const y = pad.top + plotH - (t / maxVal) * plotH;
      svg.appendChild(
        el("line", {
          x1: pad.left,
          x2: W - pad.right,
          y1: y,
          y2: y,
          stroke: t === 0 ? "#9ca3af" : "#e5e7eb",
          "stroke-dasharray": t === 0 ? "none" : "4 4",
        })
      );
      svg.appendChild(
        el("text", { x: pad.left - 10, y: y + 4, "text-anchor": "end", fill: "#4b5563", "font-size": 12, "font-family": "JetBrains Mono, monospace" }, `${t}%`)
      );
    });

    svg.appendChild(
      el(
        "text",
        {
          x: 18,
          y: pad.top + plotH / 2,
          transform: `rotate(-90 18 ${pad.top + plotH / 2})`,
          "text-anchor": "middle",
          fill: "#374151",
          "font-size": 12,
          "font-weight": 700,
          "font-family": "Plus Jakarta Sans, sans-serif",
        },
        "Dangerous Contact Rate (%) ↓"
      )
    );

    const seriesColors = ["#0d7a46", "#2563eb", "#d95d00"];
    const groupW = plotW / QCBF_DATA.length;
    const barW = 24;
    const gap = 5;

    QCBF_DATA.forEach((d, i) => {
      const cx = pad.left + groupW * (i + 0.5);
      if (d.highlight) {
        svg.appendChild(
          el("rect", {
            x: cx - groupW * 0.45,
            y: pad.top - 6,
            width: groupW * 0.9,
            height: plotH + 10,
            rx: 8,
            fill: "#eefaf4",
          })
        );
      }
      const vals = [d.train, d.front, d.ood];
      const totalW = 3 * barW + 2 * gap;
      vals.forEach((v, j) => {
        const bh = Math.max(2, (v / maxVal) * plotH);
        const x = cx - totalW / 2 + j * (barW + gap);
        const y = pad.top + plotH - bh;
        svg.appendChild(el("rect", { x, y, width: barW, height: bh, rx: 4, fill: seriesColors[j] }));
        svg.appendChild(
          el(
            "text",
            {
              x: x + barW / 2,
              y: y - 5,
              "text-anchor": "middle",
              fill: "#111827",
              "font-size": 10.2,
              "font-weight": d.highlight ? 800 : 600,
              "font-family": "JetBrains Mono, monospace",
            },
            `${v.toFixed(1)}`
          )
        );
      });

      svg.appendChild(
        el(
          "text",
          {
            x: cx,
            y: pad.top + plotH + 22,
            "text-anchor": "middle",
            fill: d.highlight ? "#065f46" : "#111827",
            "font-size": 11.2,
            "font-weight": d.highlight ? 800 : 600,
            "font-family": "Plus Jakarta Sans, sans-serif",
          },
          d.short
        )
      );
      if (d.highlight) {
        svg.appendChild(
          el(
            "text",
            {
              x: cx,
              y: pad.top + plotH + 38,
              "text-anchor": "middle",
              fill: "#0d7a46",
              "font-size": 10.2,
              "font-weight": 700,
              "font-family": "JetBrains Mono, monospace",
            },
            "Lowest unsafe across all 3 suites"
          )
        );
      }
    });

    host.appendChild(svg);
  }

  // ------------------------------------------------------------------------
  // 6. BibTeX Copy Button
  // ------------------------------------------------------------------------
  function initBibtexCopy() {
    const btn = document.getElementById("copy-bibtex-btn");
    const pre = document.getElementById("bibtex-content");
    if (!btn || !pre) return;

    btn.addEventListener("click", async () => {
      const text = pre.textContent.trim();
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = "Copied!";
        btn.classList.add("copied");
        setTimeout(() => {
          btn.textContent = "Copy BibTeX";
          btn.classList.remove("copied");
        }, 1800);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        btn.textContent = "Copied!";
        btn.classList.add("copied");
        setTimeout(() => {
          btn.textContent = "Copy BibTeX";
          btn.classList.remove("copied");
        }, 1800);
      }
    });
  }

  // ------------------------------------------------------------------------
  // 7. Sticky Nav Active Section Highlighting
  // ------------------------------------------------------------------------
  function initScrollSpy() {
    const links = Array.from(document.querySelectorAll(".nav-links a[href^='#']"));
    const sections = links
      .map((a) => document.querySelector(a.getAttribute("href")))
      .filter(Boolean);

    if (!("IntersectionObserver" in window) || !sections.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = "#" + entry.target.id;
            links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === id));
          }
        });
      },
      { rootMargin: "-25% 0px -65% 0px", threshold: 0 }
    );
    sections.forEach((s) => io.observe(s));
  }

  // ------------------------------------------------------------------------
  // 8. Smart Viewport Video Autoplay (Active Tabs Only)
  // ------------------------------------------------------------------------
  function initVideoAutoplay() {
    const videos = Array.from(document.querySelectorAll("video[data-autoplay]"));
    if (!videos.length) return;

    function isPanelActive(v) {
      const panel = v.closest("[data-panel]");
      return !panel || panel.classList.contains("active");
    }

    videos.forEach((v) => {
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      if (!isPanelActive(v)) {
        v.pause();
      } else {
        v.play().catch(() => {});
      }
    });

    if (!("IntersectionObserver" in window)) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const v = entry.target;
          if (!isPanelActive(v)) {
            v.pause();
            return;
          }
          if (entry.isIntersecting) {
            v.muted = true;
            v.play().catch(() => {});
          } else {
            v.pause();
          }
        });
      },
      { threshold: 0.15 }
    );
    videos.forEach((v) => io.observe(v));
  }

  // ------------------------------------------------------------------------
  // Init on DOM Ready
  // ------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", () => {
    initSwitchers();
    initMainChartControls();
    renderAblationChart();
    renderQcbfChart();
    initBibtexCopy();
    initScrollSpy();
    initVideoAutoplay();
  });
})();
