# Apollo Lab at Yale

The lab website is a Jekyll site. Run `bundle install`, then `bundle exec jekyll serve` and open [the local site](http://127.0.0.1:4000/). Use `bundle exec jekyll build` to check the generated files. GitHub Pages builds the site using the contents of this repository. No rendering tools are needed to publish it.

## Updating content

- [Research](./_data/research.yml) contains project titles, descriptions, media and selected papers. The [agenda](./_data/research_agenda.yml) groups projects by title. For each project, a list of media items with `type` and `src` supplies both the homepage gallery and the research detail. The project URL uses its title slug.
- [Robots](./_data/robots.yml) contains one record per selectable setup. Set `quantity` to the number of platforms and use `mount.quantity` for the total number of mounted arms of that type. The page sums both and lists the arm on the same row as its carrier. Each ID selects a matching GLB and WebP in [the robot artwork directory](./assets/motion/art/robots/).
- [Team](./_data/team.yml) uses role separators and sorts names within each section. Alumni use the text-only layout even when a source photo exists. Current members use their portraits when available. Each entry in `threads` must match a research title.
- [Publications](./_data/publications.yml) uses the paper title for permalinks and selected-publication matches. Populate `threads` for the project filter. The year, venue, type and author filters are generated from the papers.
- [News](./_data/news.yml) lists the newest entry first. Each entry uses its own type for display and filtering. The `media` list supports paths or objects with `src`, optional `caption` and optional `type`. The homepage uses `posts_on_home` in [the site configuration](./_config.yml).
- [Pages](./pages/) contain page-specific text and settings. Shared page structure lives in [_layouts](./_layouts/) and [_includes](./_includes/). Edit [the navigation](./_data/navigation.yml) to update the menu.

## Motion Study

[The theme](./assets/motion/) contains the self-hosted typefaces and artwork, site.css for common styles and Home, research.css for the figures, pages.css for interior layouts and site.js for interactions. The earlier Petridish styles in _sass are no longer linked by the site.

The [opening film](./assets/motion/art/apollo-welcome-navy.mp4) uses the original transparent WebM animation composited over navy before encoding. The mobile and desktop players share the same file and need no SVG color filter. Playback respects the `welcome_intro` setting and reduced-motion preference. To review it again, visit [the replay URL](http://127.0.0.1:4000/?replay). The xArm 7 model uses UFACTORY geometry and kinematics. Its [license](./assets/motion/art/UFACTORY-LICENSE.txt) accompanies the render. The 3D pose, point cloud and projected coordinate frames are illustrative.

The homepage and Research share [one media template](./_includes/plate.html). Each of the 11 projects has a looping animation. The homepage selects its first slide using `gallery_lead` in [home.md](./pages/home.md). For a custom animated study, set `type: study`, supply `alt` and the MP4 path in `src`, and place the matching JPG poster beside it. The studies illustrate learning from tracking error, vector recovery from directional derivatives, mesh reconstruction, full-body motion, coordinated viewpoint selection and manipulation, convergence of optimization paths, object pose, manipulation steps, instrument geometry, visual attention, and the xArm kinematic chain. They depict concepts and contain no experimental results. Studies play inline without opening a viewer. The project title and **Explore this work** link lead to the corresponding Research section. With reduced motion enabled, the studies display their posters and expandable sections switch instantly.

The learning animation shows a simulated xArm making incremental corrections. The vector recovery study combines two directional measurements of a smooth function on its tangent plane. The optional `original` field in the research data records the source image or GIF for reference. The motion generation study uses [Fourier’s GR-1 T1 description and hand geometry](https://github.com/FFTAI/Wiki-GRx-Models/tree/aacfbfd4ed78e2b5d6f6f080cc02e2535e4c8fee/GRX/GR1/gr1t1) with a custom trajectory, materials and camera work. See [Fourier's license](./assets/motion/art/FOURIER-GR1-LICENSE.txt).

## Robot models

[The Robots page](./_layouts/robots.html) loads a selected GLB in [robots.js](./assets/motion/robots.js) and falls back to its Blender portrait without WebGL 2. Drag horizontally or use the arrow keys on the focused turntable. Each model has a loop of joint motions. Drag to hold the pose while rotating the platform. Pause motion stops both the turntable and the joints. Playback stops offscreen and starts paused for visitors who prefer reduced motion.

Show dimensions overlays centimetre rulers in the current turntable view. They measure the assembled model in its current pose, including mounted arms, hands and grippers. The measurements use the robot’s own axes so that rotating the platform does not affect them. Each configuration is framed individually. Poses, finishes, camera mounts and mounting adapters are illustrative. The GR-1 is part of the research illustrations only.

Geometry and kinematics come from [UFACTORY](https://github.com/xArm-Developer/xarm_ros/tree/64ee0e91d4f2cc38b69c6650f0328d7fc7e494af/xarm_description), [Unitree](https://github.com/unitreerobotics/unitree_ros/tree/247d4bb35c692b82bd83e39a9ef710d6747c9c53/robots) and [Unitree’s D1 model](https://github.com/unitreerobotics/unitree_ros/issues/116). The wheeled R1-A7-D uses [Unitree’s left and right Dex3-1 hands](https://github.com/unitreerobotics/unitree_ros/tree/247d4bb35c692b82bd83e39a9ef710d6747c9c53/robots/dexterous_hand_description/dex3_1) with the R1 RGB camera housings positioned at the wrists. The browser module bundles Three.js r180 and MeshoptDecoder locally. The repository includes notices for [UFACTORY](./assets/motion/art/UFACTORY-LICENSE.txt), [Unitree](./assets/motion/art/UNITREE-LICENSE.txt), [Three.js](./assets/motion/art/THREE-LICENSE.txt) and [meshoptimizer](./assets/motion/art/MESHOPT-LICENSE.txt).

## Photography

The small files in art/people and art/previews are display copies. When replacing a source photo under assets/theme/images, also update or remove the corresponding smaller file. If a smaller version is absent the full image is used automatically.
