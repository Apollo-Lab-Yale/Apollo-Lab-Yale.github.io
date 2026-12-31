---
title: Robots
permalink: /robots/
layout: robots
---
{% assign count = 0 %}
{% for robot in site.data.robots %}{% assign count = count | plus: robot.quantity | plus: robot.mount.quantity %}{% endfor %}
{% assign numbers = "zero one two three four five six seven eight nine ten" | split: " " %}
{% assign setups = site.data.robots.size %}
The APOLLO Lab currently has **{{ count }} robots**, shown here in {{ numbers[setups] | default: setups }} configurations.
