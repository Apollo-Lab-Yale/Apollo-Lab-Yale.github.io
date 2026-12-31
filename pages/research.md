---
title: Research
permalink: /research/
layout: research
---

<div class="spread">
  <div>
    <h1>{{ page.title }}</h1>
    <h2 class="smallcap">Our research mission</h2>
    <p class="statement">We develop the computational foundations for robots that can update their understanding, actions, and skills as the world changes.</p>
    <nav class="jump" aria-label="Research questions">
      {% for group in site.data.research_agenda %}{% if group.kind == 'core' %}
        <a href="#{{ group.id }}">{{ group.label }} <span aria-hidden="true">↓</span></a>
      {% endif %}{% endfor %}
    </nav>
  </div>
  <img class="reach" src="{{ '/assets/motion/art/reach.png' | relative_url }}" alt="Point clouds of the xArm 7 at three positions along a reach toward the duck" width="1600" height="1130">
</div>

<div class="mission prose">
  <div>
    <p>A robot working in an unfamiliar environment needs to gather useful information, revise its actions, and learn from what happens. Our research asks how to make those updates practical within the time and computation available during operation.</p>
    <p>We exploit geometry, reuse information across related computations, and learn efficiently from experience. These ideas connect our work in perception, planning, learning, and optimization.</p>
  </div>
  <div>
    <h2>For example...</h2>
    <p>Imagine a robot reaching for an unfamiliar object as its surroundings change. It must build a useful model of the object, choose where to look, revise its motion, and use the outcome to improve its next attempt.</p>
    <p>Our projects address different parts of this process. Our longer-term goal is to bring these capabilities together so that better perception informs action, and experience improves both.</p>
  </div>
</div>
