---
title: Projects & Code
---

# Projects & Code

## Technical Stack

| Area | Tools |
|---|---|
| **Programming** | Python, MATLAB |
| **Optimization** | GAMS, MILP solvers (YOUR_SOLVERS) |
| **Desktop apps** | Tkinter |
| **Workflow** | Git, GitHub |

## Case Study: Urban Transit Network Optimization

An empirical application on a real urban network of **78 routes** and **368 buses**.

- **Method:** bi-level Stackelberg model solved as a MILP
- **Output:** YOUR_KEY_RESULT
- **Paper:** see [Publications](publications.md)

### Example snippet

```python
import pulp

model = pulp.LpProblem("fleet_assignment", pulp.LpMinimize)
x = pulp.LpVariable.dicts("x", [(b, r) for b in buses for r in routes], cat="Binary")
model += pulp.lpSum(cost[b, r] * x[b, r] for b in buses for r in routes)
```

## Software Tools

### YOUR TOOL NAME (Tkinter)
Short description of what the desktop application does.
[:fontawesome-brands-github: Source code](https://github.com/YOUR_GITHUB_USERNAME/YOUR_REPO){ .md-button }