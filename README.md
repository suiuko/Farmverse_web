# FarmVerse

[Explore FarmVerse](https://suiuko.github.io/Farmverse_web/?lang=en) · [中文版](https://suiuko.github.io/Farmverse_web/?lang=zh)

[![Isaac Sim render of the FarmVerse rover at Rothamsted](assets/scene/rothamsted.jpg)](https://suiuko.github.io/Farmverse_web/)

FarmVerse is an agricultural robotics simulation project. The interactive atlas covers ten farm sites across 7.36 km² in England. The home page links the selected farm to its seasonal crops, grazing curves and equipment views. A recorded patrol follows a four-wheel rover from wheat rows to a pasture in NVIDIA Isaac Sim.

[**Herd encounters**](https://suiuko.github.io/Farmverse_web/herd.html?lang=en) · [**牛羊互动与草场变化**](https://suiuko.github.io/Farmverse_web/herd.html?lang=zh) · [**Isaac Sim controller & paired replays**](https://github.com/suiuko/Farmverse_web/releases/tag/herd-live-v1)

Each farm has two 20-second summer runs that differ in the rover command. Select a cow or sheep and switch between parking and approaching at the same timestamp. The two final maps distinguish pressure from grazing. Download a complete v4 farm and the controller, then run `~/isaacsim/python.sh kit_pasture.py "/path/to/FarmVerse-north_wyke"` from the extracted controller directory. Use W / S, A / D and B to drive, turn and brake. PhysX advances simplified bodies on the terrain. The legs use inverse kinematics. The optional North Wyke overlay adds two viewable recordings. These scenes and traces are simulated.

[**Patrol and downloads**](https://suiuko.github.io/Farmverse_web/patrol.html?lang=en) · [**牧场巡检与下载**](https://suiuko.github.io/Farmverse_web/patrol.html?lang=zh) · [All ten ZIPs and checksums](https://github.com/suiuko/Farmverse_web/releases/tag/farms-v4)

Select a farm, drag the map, choose an animal or scrub through the synchronized rover RGB, axial depth and aerial views. The 65-second summer patrol covers a 40 × 40 m plot. Tracks update at 4 Hz and frames every 2.5 seconds. All four seasonal scenes replay the same motion for visual comparison.

Extract one entire ZIP. In Isaac Sim 4.5 open `Open.usda`, switch to `/World/HerdCamera`, `/World/SheepCamera` or `/World/RestCamera` and press Play. `/World/Ackermann/RGBD` and `/World/Air/Camera` share the timeline. Herd responses are baked into skeletal animation. Downloadable packages include environment layers, assets, licences and checksums.

下载任意一个农场并完整解压，用 Isaac Sim 4.5 打开 `Open.usda`，选择上述相机并播放。切换 `Open-spring.usda` 等文件查看四季场景。动物反应为预先烘焙的仿真动画。

- [3D asset library](https://suiuko.github.io/Farmverse_web/library.html?lang=en) · [三维资产图鉴](https://suiuko.github.io/Farmverse_web/library.html?lang=zh). Rotate 21 livestock, machinery and plant models. Choose a farm to see where a model appears. Lighting is simplified for the browser, with still previews for devices without WebGL 2.
- [Capture browser](https://suiuko.github.io/Farmverse_web/library.html?lang=en&tab=images) · [场景与传感器](https://suiuko.github.io/Farmverse_web/library.html?lang=zh&tab=images). Filter 130 site renders, 50 previous-version references and 200 assembly, RGB and range views by farm and camera. Open a frame to see the original or jump to its matching farm and equipment.
- [File list](https://suiuko.github.io/Farmverse_web/library.html?lang=en&tab=files) · [文件清单](https://suiuko.github.io/Farmverse_web/library.html?lang=zh&tab=files). Search the 1,315 entries across ten farm scenes and one sensor collection by farm, file type or path. Select a farm archive to download its scene. The separate sensor collection is listed for reference.
- [Farm atlas and seasons](https://suiuko.github.io/Farmverse_web/platform.html?lang=en&site=lower_farm) · [地图与四季场景](https://suiuko.github.io/Farmverse_web/platform.html?lang=zh&site=lower_farm). Select a location, toggle layers or compare four seasonal renders. Ten windows include farm scenes, and another 37 show terrain and land cover.
- [Compare versions 2 and 3](https://suiuko.github.io/Farmverse_web/platform.html?lang=en&site=north_wyke#images) · [同机位对比](https://suiuko.github.io/Farmverse_web/platform.html?lang=zh&site=north_wyke#images). Use the slider to compare 50 pairs of Isaac Sim views across ten sites. Version 3 covers 7.36 km² on one-metre terrain grids. It contains 330 building footprints, 391 path and road segments, and 146 satellite-derived parcel candidates. Counts change with the mapped area. Roofs, doors and cladding are procedural.
- [Equipment](https://suiuko.github.io/Farmverse_web/platform.html?lang=en&site=lower_farm&robot=go2#devices) · [机器人与工具](https://suiuko.github.io/Farmverse_web/platform.html?lang=zh&site=lower_farm&robot=go2#devices). Inspect 40 summer assemblies across ten sites. The four platforms are a wheeled rover, Go2, G1 and a quadrotor. Compare 80 pairs of RGB and range images alongside IMU readings. In these equipment views the Unitree robots are on stands, the quadrotor is kinematic, and the tools illustrate mounting geometry.
- [Farm atlas](https://suiuko.github.io/Farmverse_web/#atlas) — Select a farm and drag to rotate the 3D model. Keyboard controls include the arrow keys, plus, minus and Home. Static previews are available on devices without WebGL 2.
- [Field mission](https://suiuko.github.io/Farmverse_web/#mission) — Watch a continuous 528 m simulated patrol at 9× speed. Switch between chase, onboard colour and depth cameras at the same point on the route.
- [Air and ground](https://suiuko.github.io/Farmverse_web/?lang=en#air-ground) · [空地同步巡检](https://suiuko.github.io/Farmverse_web/?lang=zh#air-ground). Compare the rover and drone at four moments in two Isaac Sim patrols over the same terrain, in spring fog and summer rain. Each pair marks the same animal using simulator labels. The values show median valid depth over the marked animal, measured along the camera axis. Each view uses its own colour scale.
- [Gallery](https://suiuko.github.io/Farmverse_web/#gallery) — Browse Isaac Sim renders of crops, livestock and farm machinery.

The homepage loops slow-motion footage rendered in NVIDIA Isaac Sim 4.5 from two recorded drives at Rothamsted. Clear skies and rain use the dry and muddy track replays respectively. Morning fog and sunset reuse the dry trajectory with different atmospheric settings. The pause button freezes the scene. With reduced motion enabled the page starts with a still frame.

The earlier 528 m demonstration combines the original simulation renders with an Isaac Sim replay from the approach to the pasture onward. The replay follows the recorded rover positions and headings, with height and tilt derived from the terrain. Updated models of 18 sheep and six cattle follow their recorded movements. All three views share the same timeline. The replay illustrates the existing run and does not report a new navigation test.

The atlas uses simplified meshes sampled at 2 m intervals from 1 m terrain grids. Vertical relief is exaggerated 2.25×. The elevation readout uses the original survey values. Building outlines and paths use mapped features. Roof shapes, widths and vegetation are approximate. See [sources, attribution and limits](platform/SOURCES.md). Simulated animals, crops, weather and activities do not describe the current use of the named sites.

The annual panel compares 365 simulated days under three grazing regimes at each core site. The 2025 [Open-Meteo historical weather](https://open-meteo.com/en/docs/historical-weather-api) input is regional reanalysis under CC BY 4.0. ERA5-Seamless includes modified Copernicus Climate Change Service information (2025). The panel uses the daily background water budget before the instantaneous weather conditions applied to the four season renders. At [North Wyke](https://suiuko.github.io/Farmverse_web/platform.html?lang=en&site=north_wyke), select a marker to inspect the historical measurements. The six points outside the pasture mask are retained. Projected sampling locations and dry matter and penetrometer readings from [Yan et al. (2024)](https://doi.org/10.23637/5lshwdg7) under CC BY 4.0. [Full citations](platform/pasture.md). Equipment, livestock and annual grazing regimes are simulation props and scenarios.

## Credits

Contains OS data © Crown copyright and database right 2026. [UKFields](https://doi.org/10.5281/zenodo.11110206) by Samuel Bancroft and Jake Wilkins, CC BY 4.0. UKFields polygons are satellite estimates. The 34 regular gates, three kissing gates, five stiles and two cattle grids recorded in six windows are an incomplete access survey. No gate was inferred in the other four windows.

© Environment Agency copyright and/or database right 2022. All rights reserved. © Rural Payments Agency copyright and/or database right 2024. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

- [LiDAR terrain model](https://environment.data.gov.uk/dataset/13787b9a-26a4-4775-8523-806d13af58fc), [first returns](https://environment.data.gov.uk/dataset/df4e3ec3-315e-48aa-aaaf-b5ae74d7b2bb) and [Crop Map of England 2024](https://environment.data.gov.uk/dataset/0903079b-35a2-47de-b805-77a0cc0c57bf).
- Road and building data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Scene assets from [Poly Haven](https://polyhaven.com/), [Grab3D](https://grab3d.com/) and [Mint](https://mint.gg/) under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- DM Sans is distributed under the [SIL Open Font License](assets/fonts/OFL.txt).
