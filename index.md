---
layout: default
title: Notes
---

Des notes techniques, écrites quand j'ai besoin de garder quelque chose. Les notes grisées sont des plans, pas encore rédigés.

{% assign groups = site.notes | group_by: "category" | sort: "name" %}
{% for g in groups %}
## {{ g.name }}
<ul>
{% for n in g.items %}
  <li{% if n.draft %} class="draft"{% endif %}><a href="{{ n.url | relative_url }}">{{ n.title }}</a>{% if n.draft %} <small>(à écrire)</small>{% endif %}</li>
{% endfor %}
</ul>
{% endfor %}

Le code est sur [GitHub](https://github.com/DmHoly).
