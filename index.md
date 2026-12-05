---
layout: default
title: Notes
---

Des notes techniques, écrites quand j'ai besoin de garder quelque chose.

<ul>
{% assign notes = site.notes | sort: "date" | reverse %}
{% for n in notes %}
  <li><a href="{{ n.url | relative_url }}">{{ n.title }}</a> <small>({{ n.date | date: "%Y-%m-%d" }})</small></li>
{% endfor %}
</ul>

Le code est sur [GitHub](https://github.com/DmHoly).
