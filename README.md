# FarmVerse

[Explore FarmVerse](https://suiuko.github.io/Farmverse_web/?lang=en) · [中文版](https://suiuko.github.io/Farmverse_web/?lang=zh)

[![Isaac Sim render of the FarmVerse rover at Rothamsted](assets/scene/rothamsted.jpg)](https://suiuko.github.io/Farmverse_web/)

FarmVerse is an agricultural robotics simulation project. The interactive atlas covers ten farm sites in England. A recorded patrol follows a four-wheel rover from wheat rows to a pasture in NVIDIA Isaac Sim.

- [Farm environment library](https://suiuko.github.io/Farmverse_web/platform.html?lang=en&site=lower_farm) · [中文地图与下载](https://suiuko.github.io/Farmverse_web/platform.html?lang=zh&site=lower_farm) · [Download the ten Isaac Sim archives](https://github.com/suiuko/Farmverse_web/releases/tag/farms-v2). Select a location, toggle layers or compare four seasonal renders. Extract an entire ZIP and open `Open.usda` in Isaac Sim 4.5. The other 37 windows are reference terrain. The package includes camera views, static stock, weather scenarios and relative asset paths.
- [Farm atlas](https://suiuko.github.io/Farmverse_web/#atlas) — Select a farm and drag to rotate the 3D model. Keyboard controls include the arrow keys, plus, minus and Home. Static previews are available on devices without WebGL 2.
- [Field mission](https://suiuko.github.io/Farmverse_web/#mission) — Watch a continuous 528 m simulated patrol at 9× speed. Switch between chase, onboard colour and depth cameras at the same point on the route.
- [Gallery](https://suiuko.github.io/Farmverse_web/#gallery) — Browse Isaac Sim renders of crops, livestock and farm machinery.

The homepage loops slow-motion footage rendered in NVIDIA Isaac Sim 4.5 from two recorded drives at Rothamsted. Clear skies and rain use the dry and muddy track replays respectively. Morning fog and sunset reuse the dry trajectory with different atmospheric settings. The pause button freezes the scene. With reduced motion enabled the page starts with a still frame.

The patrol combines original footage with an Isaac Sim replay from the approach to the pasture onward. The replay follows the recorded rover positions and headings, with height and tilt derived from the terrain. Updated models of 18 sheep and six cattle follow their recorded movements. All three views share the same timeline. The replay illustrates the existing run and does not report a new navigation test.

The atlas uses simplified meshes sampled at 2 m intervals from 1 m terrain grids. Vertical relief is exaggerated 2.25×. The elevation readout uses the original survey values. Building outlines and paths use mapped features. Roof shapes, widths and vegetation are approximate. See [sources, attribution and limits](platform/SOURCES.md). Simulated animals, crops, weather and activities do not describe the current use of the named sites.

The annual panel compares 365 simulated days under three grazing regimes at each core site. It uses the daily background water budget before the instantaneous weather conditions applied to the four season renders. At [North Wyke](https://suiuko.github.io/Farmverse_web/platform.html?lang=en&site=north_wyke), select a marker to inspect the historical measurements. The six points outside the pasture mask are retained. Projected sampling locations and dry matter and penetrometer readings from [Yan et al. (2024)](https://doi.org/10.23637/5lshwdg7) under CC BY 4.0. [Full citations](platform/pasture.md). Equipment, livestock and annual grazing regimes are simulation props and scenarios.

## Credits

Contains OS data © Crown copyright and database right 2026. [UKFields](https://doi.org/10.5281/zenodo.11110206) by Samuel Bancroft and Jake Wilkins, CC BY 4.0. UKFields polygons are satellite estimates. The 12 gates and one cattle grid recorded in three areas do not form a complete access survey.

© Environment Agency copyright and/or database right 2022. All rights reserved. © Rural Payments Agency copyright and/or database right 2024. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

- [LiDAR terrain model](https://environment.data.gov.uk/dataset/13787b9a-26a4-4775-8523-806d13af58fc), [first returns](https://environment.data.gov.uk/dataset/df4e3ec3-315e-48aa-aaaf-b5ae74d7b2bb) and [Crop Map of England 2024](https://environment.data.gov.uk/dataset/0903079b-35a2-47de-b805-77a0cc0c57bf).
- Road and building data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Scene assets from [Poly Haven](https://polyhaven.com/), [Grab3D](https://grab3d.com/) and [Mint](https://mint.gg/) under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- DM Sans is distributed under the [SIL Open Font License](assets/fonts/OFL.txt).
