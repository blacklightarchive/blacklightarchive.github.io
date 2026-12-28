---
# the default layout is 'page'
title: About
description: Learn about Blacklight Archive's security research focus.
icon: fas fa-info-circle
order: 4
---

# Blacklight Archive

Blacklight Archive is a security research group dedicated to understanding how modern threats operate and how they can be detected, contained, and remediated. We combine technical analysis with clear reporting so findings remain useful to researchers and defenders.

## Research areas

- **Malware analysis:** Static and dynamic analysis, behavioral research, reverse engineering, and extraction of indicators.
- **Threat research:** Mapping adversary behavior, tracking campaigns, and translating technical evidence into intelligence.
- **Vulnerability research:** Identifying, reproducing, and responsibly reporting software weaknesses.
- **Detection engineering:** Developing practical detections and analyst-ready evidence from observed activity.

## How we work

1. Establish scope and preserve evidence.
2. Reproduce behavior in controlled environments.
3. Separate observed facts from analytical assumptions.
4. Document findings with reproducible artifacts.
5. Coordinate disclosure and defensive follow-up where applicable.

## Responsible disclosure

Security findings are handled with care. We avoid unauthorized access, unnecessary disclosure of sensitive details, and publication of instructions that could enable harm. When reporting vulnerabilities, we prioritize the safety of affected users and provide vendors a reasonable opportunity to remediate the issue.

## Contact

- GitHub: [Blacklight Archive](https://github.com/blacklightarchive){% if site.social.email %}
- Private reports: [{{ site.social.email }}](mailto:{{ site.social.email }}){% endif %}
